export function timeAgo(date, lang = 'he') {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  const isEn = lang === 'en';

  if (isEn) {
    if (years >= 1) return years === 1 ? '1 year ago' : `${years} years ago`;
    if (months >= 1) return months === 1 ? '1 month ago' : `${months} months ago`;
    if (weeks >= 1) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
    if (days >= 1) return days === 1 ? 'yesterday' : `${days} days ago`;
    if (hours >= 1) return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    return mins <= 1 ? 'just now' : `${mins} minutes ago`;
  }

  if (years >= 1) return `לפני ${years === 1 ? 'שנה' : `${years} שנים`}`;
  if (months >= 1) return `לפני ${months === 1 ? 'חודש' : `${months} חודשים`}`;
  if (weeks >= 1) return `לפני ${weeks === 1 ? 'שבוע' : `${weeks} שבועות`}`;
  if (days >= 1) return days === 1 ? 'אתמול' : `לפני ${days} ימים`;
  if (hours >= 1) return `לפני ${hours === 1 ? 'שעה' : `${hours} שעות`}`;
  return mins <= 1 ? 'לפני רגע' : `לפני ${mins} דקות`;
}
