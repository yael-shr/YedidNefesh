import { Server } from 'socket.io';

let io = null;

export function initSocket(httpServer, allowedOrigins = []) {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.on('forum:join_video', (videoId) => {
      if (!videoId) return;
      socket.join(`video:${String(videoId)}`);
    });

    socket.on('forum:leave_video', (videoId) => {
      if (!videoId) return;
      socket.leave(`video:${String(videoId)}`);
    });
  });

  return io;
}

export function getIO() {
  return io;
}