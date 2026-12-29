export const CATEGORY_NAMES_EN = {
  'הלכה יומית': 'Daily Halacha',
  'פרשת שבוע': 'Weekly Torah Portion',
  'מחשבה ומוסר': 'Thought and Ethics',
  'חיזוק אישי': 'Personal Strength',
  'סיפורי השגחה': 'Stories of Divine Providence',
};

export function translateCategoryName(categoryName, language) {
  if (language !== 'en') return categoryName;
  return CATEGORY_NAMES_EN[categoryName] || categoryName;
}
