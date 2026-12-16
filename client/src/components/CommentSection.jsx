import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

/**
 * פירוק טקסט התגובה והדגשת תיוגים מסוג @username
 */
function renderTextWithMentions(text = '') {
  const parts = text.split(/((?:^|\s)@[a-zA-Z0-9_.-]{2,30})/g);
  return parts.map((part, index) => {
    if (/^\s?@[a-zA-Z0-9_.-]{2,30}$/.test(part)) {
      return (
        <span key={index} className="font-semibold text-sky-700" dir="ltr">
          {part}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function CommentSection({ videoId }) {
  const { isAuthenticated } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // תגובה ראשית (רמה 1)
  const [newText, setNewText] = useState('');
  const [submittingRoot, setSubmittingRoot] = useState(false);

  // תגובת המשך (רמה 2)
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const fetchComments = async () => {
    if (!videoId) return;
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/videos/${videoId}/comments`);
      const list = res.data?.data?.comments ?? res.data?.comments ?? [];
      setComments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בטעינת התגובות');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  const handleCreateRootComment = async (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;

    try {
      setSubmittingRoot(true);
      setError('');
      await api.post(`/videos/${videoId}/comments`, {
        text: trimmed,
        parentCommentId: null,
      });
      setNewText('');
      await fetchComments();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בפרסום התגובה');
    } finally {
      setSubmittingRoot(false);
    }
  };

  const handleOpenReply = (targetComment) => {
    const username = targetComment?.authorId?.username;
    setReplyingToId(targetComment._id);
    setReplyText(username ? `@${username} ` : '');
  };

  const handleCancelReply = () => {
    setReplyingToId(null);
    setReplyText('');
  };

  const handleCreateReply = async (e, targetCommentId) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;

    try {
      setSubmittingReply(true);
      setError('');
      await api.post(`/videos/${videoId}/comments`, {
        text: trimmed,
        parentCommentId: targetCommentId,
      });
      handleCancelReply();
      await fetchComments();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בשליחת תגובת ההמשך');
    } finally {
      setSubmittingReply(false);
    }
  };

  const totalCount = comments.reduce(
    (sum, c) => sum + 1 + (Array.isArray(c.replies) ? c.replies.length : 0),
    0
  );

  return (
    <section dir="rtl" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-lg font-bold text-slate-900">
          תגובות ({totalCount})
        </h2>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* טופס הוספת תגובה ראשית */}
      {isAuthenticated ? (
        <form onSubmit={handleCreateRootComment} className="mb-6">
          <textarea
            rows={3}
            maxLength={1000}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="הוסיפי תגובה... (ניתן לתייג משתמשים באמצעות @username)"
            className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-slate-400">{newText.length}/1000</span>
            <button
              type="submit"
              disabled={submittingRoot || !newText.trim()}
              className="rounded-xl bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 transition"
            >
              {submittingRoot ? 'מפרסם...' : 'פרסם תגובה'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
          יש להתחבר למערכת כדי להגיב או לתייג חברים.
        </div>
      )}

      {/* רשימת התגובות */}
      {loading ? (
        <p className="text-sm text-slate-500">טוען תגובות...</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-500">אין עדיין תגובות. היי הראשונה להגיב!</p>
      ) : (
        <div className="space-y-5">
          {comments.map((comment) => {
            const author = comment.authorId || {};
            return (
              <div key={comment._id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                {/* תגובה ראשית (רמה 1) */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {author.displayName || author.username || 'משתמש'}
                      </span>
                      {author.username && (
                        <span className="text-xs text-slate-400" dir="ltr">
                          @{author.username}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        • {formatDate(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-800 whitespace-pre-line">
                      {renderTextWithMentions(comment.text)}
                    </p>
                  </div>
                </div>

                {isAuthenticated && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenReply(comment)}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      השב
                    </button>
                  </div>
                )}

                {/* טופס מענה לתגובה הראשית */}
                {replyingToId === comment._id && (
                  <form
                    onSubmit={(e) => handleCreateReply(e, comment._id)}
                    className="mt-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="כתבי תגובת המשך..."
                      className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-sky-600 focus:outline-none"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleCancelReply}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        ביטול
                      </button>
                      <button
                        type="submit"
                        disabled={submittingReply || !replyText.trim()}
                        className="rounded-lg bg-sky-700 px-4 py-1 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                      >
                        {submittingReply ? 'שולח...' : 'שלח תגובה'}
                      </button>
                    </div>
                  </form>
                )}

                {/* תגובות המשך (רמה 2) */}
                {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                  <div className="mt-4 space-y-3 border-r-2 border-sky-200 pr-4">
                    {comment.replies.map((reply) => {
                      const replyAuthor = reply.authorId || {};
                      return (
                        <div
                          key={reply._id}
                          className="rounded-xl border border-slate-200/80 bg-white p-3"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {replyAuthor.displayName || replyAuthor.username || 'משתמש'}
                            </span>
                            {replyAuthor.username && (
                              <span className="text-xs text-slate-400" dir="ltr">
                                @{replyAuthor.username}
                              </span>
                            )}
                            <span className="text-xs text-slate-400">
                              • {formatDate(reply.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">
                            {renderTextWithMentions(reply.text)}
                          </p>

                          {isAuthenticated && (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenReply(reply)}
                                className="text-xs font-semibold text-sky-700 hover:underline"
                              >
                                השב
                              </button>
                            </div>
                          )}

                          {/* טופס מענה לתגובת המשך (יישמר תחת אותו שורש ברמה 2) */}
                          {replyingToId === reply._id && (
                            <form
                              onSubmit={(e) => handleCreateReply(e, reply._id)}
                              className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                            >
                              <textarea
                                rows={2}
                                maxLength={1000}
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="כתבי תגובת המשך..."
                                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:border-sky-600 focus:outline-none"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={handleCancelReply}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                                >
                                  ביטול
                                </button>
                                <button
                                  type="submit"
                                  disabled={submittingReply || !replyText.trim()}
                                  className="rounded-lg bg-sky-700 px-4 py-1 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                                >
                                  {submittingReply ? 'שולח...' : 'שלח תגובה'}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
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