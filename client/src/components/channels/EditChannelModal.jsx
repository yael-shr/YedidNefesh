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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200/80 bg-white p-6 shadow-2xl transition-colors dark:border-slate-800/80 dark:bg-[#161F33]">
        <div className="mb-5 flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">עריכת פרטי ערוץ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] transition hover:bg-stone-100 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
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
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              תיאור הערוץ
            </label>
            <textarea
              name="description"
              rows={3}
              maxLength={2000}
              value={formData.description}
              onChange={handleChange}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          {/* תמונת פרופיל של הערוץ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                תמונת פרופיל (Avatar)
              </label>
              <div className="flex gap-1 rounded-full bg-stone-100 p-1 text-xs dark:bg-[#0F1629]">
                <button
                  type="button"
                  onClick={() => setAvatarMode('url')}
                  className={`rounded-full px-3 py-1 transition ${
                    avatarMode === 'url'
                      ? 'bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-[#161F33] dark:text-white'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  קישור
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarMode('file')}
                  className={`rounded-full px-3 py-1 transition ${
                    avatarMode === 'file'
                      ? 'bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-[#161F33] dark:text-white'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              />
            ) : (
              <input
                key="avatar-file"
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileChange(e, 'avatarUrl')}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-[#475569] file:ml-3 file:rounded-full file:border-0 file:bg-[#D81B45] file:px-3.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-[#B01235] dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-[#94A3B8]"
              />
            )}

            {formData.avatarUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={formData.avatarUrl}
                  alt="תצוגה מקדימה לתמונת פרופיל"
                  className="h-14 w-14 rounded-full border border-stone-200 object-cover dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, avatarUrl: '' }))}
                  className="text-xs font-medium text-[#D81B45] hover:underline dark:text-rose-400"
                >
                  הסר תמונה
                </button>
              </div>
            )}
          </div>

          {/* תמונת באנר של הערוץ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
                תמונת באנר (Banner)
              </label>
              <div className="flex gap-1 rounded-full bg-stone-100 p-1 text-xs dark:bg-[#0F1629]">
                <button
                  type="button"
                  onClick={() => setBannerMode('url')}
                  className={`rounded-full px-3 py-1 transition ${
                    bannerMode === 'url'
                      ? 'bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-[#161F33] dark:text-white'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  קישור
                </button>
                <button
                  type="button"
                  onClick={() => setBannerMode('file')}
                  className={`rounded-full px-3 py-1 transition ${
                    bannerMode === 'file'
                      ? 'bg-white font-semibold text-[#0F172A] shadow-xs dark:bg-[#161F33] dark:text-white'
                      : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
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
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
              />
            ) : (
              <input
                key="banner-file"
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileChange(e, 'bannerUrl')}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-[#475569] file:ml-3 file:rounded-full file:border-0 file:bg-[#D81B45] file:px-3.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-[#B01235] dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-[#94A3B8]"
              />
            )}

            {formData.bannerUrl && (
              <div className="space-y-1.5 pt-1">
                <img
                  src={formData.bannerUrl}
                  alt="תצוגה מקדימה לתמונת באנר"
                  className="h-24 w-full rounded-xl border border-stone-200 object-cover dark:border-slate-700"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, bannerUrl: '' }))}
                  className="text-xs font-medium text-[#D81B45] hover:underline dark:text-rose-400"
                >
                  הסר באנר
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-stone-200/80 pt-4 dark:border-slate-800/60">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-stone-200 bg-white px-5 py-2 text-sm font-medium text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'שומר...' : 'שמור שינויים'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}