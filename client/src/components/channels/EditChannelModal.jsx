import { useState, useEffect } from 'react';
import { updateChannel } from '../../services/channelService';

export default function EditChannelModal({ channel, isOpen, onClose, onChannelUpdated }) {
  const [formData, setFormData] = useState({
    name: channel?.name || '',
    description: channel?.description || '',
    avatarUrl: channel?.avatarUrl || '',
    bannerUrl: channel?.bannerUrl || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ✅ חייב להיות לפני ה-if (!isOpen) return null!
  useEffect(() => {
    if (isOpen && channel) {
      setFormData({
        name: channel.name || '',
        description: channel.description || '',
        avatarUrl: channel.avatarUrl || '',
        bannerUrl: channel.bannerUrl || '',
      });
      setError('');
    }
  }, [isOpen, channel]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <h2 className="text-xl font-bold text-slate-900">עריכת פרטי ערוץ</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">שם הערוץ *</label>
            <input
              type="text"
              name="name"
              required
              minLength={3}
              maxLength={50}
              value={formData.name}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">תיאור הערוץ</label>
            <textarea
              name="description"
              rows={3}
              maxLength={2000}
              value={formData.description}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">קישור לתמונת פרופיל (Avatar URL)</label>
            <input
              type="url"
              name="avatarUrl"
              value={formData.avatarUrl}
              onChange={handleChange}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left focus:border-sky-600 focus:outline-none"
              dir="ltr"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">קישור לתמונת באנר (Banner URL)</label>
            <input
              type="url"
              name="bannerUrl"
              value={formData.bannerUrl}
              onChange={handleChange}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left focus:border-sky-600 focus:outline-none"
              dir="ltr"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-slate-800 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {loading ? 'שומר...' : 'שמור שינויים'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}