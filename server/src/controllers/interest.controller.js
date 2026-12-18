const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const { ChatThread, Message } = require('../models/Chat.model');
const Interest = require('../models/Interest.model');
const Notification = require('../models/Notification.model');
const Profile = require('../models/Profile.model');

const listInterests = asyncHandler(async (req, res) => {
  const rows = await Interest.find({ userId: req.user._id }).sort({ updatedAt: -1 });
  const items = rows.map((r) => ({
    id: String(r._id),
    profileId: String(r.profileId),
    direction: r.direction,
    status: r.status,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const sendInterest = asyncHandler(async (req, res) => {
  const { targetProfileId, note } = req.body;
  const profile = await Profile.findById(targetProfileId);
  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Target profile not found');
  }

  const existing = await Interest.findOne({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: 'sent',
  });
  if (existing) {
    return res.status(200).json({
      success: true,
      data: {
        id: String(existing._id),
        profileId: String(existing.profileId),
        direction: existing.direction,
        status: existing.status,
        note: existing.note,
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
      },
      message: 'Interest already sent',
      timestamp: new Date().toISOString(),
    });
  }

  const myProfile = await Profile.findOne({ userId: req.user._id });
  const reverseReceived = await Interest.findOne({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: 'received',
    status: { $ne: 'declined' },
  });
  const reverseSent =
    myProfile && profile.userId
      ? await Interest.findOne({
          userId: profile.userId,
          profileId: myProfile._id,
          direction: 'sent',
          status: { $ne: 'declined' },
        })
      : null;

  const isMutualMatch = Boolean(reverseReceived || reverseSent);

  const created = await Interest.create({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: 'sent',
    status: isMutualMatch ? 'accepted' : 'pending',
    note,
  });

  if (isMutualMatch) {
    if (reverseReceived) {
      reverseReceived.status = 'accepted';
      await reverseReceived.save();
    }
    if (reverseSent) {
      reverseSent.status = 'accepted';
      await reverseSent.save();
    }

    let thread = await ChatThread.findOne({
      userId: req.user._id,
      profileId: targetProfileId,
    });
    if (!thread) {
      thread = await ChatThread.create({
        userId: req.user._id,
        profileId: targetProfileId,
        unreadCount: 1,
        lastMessage: `It's a Match! You and ${profile.fullName} liked each other.`,
        lastMessageAt: new Date(),
      });
      await Message.create({
        threadId: thread._id,
        sender: 'them',
        text: `Namaste! We matched on Laventra. Would love to connect with you and your family.`,
        read: false,
      });
    }

    await Notification.create({
      userId: req.user._id,
      type: 'accepted_interest',
      title: "It's a Match!",
      body: `You and ${profile.fullName} liked each other. Start chatting in Matches or Inbox!`,
      profileId: targetProfileId,
      read: false,
    });

    if (myProfile && profile.userId && !profile.isDemoSeed) {
      await ChatThread.findOneAndUpdate(
        { userId: profile.userId, profileId: myProfile._id },
        { $setOnInsert: { unreadCount: 1, lastMessage: 'You have a new mutual match.', lastMessageAt: new Date() } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
  }

  // Deliver interest & notification to real recipient user
  if (!profile.isDemoSeed && profile.userId && String(profile.userId) !== String(req.user._id) && myProfile) {
    const existingReceived = await Interest.findOne({
      userId: profile.userId,
      profileId: myProfile._id,
      direction: 'received',
    });
    if (!existingReceived) {
      await Interest.create({
        userId: profile.userId,
        profileId: myProfile._id,
        direction: 'received',
        status: isMutualMatch ? 'accepted' : 'pending',
        note,
      });
    } else if (isMutualMatch && existingReceived.status !== 'accepted') {
      existingReceived.status = 'accepted';
      await existingReceived.save();
    }

    await Notification.create({
      userId: profile.userId,
      type: isMutualMatch ? 'accepted_interest' : 'new_interest',
      title: isMutualMatch ? "It's a Match!" : 'New Interest Received',
      body: `${myProfile.fullName || 'A Laventra member'} ${isMutualMatch ? 'matched with you!' : 'sent you an interest.'}`,
      profileId: myProfile._id,
      read: false,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${String(profile.userId)}`).emit('profile:updated', {
        profileId: String(myProfile._id),
        type: 'interest',
      });
    }
  }

  res.status(201).json({
    success: true,
    data: {
      id: String(created._id),
      profileId: String(created.profileId),
      direction: created.direction,
      status: created.status,
      isMatch: isMutualMatch,
      note: created.note,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    },
    timestamp: new Date().toISOString(),
  });
});

const respondInterest = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const interest = await Interest.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!interest) {
    throw new ApiError(404, 'INTEREST_NOT_FOUND', 'Interest record not found');
  }

  interest.status = action === 'accept' ? 'accepted' : 'declined';
  await interest.save();

  if (action === 'accept') {
    const [myProfile, targetProfile] = await Promise.all([
      Profile.findOne({ userId: req.user._id }).select('_id'),
      Profile.findById(interest.profileId).select('userId'),
    ]);
    if (myProfile && targetProfile?.userId) {
      const sentInterest = await Interest.findOne({
        userId: targetProfile.userId,
        profileId: myProfile._id,
        direction: 'sent',
      });
      if (sentInterest && sentInterest.status !== 'declined') {
        sentInterest.status = 'accepted';
        await sentInterest.save();
      }
    }

    let thread = await ChatThread.findOne({
      userId: req.user._id,
      profileId: interest.profileId,
    });
    if (!thread) {
      thread = await ChatThread.create({
        userId: req.user._id,
        profileId: interest.profileId,
        unreadCount: 1,
        lastMessage: 'Namaste! Thank you for accepting my interest.',
        lastMessageAt: new Date(),
      });
      await Message.create({
        threadId: thread._id,
        sender: 'them',
        text: 'Namaste! Thank you for accepting my interest. Would love to connect with you and your family.',
        read: false,
      });
    }

    if (myProfile && targetProfile?.userId) {
      await ChatThread.findOneAndUpdate(
        { userId: targetProfile.userId, profileId: myProfile._id },
        { $setOnInsert: { unreadCount: 1, lastMessage: 'Your interest was accepted.', lastMessageAt: new Date() } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }

    await Notification.create({
      userId: req.user._id,
      type: 'accepted_interest',
      title: 'Interest Accepted',
      body: 'You accepted an interest! Your conversation thread is now open in Inbox.',
      profileId: interest.profileId,
      read: false,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      id: String(interest._id),
      status: interest.status,
      updatedAt: interest.updatedAt.toISOString(),
    },
    timestamp: new Date().toISOString(),
  });
});

module.exports = { listInterests, sendInterest, respondInterest };
