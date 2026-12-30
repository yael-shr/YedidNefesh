import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { createChannel } from '../../services/channelService';

export default function CreateChannelModal({ isOpen, onClose, onChannelCreated }) {
  const { t } = useTranslation();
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
      const createdChannel = data?.channel || data;
      if (onChannelCreated) {
        onChannelCreated(createdChannel);
      }
      onClose();
      if (createdChannel?._id) {
        navigate(`/channel/${createdChannel._id}`);
      }
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          (t('channelModal.createError') || 'שגיאה בפתיחת הערוץ')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200/80 bg-white p-6 shadow-2xl transition-colors dark:border-slate-800/80 dark:bg-[#161F33]">
        <div className="mb-5 flex items-center justify-between border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">{t('channelModal.createTitle')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {t('channelModal.name')} *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={50}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={t('channelModal.placeholderName')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {t('channelModal.description')}
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={t('channelModal.placeholderDescription')}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
              {t('channelModal.bannerUrl')}
            </label>
            <input
              type="url"
              value={formData.bannerUrl}
              onChange={(e) => setFormData({ ...formData, bannerUrl: e.target.value })}
              placeholder="https://..."
              dir="ltr"
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-left text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:bg-white focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60 dark:focus:bg-[#0F1629]"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-stone-200/80 pt-4 dark:border-slate-800/60">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-stone-200 bg-white px-5 py-2 text-sm font-medium text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
            >
              {loading ? t('channelModal.creating') : t('channelModal.create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}