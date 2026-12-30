import { useTranslation } from 'react-i18next';

export default function LanguageToggle() {
  const { i18n, t } = useTranslation();
  const isEnglish = i18n.language === 'en';

  const changeLanguage = () => {
    const nextLanguage = isEnglish ? 'he' : 'en';
    i18n.changeLanguage(nextLanguage);
    localStorage.setItem('yedidnefesh-language', nextLanguage);
    document.documentElement.lang = nextLanguage;
    document.documentElement.dir = nextLanguage === 'he' ? 'rtl' : 'ltr';
  };

  return (
    <button
      type="button"
      onClick={changeLanguage}
      title={t('common.language')}
      aria-label={t('common.language')}
      className="flex h-9 items-center gap-1.5 rounded-full border border-stone-200/80 bg-white px-3 text-xs font-bold text-[#475569] shadow-xs transition hover:border-stone-300 hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-300 dark:hover:bg-[#1D2840]"
    >
      <span>{isEnglish ? 'EN' : 'עב'}</span>
    </button>
  );
}
