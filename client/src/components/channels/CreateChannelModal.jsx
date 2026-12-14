import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createChannel } from '../../services/channelService';

export default function CreateChannelModal({ isOpen, onClose, onChannelCreated }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    bannerUrl: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await createChannel(formData);
      if (onChannelCreated) onChannelCreated(data);
      onClose();
      navigate(`/channel/${data.channel._id}`);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בפתיחת הערוץ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <h2 className="text-xl font-bold text-slate-900">פתיחת ערוץ יוצר חדש</h2>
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
              required
              minLength={3}
              maxLength={50}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="לדוגמה: שיעורי הרב..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">תיאור הערוץ</label>
            <textarea
              rows={3}
              maxLength={2000}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="ספרו בקצרה על התכנים שיעלו בערוץ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">קישור לתמונת באנר (אופציונלי)</label>
            <input
              type="url"
              value={formData.bannerUrl}
              onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
              placeholder="https://..."
              dir="ltr"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-left focus:border-sky-600 focus:outline-none"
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
              className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {loading ? 'פותח ערוץ...' : 'צור ערוץ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}