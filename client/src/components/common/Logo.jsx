import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';
import logoEnglishLight from '../../assets/EN-LOGO-LIGHT.png';
import logoEnglishDark from '../../assets/EN-LOGO-DARK.png';

export default function Logo({ onClick }) {
  const { i18n } = useTranslation();
  const isEnglish = i18n.language === 'en';

  return (
    <Link to="/" onClick={onClick} className="group flex shrink-0 items-center select-none">
      {isEnglish ? (
        <>
          <img
            src={logoEnglishLight}
            alt="Yedid Nefesh - Valuable and inspiring video network"
            className="block h-12 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:hidden"
          />
          <img
            src={logoEnglishDark}
            alt="Yedid Nefesh - Valuable and inspiring video network"
            className="hidden h-12 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:block"
          />
        </>
      ) : (
        <>
          <img
            src={logoLight}
            alt="ידיד נפש - רשת סרטוני חיזוק ותוכן ערכי"
            className="block h-12 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:hidden"
          />
          <img
            src={logoDark}
            alt="ידיד נפש - רשת סרטוני חיזוק ותוכן ערכי"
            className="hidden h-12 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:block"
          />
        </>
      )}
    </Link>
  );
}