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

  const created = await Interest.create({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: 'sent',
    status: 'pending',
    note,
  });

  res.status(201).json({
    success: true,
    data: {
      id: String(created._id),
      profileId: String(created.profileId),
      direction: created.direction,
      status: created.status,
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
