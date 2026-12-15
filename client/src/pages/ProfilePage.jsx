import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateMeApi, getMeApi } from '../services/userService';
import { createChannel } from '../services/channelService';
import { createBusinessProfile } from '../services/businessService';

export const ProfilePage = () => {
  const { user, updateUserState } = useAuth();

  // 1. State לעריכת פרטים אישיים
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // 2. State לפתיחת ערוץ יוצר
  const [showChannelForm, setShowChannelForm] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [channelDesc, setChannelDesc] = useState('');
  const [channelLoading, setChannelLoading] = useState(false);

  // 3. State להפעלת פרופיל עסקי
  const [showBusinessForm, setShowBusinessForm] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [businessIdNumber, setBusinessIdNumber] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [businessLoading, setBusinessLoading] = useState(false);

  // טיפול בשמירת פרטים אישיים
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const updatedUser = await updateMeApi({ displayName, bio });
      updateUserState(updatedUser);
      setMessage('הפרופיל עודכן בהצלחה!');
    } catch (err) {
      setMessage(err.response?.data?.error?.message || 'שגיאה בעדכון הפרופיל');
    } finally {
      setSaving(false);
    }
  };

  // טיפול בפתיחת ערוץ יוצר
  const handleCreateChannel = async (e) => {
    e.preventDefault();
    setChannelLoading(true);
    setMessage('');

    try {
      await createChannel({ name: channelName, description: channelDesc });
      // שליפה מחדש של פרטי המשתמש כדי לעדכן את הדגל hasChannel ב-Context
      const freshUser = await getMeApi();
      updateUserState(freshUser);
      setShowChannelForm(false);
      setMessage('🎉 הערוץ שלך נוצר בהצלחה! עכשיו יש לך הרשאת יוצר תוכן.');
    } catch (err) {
      setMessage(err.response?.data?.error?.message || 'שגיאה בפתיחת הערוץ');
    } finally {
      setChannelLoading(false);
    }
  };

  // טיפול בהפעלת פרופיל עסקי
  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    setBusinessLoading(true);
    setMessage('');

    try {
      await createBusinessProfile({ companyName, businessIdNumber, contactEmail });
      // שליפה מחדש של פרטי המשתמש כדי לעדכן את הדגל hasBusinessProfile ב-Context
      const freshUser = await getMeApi();
      updateUserState(freshUser);
      setShowBusinessForm(false);
      setMessage('💼 הפרופיל העסקי הופעל בהצלחה! עכשיו יש לך גישה לדשבורד מפרסם.');
    } catch (err) {
      setMessage(err.response?.data?.error?.message || 'שגיאה בהפעלת הפרופיל העסקי');
    } finally {
      setBusinessLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-md dir-rtl text-right">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">הפרופיל שלי</h2>

      {message && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 text-blue-700 rounded-md text-sm">
          {message}
        </div>
      )}

      {/* תצוגת פרטי המשתמש והדגלים */}
      <div className="mb-6 p-4 bg-gray-50 rounded-md border border-gray-200 space-y-2">
        <p><strong>שם משתמש:</strong> {user?.username}</p>
        <p><strong>דוא"ל:</strong> {user?.email}</p>
        <p><strong>תפקידים:</strong> {user?.roles?.join(', ')}</p>
        <div className="flex items-center space-x-4 space-x-reverse pt-2 border-t mt-2">
          <span>
            <strong>ערוץ יוצר:</strong>{' '}
            {user?.hasChannel ? (
              <span className="text-green-600 font-semibold">פעיל ✅</span>
            ) : (
              <span className="text-gray-500">לא פתוח</span>
            )}
          </span>
          <span>
            <strong>פרופיל עסקי:</strong>{' '}
            {user?.hasBusinessProfile ? (
              <span className="text-green-600 font-semibold">פעיל ✅</span>
            ) : (
              <span className="text-gray-500">לא פתוח</span>
            )}
          </span>
        </div>
      </div>

      {/* כפתורי פתיחת ערוץ / פרופיל עסקי */}
      <div className="mb-6 flex flex-wrap gap-4">
        {!user?.hasChannel && (
          <button
            type="button"
            onClick={() => setShowChannelForm(!showChannelForm)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md transition"
          >
            {showChannelForm ? 'ביטול' : '➕ פתיחת ערוץ יוצר תוכן'}
          </button>
        )}

        {!user?.hasBusinessProfile && (
          <button
            type="button"
            onClick={() => setShowBusinessForm(!showBusinessForm)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-md transition"
          >
            {showBusinessForm ? 'ביטול' : '💼 הפעלת פרופיל עסקי למפרסם'}
          </button>
        )}
      </div>

      {/* טופס פתיחת ערוץ */}
      {showChannelForm && (
        <form onSubmit={handleCreateChannel} className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg space-y-4">
          <h3 className="text-lg font-bold text-red-700">פתיחת ערוץ חדש ב-YedidNefesh</h3>
          <div>
            <label className="block text-sm font-medium mb-1">שם הערוץ</label>
            <input
              type="text"
              required
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder="לדוגמה: שיעורי תורה וחיזוק"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">תיאור הערוץ</label>
            <textarea
              rows="2"
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
              value={channelDesc}
              onChange={(e) => setChannelDesc(e.target.value)}
              placeholder="ספרי בקצרה על התכנים שיועלו בערוץ..."
            />
          </div>
          <button
            type="submit"
            disabled={channelLoading}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-semibold transition"
          >
            {channelLoading ? 'יוצר ערוץ...' : 'צור ערוץ'}
          </button>
        </form>
      )}

      {/* טופס הפעלת פרופיל עסקי */}
      {showBusinessForm && (
        <form onSubmit={handleCreateBusiness} className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-4">
          <h3 className="text-lg font-bold text-amber-800">הגדרת פרופיל עסקי למפרסם</h3>
          <div>
            <label className="block text-sm font-medium mb-1">שם העסק / העמותה</label>
            <input
              type="text"
              required
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500 outline-none"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">מספר ח.פ / ע.מ</label>
            <input
              type="text"
              required
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500 outline-none"
              value={businessIdNumber}
              onChange={(e) => setBusinessIdNumber(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">אימייל ליצירת קשר</label>
            <input
              type="email"
              required
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500 outline-none"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={businessLoading}
            className="px-4 py-2 bg-amber-600 text-white rounded-md hover:bg-amber-700 font-semibold transition"
          >
            {businessLoading ? 'מפעיל...' : 'הפעל פרופיל עסקי'}
          </button>
        </form>
      )}

      {/* טופס עריכת פרופיל אישי */}
      <form onSubmit={handleSave} className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-bold text-gray-800">עריכת פרטי פרופיל</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם תצוגה</label>
          <input
            type="text"
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אודות (Bio)</label>
          <textarea
            rows="3"
            className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-red-500 outline-none"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md transition duration-200"
        >
          {saving ? 'שומר...' : 'שמור שינויים'}
        </button>
      </form>
    </div>
  );
};