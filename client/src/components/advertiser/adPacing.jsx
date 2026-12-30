// client/src/components/advertiser/adPacing.js
export const AD_PACING_CONFIG = Object.freeze({
  PRE_ROLL_LIMIT: 1,
  COOLDOWN_MS: 15 * 60 * 1000,       // 15 דקות בין פרסומות Pre-roll (וגם מתחילת סשן)
  SESSION_GAP_MS: 30 * 60 * 1000,    // מעל 30 דקות ללא פעילות = סשן חדש (חסד לסרטון #1)
  MIN_VIDEOS_SINCE_AD: 2,            // לפחות 2 פתיחות סרטון מאז הפרסומת האחרונה
  MIN_WATCHED_SEC_SINCE_AD: 3 * 60,  // או לפחות 3 דקות צפייה פעילה מצטברות
  MIN_VIDEO_DURATION_SEC: 120,       // דילוג על Pre-roll בסרטונים קצרים מתחת ל-2 דקות
  GUEST_DAILY_IMPRESSION_CAP: 3,     // מכסה יומית למודעה לאורח לא מחובר
});

const PACING_STORAGE_KEY = 'yn_ad_pacing_state';
const GUEST_CAP_STORAGE_KEY = 'yn_guest_ad_caps';

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // מתעלמים במצב פרטי/חסימת storage כדי לא לשבור את נגני הסרטון
  }
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function loadPacingState() {
  return safeReadJson(PACING_STORAGE_KEY, {
    sessionStartedAt: 0,
    lastPreRollAt: 0,
    lastActivityAt: 0,
    videosSinceLastAd: 0,
    watchedSecSinceLastAd: 0,
  });
}

// נבדק פעם אחת בכל פתיחת סרטון (ב-WatchPage מומלץ לעטוף ב-useRef למניעת כפילות ב-StrictMode)
export function evaluatePreRollOnVideoOpen({ videoDurationSec = 0 } = {}) {
  const now = Date.now();
  const state = loadPacingState();

  const isNewSession =
    !state.lastActivityAt || now - Number(state.lastActivityAt) >= AD_PACING_CONFIG.SESSION_GAP_MS;

  if (isNewSession) {
    safeWriteJson(PACING_STORAGE_KEY, {
      ...state,
      sessionStartedAt: now,
      lastActivityAt: now,
      videosSinceLastAd: 1,
      watchedSecSinceLastAd: 0,
    });
    return { shouldShow: false, reason: 'first_video_grace' };
  }

  const nextState = {
    ...state,
    lastActivityAt: now,
    videosSinceLastAd: (Number(state.videosSinceLastAd) || 0) + 1,
  };
  safeWriteJson(PACING_STORAGE_KEY, nextState);

  const duration = Number(videoDurationSec) || 0;
  if (duration > 0 && duration < AD_PACING_CONFIG.MIN_VIDEO_DURATION_SEC) {
    return { shouldShow: false, reason: 'short_video' };
  }

  const referenceTime = Math.max(
    Number(nextState.lastPreRollAt) || 0,
    Number(nextState.sessionStartedAt) || 0
  );
  const elapsedMs = now - referenceTime;

  if (elapsedMs < AD_PACING_CONFIG.COOLDOWN_MS) {
    return {
      shouldShow: false,
      reason: 'cooldown',
      remainingMs: AD_PACING_CONFIG.COOLDOWN_MS - elapsedMs,
    };
  }

  const enoughActivity =
    nextState.videosSinceLastAd >= AD_PACING_CONFIG.MIN_VIDEOS_SINCE_AD ||
    (Number(nextState.watchedSecSinceLastAd) || 0) >= AD_PACING_CONFIG.MIN_WATCHED_SEC_SINCE_AD;

  if (!enoughActivity) {
    return { shouldShow: false, reason: 'insufficient_watch_activity' };
  }

  return { shouldShow: true, reason: 'eligible' };
}

// נקרא רק כשמודעת Pre-roll באמת הוצגה למשתמש (לא כשחזרה רשימה ריקה)
export function markPreRollShown() {
  const now = Date.now();
  const state = loadPacingState();
  safeWriteJson(PACING_STORAGE_KEY, {
    ...state,
    lastPreRollAt: now,
    lastActivityAt: now,
    videosSinceLastAd: 0,
    watchedSecSinceLastAd: 0,
  });
}

export function addWatchedSeconds(seconds) {
  const delta = Math.max(0, Number(seconds) || 0);
  if (delta === 0) return;

  const state = loadPacingState();
  safeWriteJson(PACING_STORAGE_KEY, {
    ...state,
    lastActivityAt: Date.now(),
    watchedSecSinceLastAd: (Number(state.watchedSecSinceLastAd) || 0) + delta,
  });
}

// מכסה יומית לאורחים (מחושבת לפי תאריך מקומי)
function loadGuestCaps() {
  const today = getTodayKey();
  const data = safeReadJson(GUEST_CAP_STORAGE_KEY, { date: today, counts: {} });
  if (data.date !== today || !data.counts || typeof data.counts !== 'object') {
    return { date: today, counts: {} };
  }
  return data;
}

export function getGuestCappedCampaignIds(
  cap = AD_PACING_CONFIG.GUEST_DAILY_IMPRESSION_CAP
) {
  const { counts } = loadGuestCaps();
  return Object.entries(counts)
    .filter(([, count]) => Number(count) >= cap)
    .map(([id]) => id);
}

export function recordGuestAdImpression(campaignId) {
  if (!campaignId) return;
  const id = String(campaignId);
  const data = loadGuestCaps();
  const nextCounts = {
    ...data.counts,
    [id]: (Number(data.counts[id]) || 0) + 1,
  };
  safeWriteJson(GUEST_CAP_STORAGE_KEY, {
    date: data.date,
    counts: nextCounts,
  });
}