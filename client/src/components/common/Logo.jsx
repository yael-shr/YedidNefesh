import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" dir="ltr" className="flex items-center gap-2 select-none">
      <span className="flex h-8 w-11 items-center justify-center rounded-xl bg-red-600 shadow-sm">
        <svg className="h-4 w-4 fill-white" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
      <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
        YEDID NEFESH
      </span>
    </Link>
  );
}