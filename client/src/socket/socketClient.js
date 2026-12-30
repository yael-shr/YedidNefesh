import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { getAccessToken } from '../services/api';

const socketBaseUrl =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api(?:\/v\d+)?\/?$/, '') ||
  'http://localhost:5000';

export const socket = io(socketBaseUrl, {
  autoConnect: false,
  withCredentials: true,
  auth: {
    accessToken: getAccessToken(),
  },
});

export function ensureSocketConnected() {
  socket.auth = {
    ...socket.auth,
    accessToken: getAccessToken(),
  };
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function useVideoForumSocket(videoId, { onTopicCreated, onPostCreated }) {
  useEffect(() => {
    if (!videoId) return;

    const normalizedVideoId = String(videoId);
    ensureSocketConnected();

    const joinRoom = () => {
      socket.emit('join:video', normalizedVideoId);
    };

    if (socket.connected) {
      joinRoom();
    }
    socket.on('connect', joinRoom);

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

    socket.on('forum:topic_created', handleTopicCreated);
    socket.on('forum:post_created', handlePostCreated);

    return () => {
      socket.off('connect', joinRoom);
      socket.off('forum:topic_created', handleTopicCreated);
      socket.off('forum:post_created', handlePostCreated);
      socket.emit('leave:video', normalizedVideoId);
    };
  }, [videoId, onTopicCreated, onPostCreated]);
}