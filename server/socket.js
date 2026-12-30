import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io = null;

export function initSocket(httpServer, allowedOrigins = []) {
  io = new Server(httpServer, {
    cors: {
      origin:
        allowedOrigins.length > 0
          ? (origin, callback) =>
              callback(null, !origin || allowedOrigins.includes(origin))
          : false,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.accessToken;
    if (!token) return next();

    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.data.userId = String(decoded.userId);
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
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
      if (!userId || String(userId) !== socket.data.userId) return;
      socket.join(`user:${socket.data.userId}`);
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