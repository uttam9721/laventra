const { logger } = require('../config/logger');
const { ChatThread } = require('../models/Chat.model');
const Profile = require('../models/Profile.model');
const Interest = require('../models/Interest.model');
const SkipBlock = require('../models/SkipBlock.model');
const User = require('../models/User.model');
const { verifyAccessToken } = require('../services/token.service');

const offlineTimers = new Map();

function registerChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Unauthorized socket connection'));
      }
      const payload = verifyAccessToken(token);
      if (payload.type !== 'access' || typeof payload.sub !== 'string') {
        return next(new Error('Invalid socket token'));
      }
      const user = await User.findById(payload.sub).select('subscriptionTier');
      if (!user) return next(new Error('Unauthorized socket connection'));
      socket.userId = String(payload.sub);
      socket.subscriptionTier = user.subscriptionTier || 'free';
      return next();
    } catch {
      return next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    const room = `user:${socket.userId}`;
    let lastTypingEventAt = 0;
    socket.activeChatProfileId = null;
    socket.join(room);
    logger.info('Socket client connected', { userId: socket.userId });

    // Cancel any pending offline transition on quick reconnect/refresh
    if (offlineTimers.has(socket.userId)) {
      clearTimeout(offlineTimers.get(socket.userId));
      offlineTimers.delete(socket.userId);
    }

    // Mark user online in DB and broadcast real-time presence update
    void Profile.findOneAndUpdate(
      { userId: socket.userId },
      { $set: { online: true, lastActive: 'Online now', lastActiveAt: new Date() } },
      { new: true },
    )
      .select('_id online lastActive lastActiveAt')
      .lean()
      .then((profile) => {
        if (!profile) return;
        io.emit('presence:update', {
          profileId: String(profile._id),
          userId: socket.userId,
          online: true,
          lastActive: 'Online now',
          lastActiveAt: profile.lastActiveAt,
        });
      })
      .catch(() => {});

    socket.on('chat:active', ({ profileId } = {}) => {
      socket.activeChatProfileId = profileId ? String(profileId) : null;
    });

    socket.on('chat:typing', async ({ profileId, isTyping } = {}) => {
      try {
        const now = Date.now();
        if (isTyping && now - lastTypingEventAt < 300) return;
        lastTypingEventAt = now;
        if (!profileId) return;
        const [targetProfile, senderProfile] = await Promise.all([
          Profile.findById(profileId).select('userId isDemoSeed').lean(),
          Profile.findOne({ userId: socket.userId }).select('_id').lean(),
        ]);
        if (
          targetProfile &&
          !targetProfile.isDemoSeed &&
          targetProfile.userId &&
          senderProfile &&
          String(targetProfile.userId) !== String(socket.userId)
        ) {
          const [accepted, threadExists, blockedBySender, blockedByRecipient] = await Promise.all([
            Interest.exists({
              $or: [
                { userId: socket.userId, profileId: targetProfile._id, status: 'accepted' },
                { userId: targetProfile.userId, profileId: senderProfile._id, status: 'accepted' },
              ],
            }),
            ChatThread.exists({
              $or: [
                { userId: socket.userId, profileId: targetProfile._id },
                { userId: targetProfile.userId, profileId: senderProfile._id },
              ],
            }),
            SkipBlock.exists({
              userId: socket.userId,
              profileId: targetProfile._id,
              action: 'block',
            }),
            SkipBlock.exists({
              userId: targetProfile.userId,
              profileId: senderProfile._id,
              action: 'block',
            }),
          ]);
          if ((!accepted && !threadExists) || blockedBySender || blockedByRecipient) return;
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
      const activeSockets = io.sockets?.adapter?.rooms?.get(room)?.size || 0;
      if (activeSockets > 0) return;

      const timer = setTimeout(() => {
        offlineTimers.delete(socket.userId);
        const remaining = io.sockets?.adapter?.rooms?.get(room)?.size || 0;
        if (remaining > 0) return;
        const now = new Date();
        void Profile.findOneAndUpdate(
          { userId: socket.userId },
          { $set: { online: false, lastActive: 'Active recently', lastActiveAt: now } },
          { new: true },
        )
          .select('_id')
          .lean()
          .then((profile) => {
            if (!profile) return;
            io.emit('presence:update', {
              profileId: String(profile._id),
              userId: socket.userId,
              online: false,
              lastActive: 'Active recently',
              lastActiveAt: now,
            });
          })
          .catch(() => {});
      }, 1500);
      offlineTimers.set(socket.userId, timer);
    });
  });
}

function isUserViewingConversation(io, userId, targetProfileId) {
  if (!io || !userId || !targetProfileId) return false;
  try {
    const room = io.sockets?.adapter?.rooms?.get(`user:${String(userId)}`);
    if (!room) return false;
    const target = String(targetProfileId);
    for (const socketId of room) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock && sock.activeChatProfileId === target) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

module.exports = { registerChatSocket, isUserViewingConversation };
