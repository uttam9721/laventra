import { asyncHandler, ApiError } from '../middlewares/error.middleware.js';
import { ChatThread, Message } from '../models/Chat.model.js';
import Profile from '../models/Profile.model.js';
import Interest from '../models/Interest.model.js';
import Notification from '../models/Notification.model.js';
import SkipBlock from '../models/SkipBlock.model.js';
import User from '../models/User.model.js';
import {
  loadPrivacyContext,
  getCandidateSerializationOptions,
  serializeCandidate,
} from '../services/match.service.js';
import { sendNotificationToUser } from '../services/fcm.service.js';
import { isUserViewingConversation } from '../sockets/chat.socket.js';

function assertChatPlan() {
  // Free users are allowed to chat after a mutual match (enforced by assertChatAccess).
}

async function assertChatAccess(userId, profile) {
  const [ownProfile, ownBlock] = await Promise.all([
    Profile.findOne({ userId }).select('_id'),
    SkipBlock.exists({ userId, profileId: profile._id, action: 'block' }),
  ]);
  if (!ownProfile || String(ownProfile._id) === String(profile._id)) {
    throw new ApiError(403, 'CHAT_NOT_ALLOWED', 'You cannot start a chat with this profile');
  }
  if (ownBlock) {
    throw new ApiError(403, 'CHAT_RESTRICTED', 'Chat is restricted because you blocked this profile');
  }
  if (profile.isDemoSeed || !profile.userId) {
    throw new ApiError(403, 'CHAT_NOT_ALLOWED', 'Chat is available after a mutual match');
  }

  const [acceptedInterest, otherBlock] = await Promise.all([
    Interest.exists({ userId, profileId: profile._id, status: 'accepted' }),
    SkipBlock.exists({ userId: profile.userId, profileId: ownProfile._id, action: 'block' }),
  ]);
  if (otherBlock) {
    throw new ApiError(403, 'CHAT_RESTRICTED', 'Chat is restricted because messaging is blocked');
  }
  if (!acceptedInterest) {
    throw new ApiError(403, 'CHAT_NOT_ALLOWED', 'Chat is available only for accepted matches');
  }
  return ownProfile;
}

const DELETED_PLACEHOLDER = 'This message was deleted';

function serializeMessage(m, threadId) {
  const deleted = Boolean(m.deleted);
  return {
    id: String(m._id),
    threadId: String(threadId || m.threadId),
    sender: m.sender,
    text: deleted ? DELETED_PLACEHOLDER : m.text,
    createdAt: m.createdAt.toISOString(),
    read: Boolean(m.read),
    edited: Boolean(m.edited) && !deleted,
    editedAt: m.editedAt ? m.editedAt.toISOString() : null,
    deleted,
    deletedAt: m.deletedAt ? m.deletedAt.toISOString() : null,
  };
}

async function syncThreadLastMessage(thread) {
  const latest = await Message.findOne({ threadId: thread._id }).sort({ createdAt: -1 });
  if (latest) {
    thread.lastMessage = latest.deleted ? DELETED_PLACEHOLDER : latest.text;
    thread.lastMessageAt = latest.createdAt;
  } else {
    thread.lastMessage = '';
  }
  await thread.save();
}

async function findMirroredRecipientMessage(recipientThreadId, senderMsg, previousText) {
  const windowStart = new Date(senderMsg.createdAt.getTime() - 10000);
  const windowEnd = new Date(senderMsg.createdAt.getTime() + 10000);
  const candidates = await Message.find({
    threadId: recipientThreadId,
    sender: 'them',
    deleted: { $ne: true },
    createdAt: { $gte: windowStart, $lte: windowEnd },
  }).sort({ createdAt: 1 });

  if (!candidates.length) return null;
  const exact = candidates.find((c) => c.text === previousText);
  if (exact) return exact;
  return candidates.reduce((best, curr) => {
    const bestDiff = Math.abs(best.createdAt.getTime() - senderMsg.createdAt.getTime());
    const currDiff = Math.abs(curr.createdAt.getTime() - senderMsg.createdAt.getTime());
    return currDiff < bestDiff ? curr : best;
  });
}

