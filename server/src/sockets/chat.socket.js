const { logger } = require('../config/logger');
const Profile = require('../models/Profile.model');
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

    socket.on('chat:typing', async ({ profileId, isTyping } = {}) => {
      try {
        if (!profileId) return;
        const [targetProfile, senderProfile] = await Promise.all([
          Profile.findById(profileId).select('userId isDemoSeed'),
          Profile.findOne({ userId: socket.userId }).select('_id'),
        ]);
        if (
          targetProfile &&
          !targetProfile.isDemoSeed &&
          targetProfile.userId &&
          senderProfile &&
          String(targetProfile.userId) !== String(socket.userId)
        ) {
          io.to(`user:${String(targetProfile.userId)}`).emit('chat:typing', {
            profileId: String(senderProfile._id),
            isTyping: Boolean(isTyping),
          });
        }
      } catch {
        // Ignore transient typing lookup errors
      }
    });

    socket.on('disconnect', () => {
      logger.info('Socket client disconnected', { userId: socket.userId });
    });
  });
}

module.exports = { registerChatSocket };
