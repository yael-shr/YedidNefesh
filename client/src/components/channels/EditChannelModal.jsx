import { useState, useEffect } from 'react';
import { updateChannel } from '../../services/channelService';

export default function EditChannelModal({ channel, isOpen, onClose, onChannelUpdated }) {
  const [formData, setFormData] = useState({
    name: channel?.name || '',
    description: channel?.description || '',
    avatarUrl: channel?.avatarUrl || '',
    bannerUrl: channel?.bannerUrl || '',
  });
  const [avatarMode, setAvatarMode] = useState('url'); // 'url' | 'file'
  const [bannerMode, setBannerMode] = useState('url'); // 'url' | 'file'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && channel) {
      const currentAvatar = channel.avatarUrl || '';
      const currentBanner = channel.bannerUrl || '';

      setFormData({
        name: channel.name || '',
        description: channel.description || '',
        avatarUrl: currentAvatar,
        bannerUrl: currentBanner,
      });
      setAvatarMode(currentAvatar.startsWith('data:') ? 'file' : 'url');
      setBannerMode(currentBanner.startsWith('data:') ? 'file' : 'url');
      setError('');
    }
  }, [isOpen, channel]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

<<<<<<< HEAD
  const compressImageToBase64 = (file, maxWidth, quality = 0.8) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ'));
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => reject(new Error('הקובץ אינו תמונה תקינה'));
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // המרה ל-WebP (דחיסה מצוינת); דפדפנים ישנים יחזירו אוטומטית PNG
          resolve(canvas.toDataURL('image/webp', quality));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });

  const handleImageFileChange = async (e, field) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('ניתן להעלות קבצי תמונה בלבד (JPG, PNG, WebP)');
      e.target.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('גודל התמונה המקסימלי הוא 15MB');
      e.target.value = '';
      return;
    }

    try {
      const maxWidth = field === 'avatarUrl' ? 400 : 1200;
      const quality = field === 'avatarUrl' ? 0.8 : 0.7;
      const compressedBase64 = await compressImageToBase64(file, maxWidth, quality);
      setFormData((prev) => ({
        ...prev,
        [field]: compressedBase64,
      }));
    } catch (err) {
      setError(err.message || 'שגיאה בעיבוד התמונה');
    } finally {
      e.target.value = '';
    }
  };
=======
const compressImageToBase64 = (file, maxWidth, quality = 0.8) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('שגיאה בקריאת הקובץ'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('הקובץ אינו תמונה תקינה'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // המרה ל-WebP (דחיסה מצוינת); דפדפנים ישנים יחזירו אוטומטית PNG
        resolve(canvas.toDataURL('image/webp', quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

const handleImageFileChange = async (e, field) => {
  setError('');
  const file = e.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    setError('ניתן להעלות קבצי תמונה בלבד (JPG, PNG, WebP)');
    return;
  }

  if (file.size > 15 * 1024 * 1024) {
    setError('גודל התמונה המקסימלי הוא 15MB');
    return;
  }

try {
    const maxWidth = field === 'avatarUrl' ? 400 : 1200;
    const quality = field === 'avatarUrl' ? 0.8 : 0.7;
    const compressedBase64 = await compressImageToBase64(file, maxWidth, quality);
    setFormData((prev) => ({
      ...prev,
      [field]: compressedBase64,
    }));
  } catch (err) {
    setError(err.message || 'שגיאה בעיבוד התמונה');
  }
};
>>>>>>> origin/dev

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { channel: updated } = await updateChannel(channel._id, formData);
      onChannelUpdated(updated);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בעדכון פרטי הערוץ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl transition-colors dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">עריכת פרטי ערוץ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              שם הערוץ *
            </label>
            <input
              type="text"
              name="name"
              required
              minLength={3}
              maxLength={50}
              value={formData.name}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              תיאור הערוץ
            </label>
            <textarea
              name="description"
              rows={3}
              maxLength={2000}
              value={formData.description}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* תמונת פרופיל של הערוץ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                תמונת פרופיל (Avatar)
              </label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setAvatarMode('url')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    avatarMode === 'url'
                      ? 'bg-white font-medium text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  קישור
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarMode('file')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    avatarMode === 'file'
                      ? 'bg-white font-medium text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  העלאת קובץ
                </button>
              </div>
            </div>

            {avatarMode === 'url' ? (
              <input
                key="avatar-url"
                type="url"
                name="avatarUrl"
                value={formData.avatarUrl.startsWith('data:') ? '' : formData.avatarUrl}
                onChange={handleChange}
                placeholder="https://..."
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              />
            ) : (
              <input
                key="avatar-file"
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileChange(e, 'avatarUrl')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:ml-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-xs file:font-medium file:text-white hover:file:bg-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:file:bg-sky-600 dark:hover:file:bg-sky-700"
              />
            )}

            {formData.avatarUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={formData.avatarUrl}
                  alt="תצוגה מקדימה לתמונת פרופיל"
                  className="h-14 w-14 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, avatarUrl: '' }))}
                  className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                >
                  הסר תמונה
                </button>
              </div>
            )}
          </div>

          {/* תמונת באנר של הערוץ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                תמונת באנר (Banner)
              </label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setBannerMode('url')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    bannerMode === 'url'
                      ? 'bg-white font-medium text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  קישור
                </button>
                <button
                  type="button"
                  onClick={() => setBannerMode('file')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    bannerMode === 'file'
                      ? 'bg-white font-medium text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  העלאת קובץ
                </button>
              </div>
            </div>

            {bannerMode === 'url' ? (
              <input
                key="banner-url"
                type="url"
                name="bannerUrl"
                value={formData.bannerUrl.startsWith('data:') ? '' : formData.bannerUrl}
                onChange={handleChange}
                placeholder="https://..."
                dir="ltr"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-left text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
              />
            ) : (
              <input
                key="banner-file"
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileChange(e, 'bannerUrl')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:ml-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1 file:text-xs file:font-medium file:text-white hover:file:bg-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:file:bg-sky-600 dark:hover:file:bg-sky-700"
              />
            )}

            {formData.bannerUrl && (
              <div className="space-y-1.5 pt-1">
                <img
                  src={formData.bannerUrl}
                  alt="תצוגה מקדימה לתמונת באנר"
                  className="h-24 w-full rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, bannerUrl: '' }))}
                  className="text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                >
                  הסר באנר
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-100 px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 disabled:opacity-50 dark:bg-sky-600 dark:hover:bg-sky-700"
            >
              {loading ? 'שומר...' : 'שמור שינויים'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}