const listThreads = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const [threads, myProfile] = await Promise.all([
    ChatThread.find({ userId: req.user._id })
      .populate('profileId')
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .lean(),
    Profile.findOne({ userId: req.user._id }).select('_id').lean(),
  ]);

  const validThreads = threads.filter(
    (t) => t.profileId && typeof t.profileId === 'object' && t.profileId._id,
  );
  const partnerProfileIds = validThreads.map((t) => t.profileId._id);
  const partnerUserIds = validThreads
    .map((t) => (!t.profileId.isDemoSeed ? t.profileId.userId : null))
    .filter(Boolean);

  const [acceptedRows, blockedByMeRows, blockedMeRows] = await Promise.all([
    partnerProfileIds.length
      ? Interest.find({
          userId: req.user._id,
          profileId: { $in: partnerProfileIds },
          status: 'accepted',
        })
          .select('profileId')
          .lean()
      : [],
    partnerProfileIds.length
      ? SkipBlock.find({
          userId: req.user._id,
          profileId: { $in: partnerProfileIds },
          action: 'block',
        })
          .select('profileId')
          .lean()
      : [],
    myProfile && partnerUserIds.length
      ? SkipBlock.find({
          userId: { $in: partnerUserIds },
          profileId: myProfile._id,
          action: 'block',
        })
          .select('userId')
          .lean()
      : [],
  ]);

  const acceptedSet = new Set(acceptedRows.map((r) => String(r.profileId)));
  const blockedByMeSet = new Set(blockedByMeRows.map((r) => String(r.profileId)));
  const blockedMeSet = new Set(blockedMeRows.map((r) => String(r.userId)));

  const accessibleThreads = validThreads.filter((t) => {
    const p = t.profileId;
    const pid = String(p._id);
    if (!acceptedSet.has(pid) || blockedByMeSet.has(pid)) return false;
    if (!p.isDemoSeed && p.userId && blockedMeSet.has(String(p.userId))) return false;
    return true;
  });

  const partnerDocs = accessibleThreads.map((t) => t.profileId);
  const privacyCtx = await loadPrivacyContext(partnerDocs, req.user, true);

  const threadIds = accessibleThreads.map((t) => t._id);
  const allMessages = threadIds.length
    ? await Message.find({ threadId: { $in: threadIds } })
        .sort({ createdAt: 1 })
        .lean()
    : [];
  const msgsByThread = new Map();
  for (const m of allMessages) {
    const key = String(m.threadId);
    let arr = msgsByThread.get(key);
    if (!arr) {
      arr = [];
      msgsByThread.set(key, arr);
    }
    arr.push(m);
  }

  const hydrated = accessibleThreads.map((t) => {
    const pDoc = t.profileId;
    const pid = String(pDoc._id);
    const msgs = (msgsByThread.get(String(t._id)) || []).slice(-100);
    return {
      id: String(t._id),
      profileId: pid,
      profile: serializeCandidate(pDoc, null, getCandidateSerializationOptions(pDoc, privacyCtx)),
      unreadCount: t.unreadCount,
      updatedAt: (t.lastMessageAt || t.updatedAt).toISOString(),
      messages: msgs.map((m) => serializeMessage(m, t._id)),
    };
  });

  res.status(200).json({
    success: true,
    data: hydrated,
    timestamp: new Date().toISOString(),
  });
});

