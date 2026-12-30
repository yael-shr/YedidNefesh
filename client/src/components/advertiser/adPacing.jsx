const PACING_STORAGE_KEY = 'yn_ad_pacing_state';
const GUEST_IMPRESSIONS_STORAGE_KEY = 'yn_guest_ad_impressions';

// הגדרות תזמון והגנה מפני הצפה
const COOLDOWN_MS = 8 * 60 * 1000; // 8 דקות בין פרסומות Pre-roll // 15 דקות בין פרסומות Pre-roll
const MIN_VIDEO_DURATION_SEC = 120; // דילוג על סרטונים קצרים מתחת ל-2 דקות
const GUEST_DAILY_IMPRESSION_CAP = 3; // תואם ל-DAILY_IMPRESSION_CAP בשרת

function createEmptyPacingState() {
  return {
    lastPreRollAt: null,
    videosSinceLastAd: 0,
    watchedSecSinceLastAd: 0,
  };
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadPacingState() {
  try {
    const raw = localStorage.getItem(PACING_STORAGE_KEY);
    if (!raw) return createEmptyPacingState();

    const parsed = JSON.parse(raw);
    return {
      lastPreRollAt:
        typeof parsed?.lastPreRollAt === 'number' && Number.isFinite(parsed.lastPreRollAt)
          ? parsed.lastPreRollAt
          : null,
      videosSinceLastAd:
        typeof parsed?.videosSinceLastAd === 'number' && Number.isFinite(parsed.videosSinceLastAd)
          ? Math.max(0, parsed.videosSinceLastAd)
          : 0,
      watchedSecSinceLastAd:
        typeof parsed?.watchedSecSinceLastAd === 'number' && Number.isFinite(parsed.watchedSecSinceLastAd)
          ? Math.max(0, parsed.watchedSecSinceLastAd)
          : 0,
    };
  } catch {
    return createEmptyPacingState();
  }
}

function savePacingState(state) {
  try {
    localStorage.setItem(PACING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // מתעלמים משגיאת אחסון (למשל גלישה פרטית חוסמת) כדי לא לשבור את הנגן
  }
}

function loadGuestImpressions() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(GUEST_IMPRESSIONS_STORAGE_KEY);
    if (!raw) return { date: today, counts: {} };

    const parsed = JSON.parse(raw);
    if (parsed?.date !== today || typeof parsed?.counts !== 'object' || !parsed.counts) {
      return { date: today, counts: {} };
    }

    return { date: today, counts: parsed.counts };
  } catch {
    return { date: today, counts: {} };
  }
}

function saveGuestImpressions(data) {
  try {
    localStorage.setItem(GUEST_IMPRESSIONS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // מתעלמים משגיאת אחסון
  }
}

// 1. מחליט בפתיחת סרטון אם להציג Pre-roll (בלי חסד לסרטון ראשון כשאין היסטוריה)
export function evaluatePreRollOnVideoOpen({ videoDurationSec = 0 } = {}) {
  const duration = Number(videoDurationSec) || 0;
  const state = loadPacingState();
  const now = Date.now();

  // מדלגים רק כשידוע בוודאות שהסרטון קצר (0 = אורך לא ידוע, לא מדלגים)
  if (duration > 0 && duration < MIN_VIDEO_DURATION_SEC) {
    return { shouldShow: false, reason: 'short_video' };
  }

  state.videosSinceLastAd += 1;
  savePacingState(state);

  // אין היסטוריה — עוד לא הוצגה פרסומת, לכן מציגים מיד
  if (!state.lastPreRollAt) {
    return { shouldShow: true, reason: 'no_ad_history' };
  }

  // יש היסטוריה — מפעילים Cooldown של 15 דקות נגד הצפה
  if (now - state.lastPreRollAt < COOLDOWN_MS) {
    return { shouldShow: false, reason: 'cooldown' };
  }

  return { shouldShow: true, reason: 'cooldown_elapsed' };
}

// 2. נקרא מ-PreRollAdModal רק כשמוצגת מודעת Pre-roll בפועל
export function markPreRollShown() {
  savePacingState({
    lastPreRollAt: Date.now(),
    videosSinceLastAd: 0,
    watchedSecSinceLastAd: 0,
  });
}

// 3. צובר שניות צפייה פעילה מתוך useWatchPage
export function addWatchedSeconds(seconds = 0) {
  const delta = Number(seconds);
  if (!Number.isFinite(delta) || delta <= 0) return;

  const state = loadPacingState();
  state.watchedSecSinceLastAd += delta;
  savePacingState(state);
}

// 4. תיעוד חשיפה מקומית לאורח לא מחובר (מתאפס בחצות)
export function recordGuestAdImpression(campaignId) {
  if (!campaignId) return;
  const key = String(campaignId);
  const data = loadGuestImpressions();
  const prev = Number(data.counts[key]) || 0;
  data.counts[key] = prev + 1;
  saveGuestImpressions(data);
}

// 5. מחזיר מזהי קמפיינים שהאורח כבר ראה 3 פעמים היום (נשלח לשרת ב-excludeIds)
export function getGuestCappedCampaignIds() {
  const data = loadGuestImpressions();
  return Object.entries(data.counts)
    .filter(([, count]) => Number(count) >= GUEST_DAILY_IMPRESSION_CAP)
    .map(([id]) => id);
}