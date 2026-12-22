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
    const joinVideoRoom = (videoId) => {
      if (!videoId) return;
      socket.join(`video:${String(videoId)}`);
    };

    const leaveVideoRoom = (videoId) => {
      if (!videoId) return;
      socket.leave(`video:${String(videoId)}`);
    };

    socket.on('join:video', joinVideoRoom);
    socket.on('leave:video', leaveVideoRoom);
    socket.on('forum:join_video', joinVideoRoom);
    socket.on('forum:leave_video', leaveVideoRoom);

    socket.on('join:user', (userId) => {
      if (!userId) return;
      socket.join(`user:${String(userId)}`);
    });

    socket.on('leave:user', (userId) => {
      if (!userId) return;
      socket.leave(`user:${String(userId)}`);
    });
  });

  return io;
}

export function getIO() {
  return io;
}