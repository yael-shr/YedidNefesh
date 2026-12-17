import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { useVideoForumSocket } from '../socket/socketClient';

function formatTimeRange(opensAt, closesAt) {
  const fmt = (d) =>
    new Date(d).toLocaleString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  return `${fmt(opensAt)} – ${fmt(closesAt)}`;
}

function getStatusMeta(status) {
  if (status === 'active') {
    return { label: 'פתוח לדיון', badge: 'bg-emerald-100 text-emerald-800' };
  }
  if (status === 'scheduled') {
    return { label: 'טרם נפתח', badge: 'bg-amber-100 text-amber-800' };
  }
  return { label: 'נעול (ארכיון)', badge: 'bg-gray-200 text-gray-700' };
}

export default function ScheduledForumSection({ videoId, video }) {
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
    (user?.role === 'admin' ||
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

  const loadTopics = useCallback(async () => {
    if (!videoId) return;
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/videos/${videoId}/forums`);
      const list = res.data?.data?.topics ?? [];
      setTopics(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בטעינת הפורום המתוזמן');
    } finally {
      setLoading(false);
    }
  }, [videoId]);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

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
    <section dir="rtl" className="mt-8 border-t border-gray-200 pt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900">פורומים מתוזמנים</h2>

        {canCreateTopic && (
          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800 transition"
          >
            {showCreateForm ? 'סגירה' : 'פתיחת נושא דיון חדש'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 border border-red-100">
          {error}
        </div>
      )}

      {showCreateForm && canCreateTopic && (
        <form
          onSubmit={handleCreateTopic}
          className="mb-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-3"
        >
          <input
            type="text"
            required
            minLength={3}
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="כותרת נושא הדיון..."
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
          <textarea
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="תיאור קצר (אופציונלי)..."
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-medium text-gray-700">
              מועד פתיחה
              <input
                type="datetime-local"
                required
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
            </label>
            <label className="text-xs font-medium text-gray-700">
              מועד סגירה
              <input
                type="datetime-local"
                required
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-full px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-200"
            >
              ביטול
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {creating ? 'פותח...' : 'שמור נושא'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">טוען דיונים...</p>
      ) : topics.length === 0 ? (
        <p className="text-sm text-gray-500">אין נושאי דיון מתוזמנים לסרטון זה.</p>
      ) : (
        <div className="space-y-3">
          {topics.map((topic) => {
            const statusMeta = getStatusMeta(topic.status);
            const isExpanded = expandedTopicId === topic._id;
            const isActive = topic.status === 'active';
            const posts = Array.isArray(topic.posts) ? topic.posts : [];

            return (
              <div
                key={topic._id}
                className="rounded-2xl border border-gray-200 bg-white p-4"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedTopicId((prev) => (prev === topic._id ? null : topic._id))
                  }
                  className="flex w-full flex-wrap items-center justify-between gap-2 text-right"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-gray-900">{topic.title}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badge}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500" dir="ltr">
                    {formatTimeRange(topic.opensAt, topic.closesAt)}
                  </span>
                </button>

                {isExpanded && (
                  <div className="mt-4 border-t border-gray-100 pt-3">
                    {topic.description && (
                      <p className="mb-3 text-sm text-gray-700">{topic.description}</p>
                    )}

                    <div className="space-y-2.5">
                      {posts.length === 0 ? (
                        <p className="text-xs text-gray-400">אין עדיין הודעות בדיון.</p>
                      ) : (
                        posts.map((post) => {
                          const authorName =
                            post.authorId?.displayName ||
                            post.authorId?.username ||
                            'משתמש';
                          return (
                            <div
                              key={post._id}
                              className="rounded-xl bg-gray-50 px-3.5 py-2.5"
                            >
                              <div className="text-xs font-bold text-gray-900">
                                {authorName}
                              </div>
                              <p className="mt-0.5 text-sm text-gray-800 whitespace-pre-line">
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
                            setDrafts((prev) => ({ ...prev, [topic._id]: e.target.value }))
                          }
                          placeholder="כתבי הודעה בדיון..."
                          className="flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm focus:border-gray-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={
                            sendingTopicId === topic._id || !(drafts[topic._id] || '').trim()
                          }
                          className="rounded-full bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                          {sendingTopicId === topic._id ? 'שולח...' : 'שליחה'}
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