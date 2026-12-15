import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const RegisterPage = () => {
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

  // 🔍 פונקציית ולידציה מקיפה לפי שדה
  const validateField = (name, value, allData = formData) => {
    let errorMsg = '';

    // 1. ולידציית שם משתמש
    if (name === 'username') {
      const reservedUsernames = ['admin', 'support', 'system', 'root'];
      if (!value.trim()) {
        errorMsg = 'שם משתמש הוא שדה חובה';
      } else if (value.length < 3 || value.length > 20) {
        errorMsg = 'שם המשתמש חייב להיות בין 3 ל-20 תווים';
      } else if (!/^[a-zA-Z0-9_]+$/.test(value)) {
        errorMsg = 'שם משתמש יכול להכיל אותיות באנגלית, מספרים וקו תחתון בלבד';
      } else if (reservedUsernames.includes(value.toLowerCase())) {
        errorMsg = 'שם משתמש זה שמור למערכת ולא ניתן לבחירה';
      }
    }

    // 2. ולידציית שם תצוגה
    if (name === 'displayName') {
      if (!value.trim()) {
        errorMsg = 'שם תצוגה הוא שדה חובה';
      } else if (value.length < 2 || value.length > 30) {
        errorMsg = 'שם תצוגה חייב להיות בין 2 ל-30 תווים';
      }
    }

    // 3. ולידציית דוא"ל
    if (name === 'email') {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!value.trim()) {
        errorMsg = 'כתובת דוא"ל היא שדה חובה';
      } else if (!emailRegex.test(value.trim())) {
        errorMsg = 'נא להזין כתובת דוא"ל תקינה (דוגמה: name@domain.com)';
      }
    }

    // 4. ולידציית סיסמה
    if (name === 'password') {
      if (!value) {
        errorMsg = 'סיסמה היא שדה חובה';
      } else if (value.length < 8) {
        errorMsg = 'הסיסמה חייבת להכיל לפחות 8 תווים';
      }
    }

    // 5. ולידציית אימות סיסמה
    if (name === 'confirmPassword') {
      if (!value) {
        errorMsg = 'נא לאשר את הסיסמה';
      } else if (value !== allData.password) {
        errorMsg = 'הסיסמאות אינן תואמות';
      }
    }

    setErrors((prev) => ({ ...prev, [name]: errorMsg }));
    return !errorMsg;
  };

  // ✏️ עדכון State ובדיקת הולידציה בלייב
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

  // 🚀 שליחת הטופס לאחר בדיקת כל השדות
  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    // הרצת ולידציה מלאה על כל השדות לפני השליחה לשרת
    const isUsernameValid = validateField('username', formData.username);
    const isDisplayNameValid = validateField('displayName', formData.displayName);
    const isEmailValid = validateField('email', formData.email);
    const isPasswordValid = validateField('password', formData.password);
    const isConfirmValid = validateField('confirmPassword', formData.confirmPassword);

    if (!isUsernameValid || !isDisplayNameValid || !isEmailValid || !isPasswordValid || !isConfirmValid) {
      return; // עצירת שליחה במידה ויש שגיאה
    }

    setSubmitting(true);

    try {
      // שליחת הנתונים ל-AuthContext (ללא שדה confirmPassword)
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

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow-md dir-rtl text-right">
      <h2 className="text-2xl font-bold mb-6 text-center text-red-600">הרשמה ל-YedidNefesh</h2>

      {/* הודעת שגיאה מהשרת (כגון אימייל או שם משתמש תפוסים) */}
      {serverError && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-md text-sm">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* שם משתמש */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            שם משתמש <span className="text-gray-400 text-xs">(אנגלית, מספרים וקו תחתון)</span>
          </label>
          <input
            type="text"
            name="username"
            className={`w-full px-3 py-2 border rounded-md outline-none transition ${
              errors.username ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'focus:ring-2 focus:ring-red-500'
            }`}
            value={formData.username}
            onChange={handleChange}
            placeholder="ester_dev"
          />
          {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username}</p>}
        </div>

        {/* שם תצוגה */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם תצוגה</label>
          <input
            type="text"
            name="displayName"
            className={`w-full px-3 py-2 border rounded-md outline-none transition ${
              errors.displayName ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'focus:ring-2 focus:ring-red-500'
            }`}
            value={formData.displayName}
            onChange={handleChange}
            placeholder="אסתר פרץ"
          />
          {errors.displayName && <p className="mt-1 text-xs text-red-600">{errors.displayName}</p>}
        </div>

        {/* דוא"ל */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">כתובת דוא"ל</label>
          <input
            type="email"
            name="email"
            className={`w-full px-3 py-2 border rounded-md outline-none transition ${
              errors.email ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'focus:ring-2 focus:ring-red-500'
            }`}
            value={formData.email}
            onChange={handleChange}
            placeholder="ester@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>

        {/* סיסמה */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            סיסמה <span className="text-gray-400 text-xs">(לפחות 8 תווים)</span>
          </label>
          <input
            type="password"
            name="password"
            className={`w-full px-3 py-2 border rounded-md outline-none transition ${
              errors.password ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'focus:ring-2 focus:ring-red-500'
            }`}
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>

        {/* אימות סיסמה */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אימות סיסמה</label>
          <input
            type="password"
            name="confirmPassword"
            className={`w-full px-3 py-2 border rounded-md outline-none transition ${
              errors.confirmPassword ? 'border-red-500 focus:ring-2 focus:ring-red-200' : 'focus:ring-2 focus:ring-red-500'
            }`}
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="••••••••"
          />
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>}
        </div>

        {/* כפתור הרשמה */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md transition duration-200 disabled:opacity-50"
        >
          {submitting ? 'יוצר חשבון...' : 'הרשמי למערכת'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600">
        כבר יש לך חשבון?{' '}
        <Link to="/login" className="text-red-600 font-semibold hover:underline">
          התחברי כאן
        </Link>
      </p>
    </div>
  );
};