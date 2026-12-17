import { useEffect } from 'react';
import { io } from 'socket.io-client';

const socketBaseUrl =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, '') ||
  'http://localhost:5000';

export const forumSocket = io(socketBaseUrl, {
  autoConnect: false,
  withCredentials: true,
});

export function useVideoForumSocket(videoId, { onTopicCreated, onPostCreated }) {
  useEffect(() => {
    if (!videoId) return;

    const normalizedVideoId = String(videoId);

    if (!forumSocket.connected) {
      forumSocket.connect();
    }

    const joinRoom = () => {
      forumSocket.emit('forum:join_video', normalizedVideoId);
    };

    if (forumSocket.connected) {
      joinRoom();
    }
    forumSocket.on('connect', joinRoom);

    const handleTopicCreated = (payload) => {
      if (String(payload?.videoId) === normalizedVideoId && payload?.topic) {
        onTopicCreated?.(payload.topic);
      }
    };

    const handlePostCreated = (payload) => {
      if (
        String(payload?.videoId) === normalizedVideoId &&
        payload?.topicId &&
        payload?.post
      ) {
        onPostCreated?.(String(payload.topicId), payload.post);
      }
    };

    forumSocket.on('forum:topic_created', handleTopicCreated);
    forumSocket.on('forum:post_created', handlePostCreated);

    return () => {
      forumSocket.off('connect', joinRoom);
      forumSocket.off('forum:topic_created', handleTopicCreated);
      forumSocket.off('forum:post_created', handlePostCreated);
      forumSocket.emit('forum:leave_video', normalizedVideoId);
    };
  }, [videoId, onTopicCreated, onPostCreated]);
}