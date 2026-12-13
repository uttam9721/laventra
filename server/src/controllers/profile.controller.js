const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const { ChatThread, Message } = require('../models/Chat.model');
const Interest = require('../models/Interest.model');
const Notification = require('../models/Notification.model');
const Profile = require('../models/Profile.model');
const ProfileView = require('../models/ProfileView.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const User = require('../models/User.model');
const { calculateAgeFromDob, heightToInches } = require('../services/match.service');

const getMyProfile = asyncHandler(async (req, res) => {
  let profile = await Profile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await Profile.create({ userId: req.user._id });
  }
  res.status(200).json({
    success: true,
    data: profile,
    timestamp: new Date().toISOString(),
  });
});

const upsertMyProfile = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  if (patch.dob) {
    patch.age = calculateAgeFromDob(patch.dob);
  }
  if (patch.height) {
    patch.heightInches = heightToInches(patch.height);
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: patch },
    { new: true, upsert: true, runValidators: true },
  );

  res.status(200).json({
    success: true,
    data: profile,
    message: 'Profile saved',
    timestamp: new Date().toISOString(),
  });
});

const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'NO_FILE', 'No image file provided');
  }

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const url = `${baseUrl}/uploads/${req.file.filename}`;

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $push: { photos: url } },
    { new: true, upsert: true },
  );

  res.status(201).json({
    success: true,
    data: { url, photos: profile.photos },
    timestamp: new Date().toISOString(),
  });
});

const requestVerification = asyncHandler(async (req, res) => {
  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { verificationStatus: 'verified' } },
    { new: true, upsert: true },
  );

  res.status(200).json({
    success: true,
    data: { status: profile.verificationStatus },
    message: 'Profile verified successfully',
    timestamp: new Date().toISOString(),
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.privacy) {
    for (const [k, v] of Object.entries(req.body.privacy)) {
      update[`privacy.${k}`] = v;
    }
  }
  if (req.body.notificationPrefs) {
    for (const [k, v] of Object.entries(req.body.notificationPrefs)) {
      update[`notificationPrefs.${k}`] = v;
    }
  }
  if (req.body.themePreference) {
    update.themePreference = req.body.themePreference;
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: update },
    { new: true },
  );

  res.status(200).json({
    success: true,
    data: {
      privacy: user.privacy,
      notificationPrefs: user.notificationPrefs,
      themePreference: user.themePreference,
    },
    timestamp: new Date().toISOString(),
  });
});

const deleteMyAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const threads = await ChatThread.find({ userId }).select('_id');
  const threadIds = threads.map((t) => t._id);

  await Promise.all([
    Message.deleteMany({ threadId: { $in: threadIds } }),
    ChatThread.deleteMany({ userId }),
    Interest.deleteMany({ userId }),
    Shortlist.deleteMany({ userId }),
    SkipBlock.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    Profile.deleteMany({ userId }),
    User.findByIdAndDelete(userId),
  ]);

  res.status(200).json({
    success: true,
    data: { deleted: true },
    message: 'Account and all associated data permanently deleted',
    timestamp: new Date().toISOString(),
  });
});

const recordProfileView = asyncHandler(async (req, res) => {
  await ProfileView.findOneAndUpdate(
    { viewerUserId: req.user._id, targetProfileId: req.params.id },
    { $set: { updatedAt: new Date() } },
    { upsert: true, new: true },
  );
  res.status(200).json({
    success: true,
    data: { viewed: true, profileId: req.params.id },
    timestamp: new Date().toISOString(),
  });
});

const getProfileViews = asyncHandler(async (req, res) => {
  const myProfile = await Profile.findOne({ userId: req.user._id });
  if (!myProfile) {
    return res.status(200).json({ success: true, data: [], timestamp: new Date().toISOString() });
  }
  const views = await ProfileView.find({ targetProfileId: myProfile._id })
    .sort({ updatedAt: -1 })
    .limit(50);

  const viewerUserIds = views.map((v) => v.viewerUserId);
  const viewerProfiles = await Profile.find({ userId: { $in: viewerUserIds } });
  const profileMap = new Map(viewerProfiles.map((p) => [String(p.userId), p]));

  const items = views
    .map((v) => profileMap.get(String(v.viewerUserId)))
    .filter(Boolean);

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const getRegistrationSteps = asyncHandler(async (_req, res) => {
  const steps = [
    {
      id: 'createdBy',
      type: 'single',
      title: 'Who is creating this profile?',
      sub: 'We will personalize your experience accordingly.',
      options: [
        ['👤', 'Myself', 'Self'],
        ['👦', 'Son', 'Son'],
        ['👧', 'Daughter', 'Daughter'],
        ['🧑', 'Brother', 'Brother'],
        ['👩', 'Sister', 'Sister'],
      ],
    },
    {
      id: 'emailAuth',
      type: 'email_auth',
      title: 'Create your account',
      sub: 'Register with your email and password to continue.',
    },
  ];
  res.status(200).json({
    success: true,
    data: steps,
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  getRegistrationSteps,
  getMyProfile,
  upsertMyProfile,
  uploadPhoto,
  requestVerification,
  updateSettings,
  deleteMyAccount,
  recordProfileView,
  getProfileViews,
};
