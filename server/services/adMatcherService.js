// server/services/adMatcherService.js
import mongoose from 'mongoose';
import OpenAI from 'openai';
import User from '../models/Core/User.js';
import Category from '../models/Core/Category.js';
import Video from '../models/Content/Video.js';
import WatchHistory from '../models/Social/WatchHistory.js';

const WATCH_HISTORY_LIMIT = 30;
const MAX_AI_CANDIDATES = 10;
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

const HEBREW_PREFIXES = /^[והבלמכש]/;

let cachedClient = null;
let cachedApiKey = null;

function isDebugEnabled() {
  return String(process.env.AD_MATCHER_DEBUG || '').trim().toLowerCase() === 'true';
}

function getRequestTimeoutMs(debug) {
  const outerTimeout = Number(process.env.AI_TIMEOUT_MS) || 3000;
  // משאיר מרווח של 500ms לקריאות DB מתחת לתקרה החיצונית של advertisingService.js
  if (debug) {
    return Math.max(1000, outerTimeout - 500);
  }
  return Math.min(2200, Math.max(1000, outerTimeout - 500));
}

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new OpenAI({
      apiKey,
      maxRetries: 0,
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function toIdString(value) {
  if (!value) return null;
  if (typeof value === 'object' && value._id) {
    return mongoose.isValidObjectId(value._id) ? String(value._id) : null;
  }
  return mongoose.isValidObjectId(value) ? String(value) : null;
}

function normalizeTags(rawTags) {
  if (!rawTags) return [];
  const list = Array.isArray(rawTags) ? rawTags : String(rawTags).split(',');
  return [
    ...new Set(
      list
        .map((tag) => String(tag || '').trim().toLowerCase())
        .filter((tag) => tag.length >= 2)
    ),
  ];
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tagMatchesText(normalizedTag, normalizedCampaignText, textTokens) {
  if (!normalizedTag || normalizedTag.length < 2) return false;

  if (normalizedTag.includes(' ')) {
    return normalizedCampaignText.includes(normalizedTag);
  }

  for (const token of textTokens) {
    if (token === normalizedTag) return true;
    if (
      normalizedTag.length >= 3 &&
      token.length === normalizedTag.length + 1 &&
      HEBREW_PREFIXES.test(token) &&
      token.slice(1) === normalizedTag
    ) {
      return true;
    }
    if (
      token.length >= 3 &&
      normalizedTag.length === token.length + 1 &&
      HEBREW_PREFIXES.test(normalizedTag) &&
      normalizedTag.slice(1) === token
    ) {
      return true;
    }
  }
  return false;
}

async function withAbortTimeout(fn, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fn(controller.signal);
  } catch (err) {
    if (controller.signal.aborted) {
      throw new Error(`OpenAI timeout after ${timeoutMs}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new Error('Empty response from OpenAI');
  }
  return JSON.parse(cleaned);
}

async function resolveCategoryNameMap(categoryIds) {
  const uniqueIds = [...new Set(categoryIds.map(toIdString).filter(Boolean))];
  const nameMap = new Map();
  if (uniqueIds.length === 0) return nameMap;

  try {
    const docs = await Category.find({ _id: { $in: uniqueIds } })
      .select('name')
      .lean();
    for (const doc of docs) {
      if (doc?._id && doc?.name) {
        nameMap.set(String(doc._id), doc.name);
      }
    }
  } catch (err) {
    console.warn('[adMatcher] Failed resolving category names:', err.message);
  }
  return nameMap;
}

async function buildViewerContext({ userId, videoId, videoCategoryId }) {
  const safeUserId = toIdString(userId);
  const safeVideoId = toIdString(videoId);
  let currentCategoryId = toIdString(videoCategoryId);
  let currentVideoTitle = '';
  let currentVideoTags = [];

  if (safeVideoId) {
    try {
      const currentVideo = await Video.findById(safeVideoId)
        .select('categoryId tags title')
        .lean();
      if (currentVideo) {
        if (!currentCategoryId) {
          currentCategoryId = toIdString(currentVideo.categoryId);
        }
        currentVideoTitle = currentVideo.title || '';
        currentVideoTags = normalizeTags(currentVideo.tags);
      }
    } catch (err) {
      console.warn('[adMatcher] Failed loading current video:', err.message);
    }
  }

  if (!safeUserId) {
    return {
      isGuest: true,
      preferredCategoryIds: [],
      watchedCategoryIds: [],
      currentCategoryId,
      fallbackCategoryIds: currentCategoryId ? [currentCategoryId] : [],
      currentVideoTitle,
      currentVideoTags,
      watchHistoryTags: [],
    };
  }

  let preferredCategoryIds = [];
  let watchedCategoryIds = [];
  const watchHistoryTagsSet = new Set();

  const [userResult, historyResult] = await Promise.allSettled([
    User.findById(safeUserId).select('preferredCategories').lean(),
    WatchHistory.find({ userId: safeUserId })
      .sort({ watchedAt: -1 })
      .limit(WATCH_HISTORY_LIMIT)
      .populate('videoId', 'tags categoryId title')
      .lean(),
  ]);

  if (userResult.status === 'fulfilled' && Array.isArray(userResult.value?.preferredCategories)) {
    preferredCategoryIds = [
      ...new Set(userResult.value.preferredCategories.map(toIdString).filter(Boolean)),
    ];
  } else if (userResult.status === 'rejected') {
    console.warn('[adMatcher] Failed loading User.preferredCategories:', userResult.reason?.message);
  }

  if (historyResult.status === 'fulfilled' && Array.isArray(historyResult.value)) {
    const watchedCatSet = new Set();
    for (const entry of historyResult.value) {
      const watchedVideo = entry?.videoId;
      if (!watchedVideo || typeof watchedVideo !== 'object') continue;

      const catId = toIdString(watchedVideo.categoryId);
      if (catId) watchedCatSet.add(catId);

      for (const tag of normalizeTags(watchedVideo.tags)) {
        watchHistoryTagsSet.add(tag);
      }
    }
    watchedCategoryIds = [...watchedCatSet];
  } else if (historyResult.status === 'rejected') {
    console.warn('[adMatcher] Failed loading WatchHistory:', historyResult.reason?.message);
  }

  const fallbackCategoryIds = [
    ...new Set([currentCategoryId, ...watchedCategoryIds].filter(Boolean)),
  ];

  return {
    isGuest: false,
    preferredCategoryIds,
    watchedCategoryIds,
    currentCategoryId,
    fallbackCategoryIds,
    currentVideoTitle,
    currentVideoTags,
    watchHistoryTags: [...watchHistoryTagsSet],
  };
}

export function calculateFallbackAdScore(campaign, viewerContext = {}) {
  const preferredIds = Array.isArray(viewerContext.preferredCategoryIds)
    ? viewerContext.preferredCategoryIds
    : [];
  const fallbackIds = Array.isArray(viewerContext.fallbackCategoryIds)
    ? viewerContext.fallbackCategoryIds
    : [];

  const targetCatSet = new Set(preferredIds.length > 0 ? preferredIds : fallbackIds);
  const campaignCatIds = (campaign?.targetCategories || []).map(toIdString).filter(Boolean);
  const hasCatOverlap = campaignCatIds.some((id) => targetCatSet.has(id));
  const catSim = hasCatOverlap ? 1.0 : 0.2;

  const usingHistoryTags =
    Array.isArray(viewerContext.watchHistoryTags) && viewerContext.watchHistoryTags.length > 0;
  const sourceTags = usingHistoryTags
    ? viewerContext.watchHistoryTags
    : normalizeTags(viewerContext.currentVideoTags);

  const campaignText = normalizeText(
    `${campaign?.creative?.title || ''} ${campaign?.creative?.description || ''}`
  );
  const textTokens = campaignText ? campaignText.split(' ').filter((t) => t.length >= 2) : [];

  const matchedTags = [];
  if (sourceTags.length > 0 && textTokens.length > 0) {
    for (const tag of sourceTags) {
      if (tagMatchesText(normalizeText(tag), campaignText, textTokens)) {
        matchedTags.push(tag);
      }
    }
  }

  const tagOverlap = sourceTags.length > 0 ? matchedTags.length / sourceTags.length : 0;
  const score = Number(((catSim * 0.6) + (tagOverlap * 0.4)).toFixed(4));

  return {
    score,
    catSim,
    tagOverlap: Number(tagOverlap.toFixed(4)),
    matchedTags,
    sourceTagCount: sourceTags.length,
    tagSource: usingHistoryTags ? 'watchHistory' : 'currentVideo',
  };
}

function rankByFallback(candidates, viewerContext) {
  return candidates
    .map((campaign) => ({
      campaign,
      ...calculateFallbackAdScore(campaign, viewerContext),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;

      const aRatio = a.campaign.budgetTotal > 0 ? (a.campaign.spent || 0) / a.campaign.budgetTotal : 1;
      const bRatio = b.campaign.budgetTotal > 0 ? (b.campaign.spent || 0) / b.campaign.budgetTotal : 1;
      if (aRatio !== bRatio) return aRatio - bRatio;

      return new Date(b.campaign.createdAt) - new Date(a.campaign.createdAt);
    });
}

export async function callOpenAIAdMatcher({
  viewerContext,
  candidates,
  categoryNameMap = new Map(),
  limit = 2,
  debug = false,
}) {
  const client = getOpenAIClient();
  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
  const requestTimeoutMs = getRequestTimeoutMs(debug);

  const mapCatNames = (ids = []) =>
    [...new Set(ids.map((id) => categoryNameMap.get(toIdString(id))).filter(Boolean))];

  const promptPayload = {
    viewerContext: {
      isGuest: Boolean(viewerContext.isGuest),
      preferredCategories: mapCatNames(viewerContext.preferredCategoryIds),
      watchedCategories: mapCatNames(viewerContext.watchedCategoryIds),
      currentVideoCategory: viewerContext.currentCategoryId
        ? categoryNameMap.get(viewerContext.currentCategoryId) || ''
        : '',
      currentVideoTitle: viewerContext.currentVideoTitle || '',
      currentVideoTags: (viewerContext.currentVideoTags || []).slice(0, 15),
      recentWatchTags: (viewerContext.watchHistoryTags || []).slice(0, 30),
    },
    candidateCampaigns: candidates.map((c) => ({
      _id: String(c._id),
      name: c.name || '',
      creative: {
        title: c.creative?.title || '',
        description: c.creative?.description || '',
      },
      targetCategories: mapCatNames(c.targetCategories),
    })),
    requestedTopCount: limit,
  };

  // במצב דיבאג בלבד מבקשים הערכה קצרה לכל מועמד כדי לבקר את ההיגיון של המודל
  const systemPrompt = debug
    ? `אתה מנוע התאמת פרסומות עבור פלטפורמת הסרטונים YedidNefesh.
נתח את הזיקה הנושאית בין הפרופיל והצפיות של המשתמש (או הקשר הסרטון הנוכחי במקרה של אורח) לבין הקמפיינים המועמדים, ודרג מהמתאים ביותר לפחות מתאים.
החזר אך ורק JSON תקני במבנה הבא:
{"rankedCampaignIds":["<id1>","<id2>"],"reason":"נימוק מסכם קצר בעברית עד 15 מילים","evaluations":[{"_id":"<id>","fit":"high|medium|low","note":"נימוק קצר בעברית עד 10 מילים לכל קמפיין"}]}
כל מזהה ב-"rankedCampaignIds" חייב להופיע בדיוק כפי שהוא בשדה "_id" שבקלט, ללא כפילויות, עד ${limit} מזהים.`
    : `אתה מנוע התאמת פרסומות עבור פלטפורמת הסרטונים YedidNefesh.
נתח את הזיקה הנושאית בין הפרופיל והצפיות של המשתמש (או הקשר הסרטון הנוכחי במקרה של אורח) לבין הקמפיינים המועמדים, ודרג מהמתאים ביותר לפחות מתאים.
החזר אך ורק JSON תקני במבנה הבא:
{"rankedCampaignIds":["<id1>","<id2>"],"reason":"נימוק קצר בעברית עד 12 מילים"}
כל מזהה ב-"rankedCampaignIds" חייב להופיע בדיוק כפי שהוא בשדה "_id" שבקלט, ללא כפילויות, עד ${limit} מזהים.`;

  if (debug) {
    console.log('\n--- [AD MATCHER DEBUG] 3. PAYLOAD SENT TO OPENAI ---');
    console.log(`model=${model} timeoutMs=${requestTimeoutMs}`);
    console.log(JSON.stringify(promptPayload, null, 2));
  }

  const startedAt = Date.now();
  const completion = await withAbortTimeout(
    (signal) =>
      client.chat.completions.create(
        {
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: JSON.stringify(promptPayload) },
          ],
        },
        { signal, timeout: requestTimeoutMs }
      ),
    requestTimeoutMs
  );

  const elapsedMs = Date.now() - startedAt;
  const rawContent = completion?.choices?.[0]?.message?.content;
  const parsed = extractJsonObject(rawContent);
  const rawIds = Array.isArray(parsed?.rankedCampaignIds)
    ? parsed.rankedCampaignIds
    : [];

  const validIdSet = new Set(candidates.map((c) => String(c._id)));
  const seen = new Set();
  const rankedIds = [];
  const rejectedIds = [];

  for (const id of rawIds) {
    const key = String(id || '').trim();
    if (!key) continue;
    if (seen.has(key)) {
      rejectedIds.push({ id: key, reason: 'duplicate' });
      continue;
    }
    if (!validIdSet.has(key)) {
      rejectedIds.push({ id: key, reason: 'not_in_candidates' });
      continue;
    }
    seen.add(key);
    rankedIds.push(key);
  }

  if (debug) {
    console.log('\n--- [AD MATCHER DEBUG] 4. OPENAI RESPONSE & VALIDATION ---');
    console.log(`elapsedMs=${elapsedMs}`);
    console.log(`reason=${parsed?.reason || '(none)'}`);
    if (Array.isArray(parsed?.evaluations)) {
      console.log('evaluations:');
      for (const ev of parsed.evaluations) {
        const match = candidates.find((c) => String(c._id) === String(ev?._id));
        console.log(
          `  - [${ev?.fit || '?'}] ${match?.name || ev?._id}: ${ev?.note || ''}`
        );
      }
    }
    if (rejectedIds.length > 0) {
      console.log('rejectedIds:', rejectedIds);
    }
    if (completion?.usage) {
      console.log('tokens:', completion.usage);
    }
  }

  if (rankedIds.length === 0) {
    throw new Error('OpenAI returned no valid campaign IDs');
  }

  console.log(
    `[adMatcher] source=openai model=${model} ms=${elapsedMs} ranked=${rankedIds.join(',')} reason="${parsed?.reason || ''}"`
  );

  return rankedIds;
}

export async function rankPreRollCampaigns({
  candidates = [],
  userId = null,
  videoId = null,
  videoCategoryId = null,
  limit = 2,
} = {}) {
  const debug = isDebugEnabled();

  if (!Array.isArray(candidates) || candidates.length === 0) return [];
  if (candidates.length === 1) {
    if (debug) {
      console.log(`\n[AD MATCHER DEBUG] single candidate only: ${candidates[0].name} (${candidates[0]._id})`);
    }
    return [String(candidates[0]._id)];
  }

  const safeLimit = Math.max(1, Math.min(Number(limit) || 2, 2));
  const viewerContext = await buildViewerContext({ userId, videoId, videoCategoryId });

  const fallbackRanked = rankByFallback(candidates, viewerContext);
  const fallbackIds = fallbackRanked.map((item) => String(item.campaign._id));

  const aiCandidates = fallbackRanked
    .slice(0, MAX_AI_CANDIDATES)
    .map((item) => item.campaign);

  const allCategoryIds = [
    ...viewerContext.preferredCategoryIds,
    ...viewerContext.watchedCategoryIds,
    ...(viewerContext.currentCategoryId ? [viewerContext.currentCategoryId] : []),
    ...aiCandidates.flatMap((c) => c.targetCategories || []),
  ];
  const categoryNameMap = await resolveCategoryNameMap(allCategoryIds);

  if (debug) {
    const mapNames = (ids = []) => ids.map((id) => categoryNameMap.get(String(id)) || id);
    console.log('\n======================================================');
    console.log('[AD MATCHER DEBUG] 1. VIEWER CONTEXT');
    console.log({
      isGuest: viewerContext.isGuest,
      preferredCategories: mapNames(viewerContext.preferredCategoryIds),
      watchedCategories: mapNames(viewerContext.watchedCategoryIds),
      currentVideoCategory: viewerContext.currentCategoryId
        ? categoryNameMap.get(viewerContext.currentCategoryId) || viewerContext.currentCategoryId
        : null,
      currentVideoTitle: viewerContext.currentVideoTitle,
      currentVideoTags: viewerContext.currentVideoTags,
      watchHistoryTagsCount: viewerContext.watchHistoryTags.length,
      watchHistoryTagsSample: viewerContext.watchHistoryTags.slice(0, 15),
    });

    console.log('\n[AD MATCHER DEBUG] 2. FALLBACK MATHEMATICAL SCORES');
    for (const item of fallbackRanked) {
      const budgetRatio =
        item.campaign.budgetTotal > 0
          ? (((item.campaign.spent || 0) / item.campaign.budgetTotal) * 100).toFixed(1)
          : '100.0';
      console.log(
        `  - score=${item.score} | catSim=${item.catSim} | tagOverlap=${item.tagOverlap} (${item.matchedTags.length}/${item.sourceTagCount} from ${item.tagSource}) | budgetUsed=${budgetRatio}% | "${item.campaign.name}" [${item.matchedTags.join(', ')}]`
      );
    }
  }

  try {
    const aiRankedIds = await callOpenAIAdMatcher({
      viewerContext,
      candidates: aiCandidates,
      categoryNameMap,
      limit: safeLimit,
      debug,
    });

    const seen = new Set(aiRankedIds);
    const remainingIds = fallbackIds.filter((id) => !seen.has(id));
    const finalOrder = [...aiRankedIds, ...remainingIds];

    if (debug) {
      console.log('\n[AD MATCHER DEBUG] 5. FINAL ORDER RETURNED (TOP', safeLimit, 'SHOWN)');
      finalOrder.slice(0, safeLimit).forEach((id, idx) => {
        const c = candidates.find((x) => String(x._id) === id);
        console.log(`  #${idx + 1}: "${c?.name}" (${id})`);
      });
      console.log('======================================================\n');
    }

    return finalOrder;
  } catch (err) {
    console.warn(`[adMatcher] source=fallback reason="${err.message}"`);
    if (debug) {
      console.log('\n[AD MATCHER DEBUG] 5. FINAL ORDER (FROM FALLBACK)');
      fallbackIds.slice(0, safeLimit).forEach((id, idx) => {
        const c = candidates.find((x) => String(x._id) === id);
        console.log(`  #${idx + 1}: "${c?.name}" (${id})`);
      });
      console.log('======================================================\n');
    }
    return fallbackIds;
  }
}