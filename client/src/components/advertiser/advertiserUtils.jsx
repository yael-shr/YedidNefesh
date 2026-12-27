export const MAX_DESCRIPTION_LENGTH = 400;

export const STATUS_META = {
  pending: {
    label: 'ממתין לאישור',
    classes:
      'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300',
  },
  approved: {
    label: 'אושר',
    classes:
      'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  active: {
    label: 'פעיל',
    classes:
      'border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  rejected: {
    label: 'נדחה',
    classes:
      'border-red-300 bg-red-100 text-red-900 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300',
  },
  paused: {
    label: 'מושהה',
    classes:
      'border-orange-300 bg-orange-100 text-orange-900 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300',
  },
  draft: {
    label: 'טיוטה',
    classes:
      'border-slate-300 bg-slate-200 text-slate-800 dark:border-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
  },
  ended: {
    label: 'הסתיים',
    classes:
      'border-slate-300 bg-slate-200 text-slate-700 dark:border-slate-600 dark:bg-slate-700/70 dark:text-slate-400',
  },
};

export const INPUT_CLASSES =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:focus:border-amber-500';

export const LABEL_CLASSES =
  'mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200';

export const CARD_CLASSES =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800';

export const toDateInputValue = (date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

export const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '');
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (
      host === 'youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'm.youtube.com'
    ) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }

    if (!/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  } catch {
    return null;
  }
};

export const formatCurrency = (amount) =>
  `₪${Number(amount || 0).toLocaleString('he-IL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('he-IL');
};

export const extractErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.message || fallback;