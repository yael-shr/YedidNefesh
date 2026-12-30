import mongoose from 'mongoose';

export const EVENT_COSTS = Object.freeze({
  impression: 0.05,
  click: 1.5,
});

export const ELIGIBLE_STATUSES = ['approved', 'active'];
export const DAILY_IMPRESSION_CAP = 3;

export function createAdvertisingError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function getStartOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

export function normalizeEndDate(rawEndDate) {
  const end = new Date(rawEndDate);

  if (
    typeof rawEndDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(rawEndDate.trim())
  ) {
    end.setUTCHours(23, 59, 59, 999);
  }

  return end;
}

export function withCtr(campaign) {
  const impressions = Number(campaign.impressionsCount || 0);
  const clicks = Number(campaign.clicksCount || 0);

  return {
    ...campaign,
    ctr: impressions > 0
      ? Number(((clicks / impressions) * 100).toFixed(2))
      : 0,
  };
}

export function rankCandidatesDeterministically(candidates, videoCategoryId) {
  const categoryId =
    videoCategoryId && mongoose.isValidObjectId(videoCategoryId)
      ? String(videoCategoryId)
      : null;

  return [...candidates].sort((first, second) => {
    const firstMatch =
      categoryId &&
      first.targetCategories?.some((id) => String(id) === categoryId)
        ? 1
        : 0;
    const secondMatch =
      categoryId &&
      second.targetCategories?.some((id) => String(id) === categoryId)
        ? 1
        : 0;

    if (secondMatch !== firstMatch) return secondMatch - firstMatch;

    const firstRatio =
      first.budgetTotal > 0 ? (first.spent || 0) / first.budgetTotal : 1;
    const secondRatio =
      second.budgetTotal > 0 ? (second.spent || 0) / second.budgetTotal : 1;

    if (firstRatio !== secondRatio) return firstRatio - secondRatio;
    return new Date(second.createdAt) - new Date(first.createdAt);
  });
}
