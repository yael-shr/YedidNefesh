import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';

export default function ShareVideoModal({ videoId, onClose }) {
  const { t, i18n } = useTranslation();
  const isEnglish = i18n.language === 'en';
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [sendingShare, setSendingShare] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const fetchRecipients = async (query = '') => {
    try {
      setLoadingUsers(true);
      setError('');
      const response = await api.get('/share/users', {
        params: { q: query },
      });
      const list = response.data?.data?.users ?? [];
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(
        err.response?.data?.error?.message || t('shareModal.loadError')
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!selectedUserId) {
      setError(t('shareModal.selectUser'));
      return;
    }

    try {
      setSendingShare(true);
      setError('');
      setFeedback('');
      await api.post('/share/video', {
        videoId,
        recipientId: selectedUserId,
      });
      setFeedback(t('shareModal.success'));
      setSelectedUserId('');
    } catch (err) {
      setError(
        err.response?.data?.error?.message || t('shareModal.sendError')
      );
    } finally {
      setSendingShare(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/share/users', { params: { q: '' } })
      .then((response) => {
        if (!active) return;
        const list = response.data?.data?.users ?? [];
        setUsers(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message || t('shareModal.loadError')
        );
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => {
      active = false;
    };
  }, [videoId]);

  return (
    <div
      dir={isEnglish ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <form
        onSubmit={handleSend}
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-slate-700/80 dark:bg-[#161F33]"
      >
        <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-700/80">
          <h2 className="font-bold text-[#0F172A] dark:text-white">{t('shareModal.title')}</h2>
          <button type="button" onClick={onClose} aria-label={t('shareModal.close')}>✕</button>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value);
            fetchRecipients(event.target.value);
          }}
          placeholder={t('shareModal.searchPlaceholder')}
          className="mt-4 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] placeholder-[#64748B] outline-none dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white dark:placeholder-[#94A3B8]"
        />
        <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-stone-200 dark:border-slate-700/80">
          {loadingUsers ? (
            <p className="p-3 text-xs">{t('shareModal.loadingUsers')}</p>
          ) : users.length === 0 ? (
            <p className="p-3 text-xs">{t('shareModal.noUsers')}</p>
          ) : users.map((user) => (
            <button
              key={user._id}
              type="button"
              onClick={() => setSelectedUserId(user._id)}
              className={`block w-full px-3.5 py-2.5 text-start ${
                String(selectedUserId) === String(user._id)
                  ? 'bg-[#D81B45]/10 font-semibold text-[#D81B45]'
                  : 'text-[#0F172A] hover:bg-stone-50 dark:text-white dark:hover:bg-[#1E293B]'
              }`}
            >
              <span className="font-medium">{user.displayName}</span>
              {user.username && (
                <span className="ms-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">@{user.username}</span>
              )}
            </button>
          ))}
        </div>
        {error && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{error}</p>}
        {feedback && <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">{feedback}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full border border-stone-300 px-4 py-2 text-xs text-[#0F172A] dark:border-slate-700/80 dark:text-white">
            {t('shareModal.close')}
          </button>
          <button
            type="submit"
            disabled={sendingShare || !selectedUserId}
            className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {sendingShare ? t('shareModal.sending') : t('shareModal.send')}
          </button>
        </div>
      </form>
    </div>
  );
}
