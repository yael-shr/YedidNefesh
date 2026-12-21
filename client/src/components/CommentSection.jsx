import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getReactionState } from '../services/reactionService';
import { ensureSocketConnected, socket } from '../socket/socketClient';
import LikeDislikeButton from './LikeDislikeButton';

function renderTextWithMentions(text = '') {
  const parts = text.split(/((?:^|\s)@[a-zA-Z0-9_.-]{2,30})/g);
  return parts.map((part, index) => {
    if (/^\s?@[a-zA-Z0-9_.-]{2,30}$/.test(part)) {
      return (
        <span
          key={index}
className="font-semibold text-sky-600 underline decoration-sky-400 underline-offset-2 dark:text-sky-400 dark:decoration-sky-400/70"          dir="ltr"
        >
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

function upsertCommentInTree(prevComments, incomingComment) {
  if (!incomingComment?._id) return prevComments;

  const incomingId = String(incomingComment._id);
  const parentId = incomingComment.parentCommentId
    ? String(incomingComment.parentCommentId)
    : null;

  if (parentId) {
    return prevComments.map((root) => {
      if (String(root._id) !== parentId) return root;
      const existingReplies = Array.isArray(root.replies) ? root.replies : [];
      const idx = existingReplies.findIndex((r) => String(r._id) === incomingId);
      if (idx !== -1) {
        const updatedReplies = [...existingReplies];
        updatedReplies[idx] = { ...updatedReplies[idx], ...incomingComment };
        return { ...root, replies: updatedReplies };
      }
      return {
        ...root,
        replies: [...existingReplies, { ...incomingComment }],
      };
    });
  }

  const rootIdx = prevComments.findIndex((c) => String(c._id) === incomingId);
  if (rootIdx !== -1) {
    const updated = [...prevComments];
    updated[rootIdx] = {
      ...updated[rootIdx],
      ...incomingComment,
      replies: Array.isArray(incomingComment.replies)
        ? incomingComment.replies
        : updated[rootIdx].replies || [],
    };
    return updated;
  }

  return [
    {
      ...incomingComment,
      replies: Array.isArray(incomingComment.replies) ? incomingComment.replies : [],
    },
    ...prevComments,
  ];
}

function removeCommentFromTree(prevComments, targetId) {
  const idStr = String(targetId);
  return prevComments
    .filter((root) => String(root._id) !== idStr)
    .map((root) => ({
      ...root,
      replies: Array.isArray(root.replies)
        ? root.replies.filter((r) => String(r._id) !== idStr)
        : [],
    }));
}

function CommentReactionActions({
  commentItem,
  videoId,
  currentUserId,
  isAuthenticated,
  isOwner,
  isEditing,
  deletingCommentId,
  onOpenReply,
  onStartEdit,
  onDeleteComment,
}) {
  const { user } = useAuth();
  const [reactionState, setReactionState] = useState(null);

  const isAdmin =
    (Array.isArray(user?.roles) && user.roles.includes('admin')) ||
    user?.role === 'admin';
  const canViewDislikes = Boolean(isOwner || isAdmin);

  useEffect(() => {
    if (!isAuthenticated || !currentUserId || !commentItem?._id) {
      setReactionState(null);
      return undefined;
    }

    let isActive = true;

    const loadReaction = async () => {
      try {
        const state = await getReactionState({
          targetType: 'comment',
          targetId: commentItem._id,
          videoId,
        });
        if (isActive && state) {
          setReactionState(state);
        }
      } catch {
        if (isActive) {
          setReactionState(null);
        }
      }
    };

    loadReaction();
    return () => {
      isActive = false;
    };
  }, [isAuthenticated, currentUserId, commentItem?._id, videoId]);

  const initialLikesCount =
    typeof reactionState?.likesCount === 'number'
      ? reactionState.likesCount
      : typeof commentItem.likesCount === 'number'
        ? commentItem.likesCount
        : 0;

  const initialDislikesCount =
    typeof reactionState?.dislikesCount === 'number'
      ? reactionState.dislikesCount
      : typeof commentItem.dislikesCount === 'number'
        ? commentItem.dislikesCount
        : 0;

  const initialLiked = reactionState
    ? Boolean(reactionState.liked)
    : Boolean(commentItem.userReaction === 'like' || commentItem.isLiked);

  const initialDisliked = reactionState
    ? Boolean(reactionState.disliked)
    : Boolean(commentItem.userReaction === 'dislike' || commentItem.isDisliked);

  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-4">
      <LikeDislikeButton
        targetType="comment"
        targetId={commentItem._id}
        videoId={videoId}
        initialLiked={initialLiked}
        initialDisliked={initialDisliked}
        initialCount={initialLikesCount}
        initialDislikesCount={initialDislikesCount}
        canViewDislikes={canViewDislikes}
        onToggle={(nextState) => setReactionState(nextState)}
      />

      {isAuthenticated && (
        <button
          type="button"
          onClick={() => onOpenReply(commentItem)}
          className="text-xs font-semibold text-slate-200 transition hover:text-white hover:underline"
        >
          הגב
        </button>
      )}

      {isOwner && !isEditing && (
        <>
          <button
            type="button"
            onClick={() => onStartEdit(commentItem)}
            className="text-xs font-semibold text-slate-300 transition hover:text-white hover:underline"
          >
            עריכה
          </button>
          <button
            type="button"
            disabled={deletingCommentId === commentItem._id}
            onClick={() => onDeleteComment(commentItem)}
            className="text-xs font-semibold text-red-400 transition hover:text-red-300 hover:underline disabled:opacity-50"
          >
            {deletingCommentId === commentItem._id ? 'מוחק...' : 'מחיקה'}
          </button>
        </>
      )}
    </div>
  );
}

export default function CommentSection({ videoId }) {
  const { user, isAuthenticated } = useAuth();
  const currentUserId = user?._id || user?.id || null;

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newText, setNewText] = useState('');
  const [submittingRoot, setSubmittingRoot] = useState(false);

  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deletingCommentId, setDeletingCommentId] = useState(null);

  const isCommentOwner = (commentItem) => {
    if (!isAuthenticated || !currentUserId) return false;
    const authorId = commentItem?.authorId?._id || commentItem?.authorId;
    return authorId && String(authorId) === String(currentUserId);
  };

  const fetchComments = useCallback(async () => {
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
  }, [videoId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    if (!videoId) return;

    const normalizedVideoId = String(videoId);
    ensureSocketConnected();

    const joinVideoRoom = () => {
      socket.emit('join:video', normalizedVideoId);
    };

    if (socket.connected) {
      joinVideoRoom();
    }
    socket.on('connect', joinVideoRoom);

    const handleCommentCreated = (payload) => {
      if (String(payload?.videoId) === normalizedVideoId && payload?.comment) {
        setComments((prev) => upsertCommentInTree(prev, payload.comment));
      }
    };

    const handleCommentUpdated = (payload) => {
      if (String(payload?.videoId) === normalizedVideoId && payload?.comment) {
        setComments((prev) => upsertCommentInTree(prev, payload.comment));
      }
    };

    const handleCommentDeleted = (payload) => {
      const deletedId = payload?.commentId || payload?.deletedId;
      if (String(payload?.videoId) === normalizedVideoId && deletedId) {
        setComments((prev) => removeCommentFromTree(prev, deletedId));
      }
    };

    socket.on('comment:created', handleCommentCreated);
    socket.on('comment:updated', handleCommentUpdated);
    socket.on('comment:deleted', handleCommentDeleted);

    return () => {
      socket.off('connect', joinVideoRoom);
      socket.off('comment:created', handleCommentCreated);
      socket.off('comment:updated', handleCommentUpdated);
      socket.off('comment:deleted', handleCommentDeleted);
      socket.emit('leave:video', normalizedVideoId);
    };
  }, [videoId]);

  const handleCreateRootComment = async (e) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;

    try {
      setSubmittingRoot(true);
      setError('');
      const res = await api.post(`/videos/${videoId}/comments`, {
        text: trimmed,
        parentCommentId: null,
      });
      const createdComment = res.data?.data?.comment || res.data?.comment;
      if (createdComment) {
        setComments((prev) => upsertCommentInTree(prev, createdComment));
      }
      setNewText('');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בפרסום התגובה');
    } finally {
      setSubmittingRoot(false);
    }
  };

  const handleOpenReply = (targetComment) => {
    const username = targetComment?.authorId?.username;
    setEditingCommentId(null);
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
      const res = await api.post(`/videos/${videoId}/comments`, {
        text: trimmed,
        parentCommentId: targetCommentId,
      });
      const createdReply = res.data?.data?.comment || res.data?.comment;
      if (createdReply) {
        setComments((prev) => upsertCommentInTree(prev, createdReply));
      }
      handleCancelReply();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בשליחת תגובת ההמשך');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleStartEdit = (commentItem) => {
    if (!isCommentOwner(commentItem)) return;
    setReplyingToId(null);
    setEditingCommentId(commentItem._id);
    setEditText(commentItem.text || '');
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditText('');
  };

  const handleSaveEdit = async (e, commentId) => {
    e.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed) return;

    try {
      setSavingEdit(true);
      setError('');
      const res = await api.patch(`/videos/${videoId}/comments/${commentId}`, {
        text: trimmed,
      });
      const updatedComment = res.data?.data?.comment || res.data?.comment;
      if (updatedComment) {
        setComments((prev) => upsertCommentInTree(prev, updatedComment));
      }
      handleCancelEdit();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה בעדכון התגובה');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteComment = async (commentItem) => {
    if (!isCommentOwner(commentItem)) return;

    try {
      setDeletingCommentId(commentItem._id);
      setError('');
      await api.delete(`/videos/${videoId}/comments/${commentItem._id}`);
      setComments((prev) => removeCommentFromTree(prev, commentItem._id));
      if (editingCommentId === commentItem._id) {
        handleCancelEdit();
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || 'שגיאה במחיקת התגובה');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const totalCount = comments.reduce(
    (sum, c) => sum + 1 + (Array.isArray(c.replies) ? c.replies.length : 0),
    0
  );

  return (
    <section
      dir="rtl"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          תגובות ({totalCount})
        </h2>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {isAuthenticated ? (
        <form onSubmit={handleCreateRootComment} className="space-y-2.5">
          <textarea
            rows={3}
            maxLength={1000}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="הוסיפי תגובה... (ניתן לתייג משתמשים באמצעות @username)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400 dark:focus:border-slate-300 dark:focus:ring-slate-300/20"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-300">
              {newText.length}/1000
            </span>
            <button
              type="submit"
              disabled={submittingRoot || !newText.trim()}
              className="inline-flex items-center gap-2 rounded-full border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {submittingRoot ? 'מפרסם...' : 'פרסם תגובה'}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          יש להתחבר למערכת כדי להגיב או לתייג חברים.
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-600" />
              <div className="mt-2 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-600" />
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          אין עדיין תגובות. היי הראשונה להגיב!
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => {
            const author = comment.authorId || {};
            const isOwner = isCommentOwner(comment);
            const isEditingThis = editingCommentId === comment._id;
            const replies = Array.isArray(comment.replies) ? comment.replies : [];

            return (
              <div
                key={comment._id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900"
              >
                {/* תגובה ראשית (רמה 1) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {author.displayName || author.username || 'משתמש'}
                      </span>
                      {author.username && (
                        <span className="text-xs text-slate-500 dark:text-slate-300" dir="ltr">
                          @{author.username}
                        </span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-300">
                        {formatDate(comment.createdAt)}
                      </span>
                      {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-300">
                          (נערך)
                        </span>
                      )}
                    </div>

                    {isEditingThis ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(e, comment._id)}
                        className="mt-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                      >
                        <textarea
                          rows={2}
                          maxLength={1000}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:focus:border-slate-300 dark:focus:ring-slate-300/20"
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="rounded-full bg-slate-200 px-3.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-100 dark:hover:bg-slate-500"
                          >
                            ביטול
                          </button>
                          <button
                            type="submit"
                            disabled={savingEdit || !editText.trim()}
                            className="rounded-full border border-slate-900 bg-slate-900 px-4 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                          >
                            {savingEdit ? 'שומר...' : 'שמור שינויים'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-100">
                        {renderTextWithMentions(comment.text)}
                      </p>
                    )}
                  </div>
                </div>

                <CommentReactionActions
                  commentItem={comment}
                  videoId={videoId}
                  currentUserId={currentUserId}
                  isAuthenticated={isAuthenticated}
                  isOwner={isOwner}
                  isEditing={isEditingThis}
                  deletingCommentId={deletingCommentId}
                  onOpenReply={handleOpenReply}
                  onStartEdit={handleStartEdit}
                  onDeleteComment={handleDeleteComment}
                />

                {replyingToId === comment._id && (
                  <form
                    onSubmit={(e) => handleCreateReply(e, comment._id)}
                    className="mt-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="כתבי תגובת המשך..."
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400 dark:focus:border-slate-300 dark:focus:ring-slate-300/20"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleCancelReply}
                        className="rounded-full bg-slate-200 px-3.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-100 dark:hover:bg-slate-500"
                      >
                        ביטול
                      </button>
                      <button
                        type="submit"
                        disabled={submittingReply || !replyText.trim()}
                        className="rounded-full border border-slate-900 bg-slate-900 px-4 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                      >
                        {submittingReply ? 'שולח...' : 'שלח תגובה'}
                      </button>
                    </div>
                  </form>
                )}

                {/* תגובות המשך (רמה 2) */}
                {replies.length > 0 && (
                  <div className="mt-4 space-y-3 border-r-2 border-slate-300 pr-4 dark:border-slate-500">
                    {replies.map((reply) => {
                      const replyAuthor = reply.authorId || {};
                      const isReplyOwner = isCommentOwner(reply);
                      const isEditingReply = editingCommentId === reply._id;

                      return (
                        <div
                          key={reply._id}
                          className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {replyAuthor.displayName || replyAuthor.username || 'משתמש'}
                            </span>
                            {replyAuthor.username && (
                              <span className="text-xs text-slate-500 dark:text-slate-300" dir="ltr">
                                @{replyAuthor.username}
                              </span>
                            )}
                            <span className="text-xs text-slate-500 dark:text-slate-300">
                              {formatDate(reply.createdAt)}
                            </span>
                            {reply.updatedAt && reply.updatedAt !== reply.createdAt && (
                              <span className="text-[11px] text-slate-500 dark:text-slate-300">
                                (נערך)
                              </span>
                            )}
                          </div>

                          {isEditingReply ? (
                            <form
                              onSubmit={(e) => handleSaveEdit(e, reply._id)}
                              className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <textarea
                                rows={2}
                                maxLength={1000}
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:border-slate-300 dark:focus:ring-slate-300/20"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-100 dark:hover:bg-slate-500"
                                >
                                  ביטול
                                </button>
                                <button
                                  type="submit"
                                  disabled={savingEdit || !editText.trim()}
                                  className="rounded-full border border-slate-900 bg-slate-900 px-4 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                                >
                                  {savingEdit ? 'שומר...' : 'שמור שינויים'}
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-100">
                              {renderTextWithMentions(reply.text)}
                            </p>
                          )}

                          <CommentReactionActions
                            commentItem={reply}
                            videoId={videoId}
                            currentUserId={currentUserId}
                            isAuthenticated={isAuthenticated}
                            isOwner={isReplyOwner}
                            isEditing={isEditingReply}
                            deletingCommentId={deletingCommentId}
                            onOpenReply={handleOpenReply}
                            onStartEdit={handleStartEdit}
                            onDeleteComment={handleDeleteComment}
                          />

                          {/* טופס מענה לתגובת המשך */}
                          {replyingToId === reply._id && (
                            <form
                              onSubmit={(e) => handleCreateReply(e, reply._id)}
                              className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <textarea
                                rows={2}
                                maxLength={1000}
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="כתבי תגובת המשך..."
                                className="w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder-slate-400 dark:focus:border-slate-300 dark:focus:ring-slate-300/20"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={handleCancelReply}
                                  className="rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-300 dark:bg-slate-600 dark:text-slate-100 dark:hover:bg-slate-500"
                                >
                                  ביטול
                                </button>
                                <button
                                  type="submit"
                                  disabled={submittingReply || !replyText.trim()}
                                  className="rounded-full border border-slate-900 bg-slate-900 px-4 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:border-slate-300 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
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