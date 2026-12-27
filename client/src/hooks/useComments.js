import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { ensureSocketConnected, socket } from '../socket/socketClient';
import {
  removeCommentFromTree,
  upsertCommentInTree,
} from '../components/social/commentUtils.jsx';

export function useComments(videoId, currentUserId, isAuthenticated) {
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

  const isCommentOwner = useCallback(
    (comment) => {
      if (!isAuthenticated || !currentUserId) return false;
      const authorId = comment?.authorId?._id || comment?.authorId;
      return Boolean(authorId && String(authorId) === String(currentUserId));
    },
    [currentUserId, isAuthenticated]
  );

  useEffect(() => {
    let active = true;
    api
      .get(`/videos/${videoId}/comments`)
      .then((response) => {
        if (!active) return;
        const list =
          response.data?.data?.comments ?? response.data?.comments ?? [];
        setComments(Array.isArray(list) ? list : []);
        setLoading(false);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.error?.message ||
            'שגיאה בטעינת התגובות'
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [videoId]);

  useEffect(() => {
    if (!videoId) return undefined;

    const normalizedVideoId = String(videoId);
    ensureSocketConnected();

    const joinVideoRoom = () => socket.emit('join:video', normalizedVideoId);
    if (socket.connected) joinVideoRoom();
    socket.on('connect', joinVideoRoom);

    const handleCommentCreated = (payload) => {
      if (String(payload?.videoId) === normalizedVideoId && payload?.comment) {
        setComments((current) =>
          upsertCommentInTree(current, payload.comment)
        );
      }
    };

    const handleCommentUpdated = (payload) => {
      if (String(payload?.videoId) === normalizedVideoId && payload?.comment) {
        setComments((current) =>
          upsertCommentInTree(current, payload.comment)
        );
      }
    };

    const handleCommentDeleted = (payload) => {
      const deletedId = payload?.commentId || payload?.deletedId;
      if (String(payload?.videoId) === normalizedVideoId && deletedId) {
        setComments((current) =>
          removeCommentFromTree(current, deletedId)
        );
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

  const createRootComment = useCallback(
    async (event) => {
      event.preventDefault();
      const text = newText.trim();
      if (!text) return;

      try {
        setSubmittingRoot(true);
        setError('');
        const response = await api.post(`/videos/${videoId}/comments`, {
          text,
          parentCommentId: null,
        });
        const createdComment =
          response.data?.data?.comment || response.data?.comment;
        if (createdComment) {
          setComments((current) =>
            upsertCommentInTree(current, createdComment)
          );
        }
        setNewText('');
      } catch (err) {
        setError(
          err.response?.data?.error?.message || 'שגיאה בפרסום התגובה'
        );
      } finally {
        setSubmittingRoot(false);
      }
    },
    [newText, videoId]
  );

  const openReply = useCallback((comment) => {
    const username = comment?.authorId?.username;
    setEditingCommentId(null);
    setReplyingToId(comment._id);
    setReplyText(username ? `@${username} ` : '');
  }, []);

  const cancelReply = useCallback(() => {
    setReplyingToId(null);
    setReplyText('');
  }, []);

  const createReply = useCallback(
    async (event, parentCommentId) => {
      event.preventDefault();
      const text = replyText.trim();
      if (!text) return;

      try {
        setSubmittingReply(true);
        setError('');
        const response = await api.post(`/videos/${videoId}/comments`, {
          text,
          parentCommentId,
        });
        const createdReply =
          response.data?.data?.comment || response.data?.comment;
        if (createdReply) {
          setComments((current) =>
            upsertCommentInTree(current, createdReply)
          );
        }
        cancelReply();
      } catch (err) {
        setError(
          err.response?.data?.error?.message || 'שגיאה בשליחת תגובת ההמשך'
        );
      } finally {
        setSubmittingReply(false);
      }
    },
    [cancelReply, replyText, videoId]
  );

  const startEdit = useCallback(
    (comment) => {
      if (!isCommentOwner(comment)) return;
      setReplyingToId(null);
      setEditingCommentId(comment._id);
      setEditText(comment.text || '');
    },
    [isCommentOwner]
  );

  const cancelEdit = useCallback(() => {
    setEditingCommentId(null);
    setEditText('');
  }, []);

  const saveEdit = useCallback(
    async (event, commentId) => {
      event.preventDefault();
      const text = editText.trim();
      if (!text) return;

      try {
        setSavingEdit(true);
        setError('');
        const response = await api.patch(
          `/videos/${videoId}/comments/${commentId}`,
          { text }
        );
        const updatedComment =
          response.data?.data?.comment || response.data?.comment;
        if (updatedComment) {
          setComments((current) =>
            upsertCommentInTree(current, updatedComment)
          );
        }
        cancelEdit();
      } catch (err) {
        setError(
          err.response?.data?.error?.message || 'שגיאה בעדכון התגובה'
        );
      } finally {
        setSavingEdit(false);
      }
    },
    [cancelEdit, editText, videoId]
  );

  const deleteComment = useCallback(
    async (comment) => {
      if (!isCommentOwner(comment)) return;

      try {
        setDeletingCommentId(comment._id);
        setError('');
        await api.delete(`/videos/${videoId}/comments/${comment._id}`);
        setComments((current) =>
          removeCommentFromTree(current, comment._id)
        );
        if (editingCommentId === comment._id) cancelEdit();
      } catch (err) {
        setError(
          err.response?.data?.error?.message || 'שגיאה במחיקת התגובה'
        );
      } finally {
        setDeletingCommentId(null);
      }
    },
    [cancelEdit, editingCommentId, isCommentOwner, videoId]
  );

  const totalCount = comments.reduce(
    (sum, comment) =>
      sum +
      1 +
      (Array.isArray(comment.replies) ? comment.replies.length : 0),
    0
  );

  return {
    comments,
    loading,
    error,
    newText,
    setNewText,
    submittingRoot,
    createRootComment,
    replyingToId,
    replyText,
    setReplyText,
    submittingReply,
    openReply,
    cancelReply,
    createReply,
    editingCommentId,
    editText,
    setEditText,
    savingEdit,
    startEdit,
    cancelEdit,
    saveEdit,
    deletingCommentId,
    deleteComment,
    isCommentOwner,
    totalCount,
  };
}
