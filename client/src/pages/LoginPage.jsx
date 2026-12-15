import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בהתחברות למערכת');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 p-6 bg-white rounded-lg shadow-md dir-rtl text-right">
      <h2 className="text-2xl font-bold mb-6 text-center text-red-600">התחברות ל-YedidNefesh</h2>
      
      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">דוא"ל</label>
          <input
            type="email"
            required
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">סיסמה</label>
          <input
            type="password"
            required
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md transition duration-200"
        >
          {submitting ? 'מתחבר...' : 'התחבר'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-gray-600">
        עדיין אין לך חשבון?{' '}
        <Link to="/register" className="text-red-600 font-semibold hover:underline">
          הרשם כאן
        </Link>
      </p>
    </div>
  );
};
