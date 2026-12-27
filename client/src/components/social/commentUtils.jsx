export function renderTextWithMentions(text = '') {
  const parts = text.split(/((?:^|\s)@[a-zA-Z0-9_.-]{2,30})/g);

  return parts.map((part, index) => {
    if (/^\s?@[a-zA-Z0-9_.-]{2,30}$/.test(part)) {
      return (
        <span
          key={index}
          className="font-semibold text-[#D81B45] underline decoration-[#D81B45]/50 underline-offset-2 dark:text-rose-400 dark:decoration-rose-400/60"
          dir="ltr"
        >
          {part}
        </span>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function formatCommentDate(dateString) {
  if (!dateString) return '';

  try {
    return new Date(dateString).toLocaleString('he-IL', {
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

export function upsertCommentInTree(prevComments, incomingComment) {
  if (!incomingComment?._id) return prevComments;

  const incomingId = String(incomingComment._id);
  const parentId = incomingComment.parentCommentId
    ? String(incomingComment.parentCommentId)
    : null;

  if (parentId) {
    return prevComments.map((root) => {
      if (String(root._id) !== parentId) return root;

      const existingReplies = Array.isArray(root.replies) ? root.replies : [];
      const replyIndex = existingReplies.findIndex(
        (reply) => String(reply._id) === incomingId
      );

      if (replyIndex !== -1) {
        const updatedReplies = [...existingReplies];
        updatedReplies[replyIndex] = {
          ...updatedReplies[replyIndex],
          ...incomingComment,
        };
        return { ...root, replies: updatedReplies };
      }

      return {
        ...root,
        replies: [...existingReplies, { ...incomingComment }],
      };
    });
  }

  const rootIndex = prevComments.findIndex(
    (comment) => String(comment._id) === incomingId
  );

  if (rootIndex !== -1) {
    const updated = [...prevComments];
    updated[rootIndex] = {
      ...updated[rootIndex],
      ...incomingComment,
      replies: Array.isArray(incomingComment.replies)
        ? incomingComment.replies
        : updated[rootIndex].replies || [],
    };
    return updated;
  }

  return [
    {
      ...incomingComment,
      replies: Array.isArray(incomingComment.replies)
        ? incomingComment.replies
        : [],
    },
    ...prevComments,
  ];
}

export function removeCommentFromTree(prevComments, targetId) {
  const id = String(targetId);

  return prevComments
    .filter((root) => String(root._id) !== id)
    .map((root) => ({
      ...root,
      replies: Array.isArray(root.replies)
        ? root.replies.filter((reply) => String(reply._id) !== id)
        : [],
    }));
}