const markThreadRead = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const profile = await Profile.findById(req.params.profileId).select('userId isDemoSeed');
  if (!profile) throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  await assertChatAccess(req.user._id, profile);
  const thread = await ChatThread.findOneAndUpdate(
    { userId: req.user._id, profileId: req.params.profileId },
    { $set: { unreadCount: 0 } },
    { new: true },
  );
  if (thread) {
    await Message.updateMany({ threadId: thread._id, read: false }, { $set: { read: true } });
  }

  // Also mark sender's outgoing messages as seen and notify via Socket.io
  const [otherProfile, myProfile] = await Promise.all([
    Profile.findById(req.params.profileId).select('userId isDemoSeed'),
    Profile.findOne({ userId: req.user._id }).select('_id'),
  ]);
  if (otherProfile && !otherProfile.isDemoSeed && otherProfile.userId && myProfile) {
    const senderThread = await ChatThread.findOne({
      userId: otherProfile.userId,
      profileId: myProfile._id,
    });
    if (senderThread) {
      await Message.updateMany(
        { threadId: senderThread._id, sender: 'me', read: false },
        { $set: { read: true } },
      );
    }
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${String(otherProfile.userId)}`).emit('chat:seen', {
        profileId: String(myProfile._id),
        seenAt: new Date().toISOString(),
      });
    }
  }

  res.status(200).json({
    success: true,
    data: { read: true },
    timestamp: new Date().toISOString(),
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const { profileId } = req.params;
  const { text } = req.body;

  const profile = await Profile.findById(profileId);
  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }
  const senderProfile = await assertChatAccess(req.user._id, profile);

  let thread = await ChatThread.findOne({ userId: req.user._id, profileId });
  if (!thread) {
    thread = await ChatThread.create({
      userId: req.user._id,
      profileId,
      unreadCount: 0,
      lastMessage: text,
      lastMessageAt: new Date(),
    });
  }

  const msg = await Message.create({
    threadId: thread._id,
    sender: 'me',
    text,
    read: false,
  });

  thread.lastMessage = text;
  thread.lastMessageAt = msg.createdAt;
  thread.unreadCount = 0;
  await thread.save();

  const io = req.app.get('io');
  let receiverViewingThisChat = false;

  // Deliver real-time message to real recipient user's thread & Socket.io room
  if (!profile.isDemoSeed && profile.userId && String(profile.userId) !== String(req.user._id)) {
    if (senderProfile) {
      receiverViewingThisChat = isUserViewingConversation(
        io,
        profile.userId,
        senderProfile._id,
      );

      let recipientThread = await ChatThread.findOne({
        userId: profile.userId,
        profileId: senderProfile._id,
      });
      if (!recipientThread) {
        recipientThread = await ChatThread.create({
          userId: profile.userId,
          profileId: senderProfile._id,
        });
      }
      const recipientMsg = await Message.create({
        threadId: recipientThread._id,
        sender: 'them',
        text,
        read: receiverViewingThisChat,
      });
      recipientThread.lastMessage = text;
      recipientThread.lastMessageAt = recipientMsg.createdAt;
      recipientThread.unreadCount = receiverViewingThisChat
        ? 0
        : (recipientThread.unreadCount || 0) + 1;
      await recipientThread.save();

      if (receiverViewingThisChat) {
        msg.read = true;
        await msg.save();
      }

      const recipientUser = await User.findById(profile.userId).select('subscriptionTier notificationPrefs');
      const recipientCanChat = String(recipientUser?.subscriptionTier || 'free').toLowerCase() !== 'free';
      if (!receiverViewingThisChat && recipientUser?.notificationPrefs?.messages !== false) {
        const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentMsgNotif = await Notification.exists({
          userId: profile.userId,
          type: 'new_message',
          profileId: senderProfile._id,
          createdAt: { $gte: fiveMinsAgo },
        });
        if (!recentMsgNotif) {
          await Notification.create({
            userId: profile.userId,
            type: 'new_message',
            title: `New message from ${senderProfile.fullName || 'a match'}`,
            body: text.slice(0, 120),
            profileId: senderProfile._id,
            read: false,
          }).catch(() => {});
        }
      }
      if (io && recipientCanChat) {
        io.to(`user:${String(profile.userId)}`).emit('chat:message', {
          profileId: String(senderProfile._id),
          message: {
            id: String(recipientMsg._id),
            threadId: String(recipientThread._id),
            sender: 'them',
            text: recipientMsg.text,
            createdAt: recipientMsg.createdAt.toISOString(),
            read: receiverViewingThisChat,
          },
        });
      }

      if (!receiverViewingThisChat) {
        const senderName = senderProfile.fullName || 'New Match';
        const preview = String(text || '').trim().slice(0, 120);
        sendNotificationToUser({
          userId: profile.userId,
          category: 'NEW_MESSAGE',
          title: 'New Message 💬',
          body: `${senderName}: ${preview}`,
          channelId: 'laventra_chat',
          data: {
            type: 'NEW_MESSAGE',
            conversationId: String(recipientThread._id),
            senderProfileId: String(senderProfile._id),
            route: `/app/chat?profileId=${String(senderProfile._id)}`,
          },
        }).catch(() => {});
      }
    }
  }

  const serializedMsg = serializeMessage(msg, thread._id);
  if (io) {
    io.to(`user:${String(req.user._id)}`).emit('chat:message', {
      profileId,
      message: serializedMsg,
    });
    if (receiverViewingThisChat) {
      io.to(`user:${String(req.user._id)}`).emit('chat:seen', {
        profileId,
        seenAt: new Date().toISOString(),
      });
    }
  }

  res.status(201).json({
    success: true,
    data: serializedMsg,
    timestamp: new Date().toISOString(),
  });
});

const editMessage = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const { profileId, messageId } = req.params;
  const { text } = req.body;

  const profile = await Profile.findById(profileId);
  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }
  const senderProfile = await assertChatAccess(req.user._id, profile);

  const thread = await ChatThread.findOne({ userId: req.user._id, profileId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Conversation not found');
  }

  const msg = await Message.findOne({ _id: messageId, threadId: thread._id });
  if (!msg) {
    throw new ApiError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
  }
  if (msg.sender !== 'me') {
    throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own messages');
  }
  if (msg.deleted) {
    throw new ApiError(400, 'MESSAGE_DELETED', 'Deleted messages cannot be edited');
  }

  const previousText = msg.text;
  const now = new Date();
  msg.text = text;
  msg.edited = true;
  msg.editedAt = now;
  await msg.save();
  await syncThreadLastMessage(thread);

  const serializedMsg = serializeMessage(msg, thread._id);
  const io = req.app.get('io');
  if (io) {
    io.to(`user:${String(req.user._id)}`).emit('chat:message:updated', {
      profileId,
      message: serializedMsg,
    });
  }

  if (!profile.isDemoSeed && profile.userId && String(profile.userId) !== String(req.user._id) && senderProfile) {
    const recipientThread = await ChatThread.findOne({
      userId: profile.userId,
      profileId: senderProfile._id,
    });
    if (recipientThread) {
      const mirrored = await findMirroredRecipientMessage(recipientThread._id, msg, previousText);
      if (mirrored) {
        mirrored.text = text;
        mirrored.edited = true;
        mirrored.editedAt = now;
        await mirrored.save();
        await syncThreadLastMessage(recipientThread);
        if (io) {
          io.to(`user:${String(profile.userId)}`).emit('chat:message:updated', {
            profileId: String(senderProfile._id),
            message: serializeMessage(mirrored, recipientThread._id),
          });
        }
      }
    }
  }

  res.status(200).json({
    success: true,
    data: serializedMsg,
    timestamp: new Date().toISOString(),
  });
});

const deleteMessage = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const { profileId, messageId } = req.params;
  const requestedScope = req.query.scope === 'me' ? 'me' : 'everyone';

  const profile = await Profile.findById(profileId);
  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Profile not found');
  }
  const senderProfile = await assertChatAccess(req.user._id, profile);

  const thread = await ChatThread.findOne({ userId: req.user._id, profileId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Conversation not found');
  }

  const msg = await Message.findOne({ _id: messageId, threadId: thread._id });
  if (!msg) {
    throw new ApiError(404, 'MESSAGE_NOT_FOUND', 'Message not found');
  }

  if (requestedScope === 'everyone' && msg.sender !== 'me') {
    throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own messages for everyone');
  }

  const io = req.app.get('io');

  if (requestedScope === 'me') {
    await Message.deleteOne({ _id: msg._id });
    await syncThreadLastMessage(thread);
    if (io) {
      io.to(`user:${String(req.user._id)}`).emit('chat:message:deleted', {
        profileId,
        messageId: String(msg._id),
        scope: 'me',
      });
    }
    return res.status(200).json({
      success: true,
      data: { id: String(msg._id), scope: 'me' },
      timestamp: new Date().toISOString(),
    });
  }

  const previousText = msg.text;
  const now = new Date();
  msg.deleted = true;
  msg.deletedAt = now;
  msg.edited = false;
  msg.text = DELETED_PLACEHOLDER;
  await msg.save();
  await syncThreadLastMessage(thread);

  const serializedMsg = serializeMessage(msg, thread._id);
  if (io) {
    io.to(`user:${String(req.user._id)}`).emit('chat:message:deleted', {
      profileId,
      messageId: String(msg._id),
      scope: 'everyone',
      message: serializedMsg,
    });
  }

  if (!profile.isDemoSeed && profile.userId && String(profile.userId) !== String(req.user._id) && senderProfile) {
    const recipientThread = await ChatThread.findOne({
      userId: profile.userId,
      profileId: senderProfile._id,
    });
    if (recipientThread) {
      const mirrored = await findMirroredRecipientMessage(recipientThread._id, msg, previousText);
      if (mirrored) {
        mirrored.deleted = true;
        mirrored.deletedAt = now;
        mirrored.edited = false;
        mirrored.text = DELETED_PLACEHOLDER;
        await mirrored.save();
        await syncThreadLastMessage(recipientThread);
        if (io) {
          io.to(`user:${String(profile.userId)}`).emit('chat:message:deleted', {
            profileId: String(senderProfile._id),
            messageId: String(mirrored._id),
            scope: 'everyone',
            message: serializeMessage(mirrored, recipientThread._id),
          });
        }
      }
    }
  }

  res.status(200).json({
    success: true,
    data: { ...serializedMsg, scope: 'everyone' },
    timestamp: new Date().toISOString(),
  });
});

const clearThread = asyncHandler(async (req, res) => {
  assertChatPlan(req.user);
  const { profileId } = req.params;
  const thread = await ChatThread.findOne({ userId: req.user._id, profileId });
  if (!thread) {
    return res.status(200).json({
      success: true,
      data: { profileId, cleared: true },
      timestamp: new Date().toISOString(),
    });
  }

  await Message.deleteMany({ threadId: thread._id });
  thread.lastMessage = '';
  thread.unreadCount = 0;
  await thread.save();

  const io = req.app.get('io');
  if (io) {
    io.to(`user:${String(req.user._id)}`).emit('chat:thread:cleared', { profileId });
  }

  res.status(200).json({
    success: true,
    data: { profileId, cleared: true },
    timestamp: new Date().toISOString(),
  });
});

export { listThreads, markThreadRead, sendMessage, editMessage, deleteMessage, clearThread };