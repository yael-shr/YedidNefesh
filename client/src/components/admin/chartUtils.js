export const CATEGORY_COLOR_MAP = {
  'חיזוק אישי': '#D81B45',
  'הלכה יומי': '#D97706',
  'הלכה יומית': '#D97706',
  'סיפורי השגחה': '#10B981',
  'השגחה פרטית': '#10B981',
  'פרשת שבוע': '#3B82F6',
  'סיפורי צדיקים': '#8B5CF6',
  'מחשבה ומוסר': '#0284C7',
};

export const CATEGORY_FALLBACK_PALETTE = [
  '#D81B45',
  '#D97706',
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#0284C7',
  '#EC4899',
  '#64748B',
];

export function getCategoryColor(name, index) {
  if (name && CATEGORY_COLOR_MAP[name]) {
    return CATEGORY_COLOR_MAP[name];
  }

  if (name) {
    for (const [key, color] of Object.entries(CATEGORY_COLOR_MAP)) {
      if (name.includes(key) || key.includes(name)) return color;
    }
  }

  return CATEGORY_FALLBACK_PALETTE[
    index % CATEGORY_FALLBACK_PALETTE.length
  ];
}
