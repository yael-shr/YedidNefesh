import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { useVideoForumSocket } from '../../socket/socketClient';

function formatTimeRange(opensAt, closesAt, language) {
  const fmt = (d) =>
    new Date(d).toLocaleString(language === 'en' ? 'en-US' : 'he-IL', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  return `${fmt(opensAt)} – ${fmt(closesAt)}`;
}

function getStatusMeta(status, language) {
  if (status === 'active') {
    return {
      label: language === 'en' ? '🟢 Open for discussion' : '🟢 פתוח לדיון',
      badge:
        'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
    };
  }
  if (status === 'scheduled') {
    return {
      label: language === 'en' ? 'Not opened yet' : 'טרם נפתח',
      badge:
        'border border-amber-200 bg-amber-50 text-[#B45309] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
    };
  }
  return {
    label: language === 'en' ? 'Locked (archive)' : 'נעול (ארכיון)',
    badge:
      'border border-stone-200 bg-stone-100 text-[#475569] dark:border-slate-700 dark:bg-[#0F1629] dark:text-[#94A3B8]',
  };
}

export default function ScheduledForumSection({ videoId, video }) {
  const { i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const currentUserId = String(user?._id || user?.id || '');

  const channelOwnerId = String(
    video?.channelId?.ownerId?._id ||
      video?.channelId?.ownerId ||
      video?.channelOwnerId ||
      ''
  );
  const canCreateTopic =
    isAuthenticated &&
    ((Array.isArray(user?.roles) && user.roles.includes('admin')) ||
      (Boolean(user?.hasChannel) &&
        Boolean(channelOwnerId) &&
        channelOwnerId === currentUserId));

  const [topics, setTopics] = useState([]);
  const [expandedTopicId, setExpandedTopicId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [opensAt, setOpensAt] = useState('');
  const [closesAt, setClosesAt] = useState('');
  const [creating, setCreating] = useState(false);

  const [drafts, setDrafts] = useState({});
  const [sendingTopicId, setSendingTopicId] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/videos/${videoId}/forums`)
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.topics ?? [];
        setTopics(Array.isArray(list) ? list : []);
        setLoading(false);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message ||
            'שגיאה בטעינת הפורום המתוזמן'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [videoId]);

  const handleIncomingTopic = useCallback((newTopic) => {
    if (!newTopic?._id) return;
    setTopics((prev) => {
      if (prev.some((t) => String(t._id) === String(newTopic._id))) return prev;
      return [{ ...newTopic, posts: Array.isArray(newTopic.posts) ? newTopic.posts : [] }, ...prev];
    });
  }, []);

  const handleIncomingPost = useCallback((topicId, newPost) => {
    if (!topicId || !newPost?._id) return;
    setTopics((prev) =>
      prev.map((topic) => {
        if (String(topic._id) !== String(topicId)) return topic;
        const currentPosts = Array.isArray(topic.posts) ? topic.posts : [];
        if (currentPosts.some((p) => String(p._id) === String(newPost._id))) {
          return topic;
        }
        return { ...topic, posts: [...currentPosts, newPost] };
      })
    );
  }, []);

  useVideoForumSocket(videoId, {
    onTopicCreated: handleIncomingTopic,
    onPostCreated: handleIncomingPost,
  });

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    if (!title.trim() || !opensAt || !closesAt) return;

    try {
      setCreating(true);
      setError('');
      const res = await api.post(`/videos/${videoId}/forums`, {
        title: title.trim(),
        description: description.trim(),
        opensAt,
        closesAt,
      });
      const createdTopic = res.data?.data?.topic || null;
      if (createdTopic) {
        handleIncomingTopic(createdTopic);
        setExpandedTopicId(createdTopic._id);
      }
      setTitle('');
      setDescription('');
      setOpensAt('');
      setClosesAt('');
      setShowCreateForm(false);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בפתיחת נושא הדיון');
    } finally {
      setCreating(false);
    }
  };

  const handleSendPost = async (e, topicId) => {
    e.preventDefault();
    const content = (drafts[topicId] || '').trim();
    if (!content) return;

    try {
      setSendingTopicId(topicId);
      setError('');
      const res = await api.post(`/forums/${topicId}/posts`, { content });
      const createdPost = res.data?.data?.post || null;
      if (createdPost) {
        handleIncomingPost(topicId, createdPost);
        setExpandedTopicId(topicId);
      }
      setDrafts((prev) => ({ ...prev, [topicId]: '' }));
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בשליחת ההודעה');
    } finally {
      setSendingTopicId(null);
    }
  };

  return (
    <section dir="rtl" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 pb-3 dark:border-slate-800/60">
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
          {i18n.language === 'en' ? 'Scheduled forums' : 'פורומים מתוזמנים'}
        </h2>

        {canCreateTopic && (
          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="rounded-full bg-[#D81B45] px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            {showCreateForm
              ? (i18n.language === 'en' ? 'Close' : 'סגירה')
              : (i18n.language === 'en' ? 'Open a new discussion' : 'פתיחת נושא דיון חדש')}
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {showCreateForm && canCreateTopic && (
        <form
          onSubmit={handleCreateTopic}
          className="space-y-3 rounded-2xl border border-stone-200/80 bg-stone-50 p-4 dark:border-slate-700/80 dark:bg-[#0F1629]"
        >
          <input
            type="text"
            required
            minLength={3}
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={i18n.language === 'en' ? 'Discussion title...' : 'כותרת נושא הדיון...'}
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60"
          />
          <textarea
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={i18n.language === 'en' ? 'Short description (optional)...' : 'תיאור קצר (אופציונלי)...'}
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Opens at' : 'מועד פתיחה'}
              <input
                type="datetime-local"
                required
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:focus:border-[#D81B45]/60"
              />
            </label>
            <label className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              {i18n.language === 'en' ? 'Closes at' : 'מועד סגירה'}
              <input
                type="datetime-local"
                required
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-[#0F172A] outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700 dark:bg-[#161F33] dark:text-white dark:focus:border-[#D81B45]/60"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-full border border-stone-200 bg-white px-4 py-1.5 text-sm font-medium text-[#475569] transition hover:bg-stone-100 dark:border-slate-700 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:bg-[#1D2840]"
            >
              {i18n.language === 'en' ? 'Cancel' : 'ביטול'}
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-full bg-[#D81B45] px-5 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
            >
              {creating
                ? (i18n.language === 'en' ? 'Opening...' : 'פותח...')
                : (i18n.language === 'en' ? 'Save topic' : 'שמור נושא')}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-14 rounded-2xl border border-stone-200/80 bg-stone-50 dark:border-slate-800/60 dark:bg-[#0F1629]"
            />
          ))}
        </div>
      ) : topics.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50/70 p-6 text-center text-sm text-[#64748B] dark:border-slate-800/80 dark:bg-[#0F1629]/60 dark:text-[#94A3B8]">
          {i18n.language === 'en'
            ? 'There are no scheduled discussions for this video.'
            : 'אין נושאי דיון מתוזמנים לסרטון זה.'}
        </p>
      ) : (
        <div className="space-y-3">
          {topics.map((topic) => {
            const statusMeta = getStatusMeta(topic.status, i18n.language);
            const isExpanded = expandedTopicId === topic._id;
            const isActive = topic.status === 'active';
            const posts = Array.isArray(topic.posts) ? topic.posts : [];

            return (
              <div
                key={topic._id}
                className="rounded-2xl border border-stone-200/80 bg-stone-50/80 p-4 transition-colors dark:border-slate-800/80 dark:bg-[#0F1629]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTopicId((prev) => (prev === topic._id ? null : topic._id))
                  }
                  className="flex w-full flex-wrap items-center justify-between gap-2 text-right"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0F172A] dark:text-white">
                      {topic.title}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badge}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <span
                    className="text-xs text-[#64748B] dark:text-[#94A3B8]"
                    dir="ltr"
                  >
                    {formatTimeRange(topic.opensAt, topic.closesAt, i18n.language)}
                  </span>
                </button>

                {isExpanded && (
                  <div className="mt-4 border-t border-stone-200/80 pt-3 dark:border-slate-800/60">
                    {topic.description && (
                      <p className="mb-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                        {topic.description}
                      </p>
                    )}

                    <div className="space-y-2.5">
                      {posts.length === 0 ? (
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {i18n.language === 'en'
                            ? 'No messages in this discussion yet.'
                            : 'אין עדיין הודעות בדיון.'}
                        </p>
                      ) : (
                        posts.map((post) => {
                          const authorName =
                            post.authorId?.displayName ||
                            post.authorId?.username ||
                            'משתמש';
                          return (
                            <div
                              key={post._id}
                              className="rounded-xl border border-stone-200/80 bg-white px-3.5 py-2.5 shadow-2xs dark:border-slate-800/60 dark:bg-[#161F33]"
                            >
                              <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                                {authorName}
                              </div>
                              <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-line text-[#475569] dark:text-slate-200">
                                {post.content}
                              </p>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {isActive && isAuthenticated && (
                      <form
                        onSubmit={(e) => handleSendPost(e, topic._id)}
                        className="mt-3 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          maxLength={2000}
                          value={drafts[topic._id] || ''}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [topic._id]: e.target.value,
                            }))
                          }
                          placeholder={i18n.language === 'en'
                            ? 'Write a discussion message...'
                            : 'כתבי הודעה בדיון...'}
                          className="flex-1 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition focus:border-[#D81B45]/60 focus:ring-2 focus:ring-[#D81B45]/15 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:placeholder-[#94A3B8]/60 dark:focus:border-[#D81B45]/60"
                        />
                        <button
                          type="submit"
                          disabled={
                            sendingTopicId === topic._id ||
                            !(drafts[topic._id] || '').trim()
                          }
                          className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235] disabled:opacity-50"
                        >
                          {sendingTopicId === topic._id
                            ? (i18n.language === 'en' ? 'Sending...' : 'שולח...')
                            : (i18n.language === 'en' ? 'Send' : 'שליחה')}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}