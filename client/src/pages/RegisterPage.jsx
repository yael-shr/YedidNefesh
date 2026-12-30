import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Logo from '../components/common/Logo';

export const RegisterPage = () => {
  const { t, i18n } = useTranslation();
  const [formData, setFormData] = useState({
    username: '',
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  // פונקציית ולידציה מקיפה לפי שדה
  const validateField = (name, value, allData = formData) => {
    let errorMsg = '';

    // 1. ולידציית שם משתמש
    if (name === 'username') {
      const reservedUsernames = ['admin', 'support', 'system', 'root'];
      if (!value.trim()) {
        errorMsg = i18n.language === 'en' ? 'Username is required' : 'שם משתמש הוא שדה חובה';
      } else if (value.length < 3 || value.length > 20) {
        errorMsg = i18n.language === 'en'
          ? 'Username must contain 3–20 characters'
          : 'שם המשתמש חייב להיות בין 3 ל-20 תווים';
      } else if (!/^[a-zA-Z0-9_]+$/.test(value)) {
        errorMsg = i18n.language === 'en'
          ? 'Username may contain English letters, numbers and underscores'
          : 'שם משתמש יכול להכיל אותיות באנגלית, מספרים וקו תחתון בלבד';
      } else if (reservedUsernames.includes(value.toLowerCase())) {
        errorMsg = i18n.language === 'en'
          ? 'This username is reserved'
          : 'שם משתמש זה שמור למערכת ולא ניתן לבחירה';
      }
    }

    // 2. ולידציית שם תצוגה
    if (name === 'displayName') {
      if (!value.trim()) {
        errorMsg = i18n.language === 'en'
          ? 'Display name is required'
          : 'שם תצוגה הוא שדה חובה';
      } else if (value.length < 2 || value.length > 30) {
        errorMsg = i18n.language === 'en'
          ? 'Display name must contain 2–30 characters'
          : 'שם תצוגה חייב להיות בין 2 ל-30 תווים';
      }
    }

    // 3. ולידציית דוא"ל
    if (name === 'email') {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!value.trim()) {
        errorMsg = i18n.language === 'en'
          ? 'Email is required'
          : 'כתובת דוא"ל היא שדה חובה';
      } else if (!emailRegex.test(value.trim())) {
        errorMsg = i18n.language === 'en'
          ? 'Enter a valid email address'
          : 'נא להזין כתובת דוא"ל תקינה (דוגמה: name@domain.com)';
      }
    }

    // 4. ולידציית סיסמה
    if (name === 'password') {
      if (!value) {
        errorMsg = i18n.language === 'en'
          ? 'Password is required'
          : 'סיסמה היא שדה חובה';
      } else if (value.length < 8) {
        errorMsg = i18n.language === 'en'
          ? 'Password must contain at least 8 characters'
          : 'הסיסמה חייבת להכיל לפחות 8 תווים';
      }
    }

    // 5. ולידציית אימות סיסמה
    if (name === 'confirmPassword') {
      if (!value) {
        errorMsg = i18n.language === 'en'
          ? 'Please confirm the password'
          : 'נא לאשר את הסיסמה';
      } else if (value !== allData.password) {
        errorMsg = i18n.language === 'en'
          ? 'Passwords do not match'
          : 'הסיסמאות אינן תואמות';
      }
    }

    setErrors((prev) => ({ ...prev, [name]: errorMsg }));
    return !errorMsg;
  };

  // עדכון State ובדיקת הולידציה בלייב
  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...formData, [name]: value };
    setFormData(updatedForm);

    validateField(name, value, updatedForm);

    // אם עדכנו את הסיסמה הראשית, נבדוק מחדש גם את אימות הסיסמה
    if (name === 'password' && formData.confirmPassword) {
      validateField('confirmPassword', formData.confirmPassword, updatedForm);
    }
  };

  // שליחת הטופס לאחר בדיקת כל השדות
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const isUsernameValid = validateField('username', formData.username);
    const isDisplayNameValid = validateField('displayName', formData.displayName);
    const isEmailValid = validateField('email', formData.email);
    const isPasswordValid = validateField('password', formData.password);
    const isConfirmValid = validateField('confirmPassword', formData.confirmPassword);

    if (!isUsernameValid || !isDisplayNameValid || !isEmailValid || !isPasswordValid || !isConfirmValid) {
      return;
    }

    setSubmitting(true);

    try {
      await register({
        username: formData.username.trim(),
        displayName: formData.displayName.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      navigate('/profile');
    } catch (err) {
      setServerError(err.response?.data?.error?.message || 'שגיאה בהרשמה למערכת');
    } finally {
      setSubmitting(false);
    }
  };

  const getInputClasses = (hasError, isLtr = false) =>
    `w-full rounded-xl border bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 ${
      isLtr ? 'text-left' : 'text-right'
    } ${
      hasError
        ? 'border-[#D81B45] focus:border-[#D81B45] focus:ring-2 focus:ring-[#D81B45]/20 dark:border-rose-500'
        : 'border-stone-200 focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]'
    }`;

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center py-8">
      <div className="w-full rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#161F33] sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              {t('auth.registerTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              {t('auth.registerSubtitle')}
            </p>
          </div>
        </div>

        {/* הודעת שגיאה מהשרת */}
        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* שם משתמש */}
          <div>
            <label
              htmlFor="register-username"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t('auth.username')}{' '}
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                {i18n.language === 'en'
                  ? '(English letters, numbers and underscore)'
                  : '(אנגלית, מספרים וקו תחתון)'}
              </span>
            </label>
            <input
              id="register-username"
              type="text"
              name="username"
              dir="ltr"
              autoComplete="username"
              className={getInputClasses(errors.username, true)}
              value={formData.username}
              onChange={handleChange}
              placeholder="ester_dev"
            />
            {errors.username && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.username}
              </p>
            )}
          </div>

          {/* שם תצוגה */}
          <div>
            <label
              htmlFor="register-displayName"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t('auth.displayName')}
            </label>
            <input
              id="register-displayName"
              type="text"
              name="displayName"
              autoComplete="name"
              className={getInputClasses(errors.displayName)}
              value={formData.displayName}
              onChange={handleChange}
              placeholder={i18n.language === 'en' ? 'Esther Perez' : 'אסתר פרץ'}
            />
            {errors.displayName && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.displayName}
              </p>
            )}
          </div>

          {/* דוא"ל */}
          <div>
            <label
              htmlFor="register-email"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t('auth.email')}
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              dir="ltr"
              autoComplete="email"
              className={getInputClasses(errors.email, true)}
              value={formData.email}
              onChange={handleChange}
              placeholder="ester@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.email}
              </p>
            )}
          </div>

          {/* סיסמה */}
          <div>
            <label
              htmlFor="register-password"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t('auth.password')}{' '}
              <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                ({i18n.language === 'en' ? 'At least 8 characters' : 'לפחות 8 תווים'})
              </span>
            </label>
            <input
              id="register-password"
              type="password"
              name="password"
              dir="ltr"
              autoComplete="new-password"
              className={getInputClasses(errors.password, true)}
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.password}
              </p>
            )}
          </div>

          {/* אימות סיסמה */}
          <div>
            <label
              htmlFor="register-confirmPassword"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t('auth.password')} {' '}
            </label>
            <input
              id="register-confirmPassword"
              type="password"
              name="confirmPassword"
              dir="ltr"
              autoComplete="new-password"
              className={getInputClasses(errors.confirmPassword, true)}
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* כפתור הרשמה */}
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('auth.registering') : t('nav.register')}
          </button>
        </form>

        <p className="mt-6 border-t border-stone-200/70 pt-5 text-center text-sm text-[#475569] dark:border-slate-800/60 dark:text-[#94A3B8]">
          {t('auth.haveAccount')}{' '}
          <Link
            to="/login"
            className="font-semibold text-[#D81B45] transition hover:underline dark:text-rose-400"
          >
            {i18n.language === 'en' ? 'Log in here' : 'התחברות כאן'}
          </Link>
        </p>
      </div>
    </div>
  );
};