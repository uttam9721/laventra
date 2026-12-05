const { logger } = require('../config/logger');
const { verifyAccessToken } = require('../services/token.service');

function registerChatSocket(io) {
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Unauthorized socket connection'));
      }
      const payload = verifyAccessToken(token);
      socket.userId = String(payload.sub);
      return next();
    } catch {
      return next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const room = `user:${socket.userId}`;
    socket.join(room);
    logger.info('Socket client connected', { userId: socket.userId });

    socket.on('chat:typing', ({ profileId, isTyping }) => {
      socket.to(room).emit('chat:typing', { profileId, isTyping });
    });

    socket.on('disconnect', () => {
      logger.info('Socket client disconnected', { userId: socket.userId });
    });
  });
}

module.exports = { registerChatSocket };
