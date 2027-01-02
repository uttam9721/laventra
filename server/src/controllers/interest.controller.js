const { asyncHandler, ApiError } = require("../middlewares/error.middleware");
const { ChatThread, Message } = require("../models/Chat.model");
const Interest = require("../models/Interest.model");
const Notification = require("../models/Notification.model");
const Profile = require("../models/Profile.model");
const Shortlist = require("../models/Shortlist.model");
const User = require("../models/User.model");
const {
  loadPrivacyContext,
  getCandidateSerializationOptions,
  serializeCandidate,
} = require("../services/match.service");
const {
  consumeDailyLike,
  consumeSuperLike,
} = require("../services/subscription.service");
const { sendNotificationToUser } = require("../services/fcm.service");

function serializeInterestProfile(profile, privacyCtx = null) {
  if (!profile) return null;
  return serializeCandidate(profile, null, getCandidateSerializationOptions(profile, privacyCtx));
}

const listInterests = asyncHandler(async (req, res) => {
  const rows = await Interest.find({ userId: req.user._id })
    .populate("profileId")
    .sort({ isSuperLike: -1, updatedAt: -1 });
  const validRows = rows.filter((r) => !r.profileId?.isDemoSeed);
  const privacyCtx = await loadPrivacyContext(
    validRows.map((r) => r.profileId).filter(Boolean),
    req.user,
  );
  const items = validRows.map((r) => ({
    id: String(r._id),
    profileId: String(r.profileId?._id || r.profileId),
    profile: serializeInterestProfile(r.profileId, privacyCtx),
    direction: r.direction,
    status: r.status,
    isSuperLike: Boolean(r.isSuperLike),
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

async function handleSendInterest(req, res, forceSuperLike = false) {
  const { targetProfileId, note } = req.body;
  const isSuperLike = forceSuperLike || Boolean(req.body.isSuperLike);
  const profile = await Profile.findById(targetProfileId)
    .select('userId fullName isDemoSeed')
    .lean();
  if (!profile || profile.isDemoSeed) {
    throw new ApiError(404, "PROFILE_NOT_FOUND", "Target profile not found");
  }

  const existing = await Interest.findOne({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: "sent",
  });
  if (existing) {
    if (isSuperLike && !existing.isSuperLike) {
      await consumeSuperLike(req.user._id, Boolean(note?.trim()));
      existing.isSuperLike = true;
      if (note?.trim()) existing.note = note.trim();
      await existing.save();
    }
    return res.status(200).json({
      success: true,
      data: {
        id: String(existing._id),
        profileId: String(existing.profileId),
        direction: existing.direction,
        status: existing.status,
        isSuperLike: Boolean(existing.isSuperLike),
        note: existing.note,
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
      },
      message: isSuperLike ? "Super Like sent!" : "Interest already sent",
      timestamp: new Date().toISOString(),
    });
  }

  if (isSuperLike) {
    await consumeSuperLike(req.user._id, Boolean(note?.trim()));
    await Shortlist.findOneAndUpdate(
      { userId: req.user._id, profileId: targetProfileId },
      { $setOnInsert: { userId: req.user._id, profileId: targetProfileId } },
      { upsert: true },
    );
  } else {
    await consumeDailyLike(req.user._id);
  }

  const myProfile = await Profile.findOne({ userId: req.user._id })
    .select('_id fullName')
    .lean();
  const reverseReceived = await Interest.findOne({
    userId: req.user._id,
    profileId: targetProfileId,
    direction: "received",
    status: { $ne: "declined" },
  });
  const reverseSent =
    myProfile && profile.userId
      ? await Interest.findOne({
        userId: profile.userId,
        profileId: myProfile._id,
        direction: "sent",
        status: { $ne: "declined" },
      })
      : null;

  const isMutualMatch = Boolean(reverseReceived || reverseSent);

  let created;
  try {
    created = await Interest.create({
      userId: req.user._id,
      profileId: targetProfileId,
      direction: "sent",
      status: isMutualMatch ? "accepted" : "pending",
      isSuperLike,
      note,
    });
  } catch (err) {
    if (err?.code === 11000) {
      const existingSent = await Interest.findOne({
        userId: req.user._id,
        profileId: targetProfileId,
        direction: "sent",
      });
      if (existingSent) {
        return res.status(200).json({
          success: true,
          data: {
            id: String(existingSent._id),
            profileId: String(existingSent.profileId),
            direction: existingSent.direction,
            status: existingSent.status,
            isSuperLike: Boolean(existingSent.isSuperLike),
            note: existingSent.note,
            createdAt: existingSent.createdAt.toISOString(),
            updatedAt: existingSent.updatedAt.toISOString(),
          },
          message: isSuperLike ? "Super Like sent!" : "Interest already sent",
          timestamp: new Date().toISOString(),
        });
      }
    }
    throw err;
  }

  if (isMutualMatch) {
    if (reverseReceived) {
      reverseReceived.status = "accepted";
      await reverseReceived.save();
    }
    if (reverseSent) {
      reverseSent.status = "accepted";
      await reverseSent.save();
    }

    let thread = await ChatThread.findOne({
      userId: req.user._id,
      profileId: targetProfileId,
    });
    if (!thread) {
      try {
        thread = await ChatThread.create({
          userId: req.user._id,
          profileId: targetProfileId,
          unreadCount: 1,
          lastMessage: `It's a Match! You and ${profile.fullName} liked each other.`,
          lastMessageAt: new Date(),
        });
        await Message.create({
          threadId: thread._id,
          sender: "them",
          text: `Namaste! We matched on Laventra. Would love to connect with you and your family.`,
          read: false,
        });
      } catch (err) {
        if (err?.code !== 11000) throw err;
        thread = await ChatThread.findOne({
          userId: req.user._id,
          profileId: targetProfileId,
        });
      }
    }

    if (req.user.notificationPrefs?.acceptedInterests !== false) {
      await Notification.create({
        userId: req.user._id,
        type: "accepted_interest",
        title: "It's a Match!",
        body: `You and ${profile.fullName} liked each other. Start chatting in Matches or Inbox!`,
        profileId: targetProfileId,
        read: false,
      });
    }

    if (myProfile && profile.userId && !profile.isDemoSeed) {
      await ChatThread.findOneAndUpdate(
        { userId: profile.userId, profileId: myProfile._id },
        {
          $setOnInsert: {
            unreadCount: 1,
            lastMessage: "You have a new mutual match.",
            lastMessageAt: new Date(),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
  }

  // Deliver interest & notification to real recipient user
  if (
    !profile.isDemoSeed &&
    profile.userId &&
    String(profile.userId) !== String(req.user._id) &&
    myProfile
  ) {
    const existingReceived = await Interest.findOne({
      userId: profile.userId,
      profileId: myProfile._id,
      direction: "received",
    });
    if (!existingReceived) {
      try {
        await Interest.create({
          userId: profile.userId,
          profileId: myProfile._id,
          direction: "received",
          status: isMutualMatch ? "accepted" : "pending",
          isSuperLike,
          note,
        });
      } catch (err) {
        if (err?.code !== 11000) throw err;
      }
    } else {
      let dirty = false;
      if (isMutualMatch && existingReceived.status !== "accepted") {
        existingReceived.status = "accepted";
        dirty = true;
      }
      if (isSuperLike && !existingReceived.isSuperLike) {
        existingReceived.isSuperLike = true;
        dirty = true;
      }
      if (dirty) await existingReceived.save();
    }

    const recipientUser = await User.findById(profile.userId)
      .select("notificationPrefs")
      .lean();
    const allowNotif = isMutualMatch
      ? recipientUser?.notificationPrefs?.acceptedInterests !== false
      : recipientUser?.notificationPrefs?.newInterests !== false;

    if (allowNotif) {
      await Notification.create({
        userId: profile.userId,
        type: isMutualMatch ? "accepted_interest" : "new_interest",
        title: isMutualMatch
          ? "It's a Match!"
          : isSuperLike
            ? "★ Super Like Received!"
            : "New Interest Received",
        body: `${myProfile.fullName || "A Laventra member"} ${isMutualMatch
          ? "matched with you!"
          : isSuperLike
            ? "Super Liked your profile!"
            : "sent you an interest."
          }`,
        profileId: myProfile._id,
        read: false,
      });
    }

    const io = req.app.get("io");
    if (io) {
      io.to(`user:${String(profile.userId)}`).emit("profile:updated", {
        profileId: String(myProfile._id),
        type: "interest",
      });
    }

    const senderName = myProfile.fullName || "Someone";
    if (isSuperLike) {
      sendNotificationToUser({
        userId: profile.userId,
        category: "SUPER_LIKE",
        title: "New Super Like ❤️",
        body: `${senderName} sent you a Super Like!`,
        channelId: "laventra_social",
        data: {
          type: "SUPER_LIKE",
          senderProfileId: String(myProfile._id),
          route: `/app/matches?profileId=${String(myProfile._id)}`,
        },
      }).catch(() => { });
    } else {
      sendNotificationToUser({
        userId: profile.userId,
        category: "SEND_INTEREST",
        title: "New Interest 💌",
        body: `${senderName} is interested in your profile!`,
        channelId: "laventra_social",
        data: {
          type: "SEND_INTEREST",
          senderProfileId: String(myProfile._id),
          interestId: String(created._id),
          route: `/app/interests?profileId=${String(myProfile._id)}`,
        },
      }).catch(() => { });
    }
  }

  res.status(201).json({
    success: true,
    data: {
      id: String(created._id),
      profileId: String(created.profileId),
      direction: created.direction,
      status: created.status,
      isSuperLike: Boolean(created.isSuperLike),
      isMatch: isMutualMatch,
      note: created.note,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    },
    message: isSuperLike ? "Super Like sent!" : undefined,
    timestamp: new Date().toISOString(),
  });
}

const sendInterest = asyncHandler((req, res) => handleSendInterest(req, res, false));
const sendSuperLike = asyncHandler((req, res) => handleSendInterest(req, res, true));

const respondInterest = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const interest = await Interest.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!interest) {
    throw new ApiError(404, "INTEREST_NOT_FOUND", "Interest record not found");
  }

  interest.status = action === "accept" ? "accepted" : "declined";
  await interest.save();

  if (action === "accept") {
    const [myProfile, targetProfile] = await Promise.all([
      Profile.findOne({ userId: req.user._id }).select("_id"),
      Profile.findById(interest.profileId).select("userId"),
    ]);
    if (myProfile && targetProfile?.userId) {
      const sentInterest = await Interest.findOne({
        userId: targetProfile.userId,
        profileId: myProfile._id,
        direction: "sent",
      });
      if (sentInterest && sentInterest.status !== "declined") {
        sentInterest.status = "accepted";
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
        lastMessage: "Namaste! Thank you for accepting my interest.",
        lastMessageAt: new Date(),
      });
      await Message.create({
        threadId: thread._id,
        sender: "them",
        text: "Namaste! Thank you for accepting my interest. Would love to connect with you and your family.",
        read: false,
      });
    }

    if (myProfile && targetProfile?.userId) {
      await ChatThread.findOneAndUpdate(
        { userId: targetProfile.userId, profileId: myProfile._id },
        {
          $setOnInsert: {
            unreadCount: 1,
            lastMessage: "Your interest was accepted.",
            lastMessageAt: new Date(),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }

    if (req.user.notificationPrefs?.acceptedInterests !== false) {
      await Notification.create({
        userId: req.user._id,
        type: "accepted_interest",
        title: "Interest Accepted",
        body: "You accepted an interest! Your conversation thread is now open in Inbox.",
        profileId: interest.profileId,
        read: false,
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${String(req.user._id)}`).emit('profile:updated', {
        type: 'interest-accepted',
        profileId: String(interest.profileId),
      });
      if (targetProfile?.userId) {
        io.to(`user:${String(targetProfile.userId)}`).emit('profile:updated', {
          type: 'interest-accepted',
          profileId: String(myProfile?._id || ''),
        });
      }
    }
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

module.exports = { listInterests, sendInterest, sendSuperLike, respondInterest };
