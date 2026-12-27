import { Link } from 'react-router-dom';
import logoLight from '../../assets/logo-light.png';
import logoDark from '../../assets/logo-dark.png';

export default function Logo({ onClick }) {
  return (
    <Link to="/" onClick={onClick} className="group flex shrink-0 items-center select-none">
      <img
        src={logoLight}
        alt="ידיד נפש - רשת סרטוני חיזוק ותוכן ערכי"
        className="block h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:hidden sm:h-10"
      />
      <img
        src={logoDark}
        alt="ידיד נפש - רשת סרטוני חיזוק ותוכן ערכי"
        className="hidden h-9 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90 dark:block sm:h-10"
      />
    </Link>
  );
}