const { asyncHandler, ApiError } = require('../middlewares/error.middleware');
const { RELATIONSHIP_GOAL_OPTIONS } = require('../constants/enums');
const { ChatThread, Message } = require('../models/Chat.model');
const DeletedAccountArchive = require('../models/DeletedAccountArchive.model');
const Interest = require('../models/Interest.model');
const Notification = require('../models/Notification.model');
const Profile = require('../models/Profile.model');
const ProfileView = require('../models/ProfileView.model');
const Payment = require('../models/Payment.model');
const Shortlist = require('../models/Shortlist.model');
const SkipBlock = require('../models/SkipBlock.model');
const User = require('../models/User.model');
const {
  calculateAgeFromDob,
  heightToInches,
  loadPrivacyContext,
  getCandidateSerializationOptions,
  serializeCandidate,
} = require('../services/match.service');
const {
  parseAnnualIncomeMinLpa,
  resolveCityCoordinates,
} = require('../services/searchFilter.service');
const { validateAndResolveLaunchLocation } = require('../services/geoLaunch.service');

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
  const patch = { ...req.body, lastActiveAt: new Date() };
  // Never allow client payload to self-verify
  delete patch.verificationStatus;

  if (patch.dob) {
    patch.age = calculateAgeFromDob(patch.dob);
  }
  if (patch.height) {
    patch.heightInches = heightToInches(patch.height);
  }
  if (patch.annualIncome !== undefined) {
    const minLpa = parseAnnualIncomeMinLpa(patch.annualIncome);
    if (minLpa !== null) patch.annualIncomeMinLpa = minLpa;
  }
  if (patch.showRelationshipGoal !== undefined) {
    patch['privacySettings.showRelationshipGoal'] = Boolean(patch.showRelationshipGoal);
  }
  const existingProfile = await Profile.findOne({ userId: req.user._id })
    .select('city state verificationStatus')
    .lean();

  const isUpdatingLocation = Boolean(
    (patch.city && String(patch.city).trim() !== String(existingProfile?.city || '').trim()) ||
    (patch.state && String(patch.state).trim() !== String(existingProfile?.state || '').trim()) ||
    (!existingProfile?.city && patch.onboardingCompleted === true),
  );

  if (isUpdatingLocation) {
    const AdminConfig = require('../models/AdminConfig.model');
    const cfg = await AdminConfig.findOne({ key: 'default' })
      .select('settings.locationRestrictionEnabled')
      .lean();
    const locationRestrictionEnabled = cfg?.settings?.locationRestrictionEnabled !== false;
    const targetCity = patch.city || existingProfile?.city || '';
    const targetState = patch.state || existingProfile?.state || '';
    if (locationRestrictionEnabled) {
      const locCheck = await validateAndResolveLaunchLocation(
        targetState,
        targetCity,
        patch.country || 'India',
      );
      if (!locCheck.valid) {
        throw new ApiError(400, 'UNSUPPORTED_LOCATION', locCheck.reason, 'city', {
          city: targetCity,
          state: targetState,
        });
      }
      patch.city = locCheck.canonicalCity;
      patch.state = locCheck.canonicalState;
      patch.location = { type: 'Point', coordinates: locCheck.coordinates };
    } else {
      if (targetCity) patch.city = String(targetCity).trim();
      if (targetState) patch.state = String(targetState).trim();
      const coords = resolveCityCoordinates(patch.city);
      if (coords) {
        patch.location = { type: 'Point', coordinates: coords };
      }
    }
  } else if (patch.city) {
    const coords = resolveCityCoordinates(patch.city);
    if (coords) {
      patch.location = { type: 'Point', coordinates: coords };
    }
  }

  // Automatically place completed profiles or selfie submissions into Admin Verification Queue
  if (patch.onboardingCompleted === true || patch.liveSelfiePhoto) {
    if (!existingProfile || ['unverified', 'rejected'].includes(existingProfile.verificationStatus || 'unverified')) {
      patch.verificationStatus = 'pending';
    }
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: patch },
    { new: true, upsert: true, runValidators: true },
  );

  const io = req.app.get('io');
  if (io && profile) {
    io.emit('profile:updated', {
      profileId: String(profile._id),
      onboardingCompleted: Boolean(profile.onboardingCompleted),
      updatedAt: new Date().toISOString(),
    });
  }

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

  let url = '';
  if (req.file.buffer) {
    const mime = req.file.mimetype || 'image/jpeg';
    url = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
  } else {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    url = `${baseUrl}/uploads/${req.file.filename}`;
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $push: { photos: url } },
    { new: true, upsert: true },
  );

  const io = req.app.get('io');
  if (io && profile) {
    io.emit('profile:updated', {
      profileId: String(profile._id),
      updatedAt: new Date().toISOString(),
    });
  }

  res.status(201).json({
    success: true,
    data: { url, photos: profile.photos },
    timestamp: new Date().toISOString(),
  });
});

const requestVerification = asyncHandler(async (req, res) => {
  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { verificationStatus: 'pending' } },
    { new: true, upsert: true },
  );

  const io = req.app.get('io');
  if (io && profile) {
    io.emit('profile:updated', {
      profileId: String(profile._id),
      verificationStatus: profile.verificationStatus,
      verified: profile.verificationStatus === 'verified',
      updatedAt: new Date().toISOString(),
    });
  }

  res.status(200).json({
    success: true,
    data: { status: profile.verificationStatus },
    message: 'Verification request submitted for review',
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

  const io = req.app.get('io');
  if (io) {
    io.emit('profile:updated', {
      userId: String(req.user._id),
      updatedAt: new Date().toISOString(),
    });
  }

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
  const [userDoc, profileDoc] = await Promise.all([
    User.findById(userId).lean(),
    Profile.findOne({ userId }).lean(),
  ]);
  const profileId = profileDoc?._id || null;

  // Archive full user & profile details for Admin audit before deleting active records
  // Note: Testimonial, Report, and OtpSession records are intentionally preserved.
  if (userDoc || profileDoc) {
    const safeUserSnapshot = userDoc ? { ...userDoc } : {};
    delete safeUserSnapshot.password;
    delete safeUserSnapshot.passwordHash;
    delete safeUserSnapshot.refreshTokenHash;
    delete safeUserSnapshot.resetPasswordOtpHash;
    delete safeUserSnapshot.twoFactorSecret;
    delete safeUserSnapshot.twoFactorTempSecret;
    delete safeUserSnapshot.twoFactorRecoveryCodes;

    await DeletedAccountArchive.create({
      originalUserId: userId,
      originalProfileId: profileId,
      name: profileDoc?.fullName || userDoc?.name || 'Member',
      email: profileDoc?.email || userDoc?.email || '',
      phone: profileDoc?.phone || userDoc?.phone || '',
      dialCode: userDoc?.dialCode || '+91',
      subscriptionTier: userDoc?.subscriptionTier || 'free',
      gender: profileDoc?.gender || '',
      age: profileDoc?.age ?? null,
      city: profileDoc?.city || '',
      state: profileDoc?.state || '',
      community: profileDoc?.religion || profileDoc?.community || '',
      verificationStatus: profileDoc?.verificationStatus || 'unverified',
      userSnapshot: safeUserSnapshot,
      profileSnapshot: profileDoc || null,
      deletedBy: 'self',
      reason: String(req.body?.reason || '').trim(),
      deletedAt: new Date(),
    });
  }

  const threads = await ChatThread.find({
    $or: [{ userId }, ...(profileId ? [{ profileId }] : [])],
  }).select('_id');
  const threadIds = threads.map((thread) => thread._id);
  await Promise.all([
    Message.deleteMany({ threadId: { $in: threadIds } }),
    ChatThread.deleteMany({ $or: [{ userId }, ...(profileId ? [{ profileId }] : [])] }),
    Interest.deleteMany({ $or: [{ userId }, ...(profileId ? [{ profileId }] : [])] }),
    Shortlist.deleteMany({ $or: [{ userId }, ...(profileId ? [{ profileId }] : [])] }),
    SkipBlock.deleteMany({ $or: [{ userId }, ...(profileId ? [{ profileId }] : [])] }),
    Notification.deleteMany({ $or: [{ userId }, ...(profileId ? [{ profileId }] : [])] }),
    ProfileView.deleteMany({ $or: [{ viewerUserId: userId }, ...(profileId ? [{ targetProfileId: profileId }] : [])] }),
    Payment.deleteMany({ userId }),
    Profile.deleteMany({
      $or: [
        { userId },
        ...(req.user.email ? [{ email: String(req.user.email).toLowerCase() }] : []),
      ],
    }),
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

  const [targetProfile, viewerProfile] = await Promise.all([
    Profile.findById(req.params.id).select('userId isDemoSeed').lean(),
    Profile.findOne({ userId: req.user._id }).select('_id fullName').lean(),
  ]);

  if (
    targetProfile &&
    !targetProfile.isDemoSeed &&
    targetProfile.userId &&
    String(targetProfile.userId) !== String(req.user._id) &&
    viewerProfile
  ) {
    const targetOwner = await User.findById(targetProfile.userId)
      .select('notificationPrefs')
      .lean();
    if (targetOwner?.notificationPrefs?.profileViews !== false) {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentNotif = await Notification.exists({
        userId: targetProfile.userId,
        type: 'profile_view',
        profileId: viewerProfile._id,
        createdAt: { $gte: oneDayAgo },
      });
      if (!recentNotif) {
        await Notification.create({
          userId: targetProfile.userId,
          type: 'profile_view',
          title: 'Profile Viewed',
          body: `${viewerProfile.fullName || 'A Laventra member'} viewed your profile.`,
          profileId: viewerProfile._id,
          read: false,
        }).catch(() => {});
      }
    }
  }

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
  const viewerProfiles = await Profile.find({ userId: { $in: viewerUserIds }, isDemoSeed: { $ne: true } });
  const privacyCtx = await loadPrivacyContext(viewerProfiles, req.user);
  const profileMap = new Map(viewerProfiles.map((p) => [String(p.userId), p]));

  const items = views
    .map((view) => {
      const profile = profileMap.get(String(view.viewerUserId));
      if (!profile) return null;
      return {
        ...serializeCandidate(profile, myProfile, getCandidateSerializationOptions(profile, privacyCtx)),
        viewedAt: view.updatedAt.toISOString(),
      };
    })
    .filter(Boolean);

  res.status(200).json({
    success: true,
    data: items,
    timestamp: new Date().toISOString(),
  });
});

const getRegistrationSteps = asyncHandler(async (_req, res) => {
  const heights = [];
  for (let f = 4; f <= 6; f += 1) {
    for (let i = 0; i <= 11; i += 1) {
      const total = f * 12 + i;
      if (total >= 54 && total <= 80) heights.push(`${f}'${i}"`);
    }
  }

  const steps = [
    {
      id: 'emailAuth',
      type: 'email_auth',
      title: 'Create your account',
      sub: 'Enter your name, email, mobile number, and password to register.',
      heroTitle: 'Find someone who truly gets you.',
      heroSub: 'Create your account in seconds with verified profiles and private matching.',
    },
    {
      id: 'createdBy',
      type: 'single',
      title: 'Who is creating this profile?',
      sub: 'We will personalize your experience accordingly.',
      heroTitle: 'Welcome to thelaventra.',
      heroSub: 'Tell us who this profile is being created for.',
      options: [
        ['👤', 'Myself', 'Self'],
        ['👦', 'Son', 'Son'],
        ['👧', 'Daughter', 'Daughter'],
        ['🧑', 'Brother', 'Brother'],
        ['👩', 'Sister', 'Sister'],
      ],
    },
    {
      id: 'name',
      type: 'fields',
      title: 'What is your name?',
      sub: 'This will be displayed on your profile.',
      heroTitle: 'Introduce yourself.',
      heroSub: 'Real names build trust and genuine connections.',
      fields: [
        { key: 'firstName', label: 'First Name', ph: 'Rahul', req: true },
        { key: 'lastName', label: 'Last Name', ph: 'Sharma', req: true },
      ],
    },
    {
      id: 'dob',
      type: 'dob',
      title: 'When is your birthday?',
      sub: 'Only your age will be visible on your profile. Minimum age 18.',
      heroTitle: 'Celebrate every milestone.',
      heroSub: 'Only your age is shown on your profile, never your exact birth date.',
    },
    {
      id: 'gender',
      type: 'single',
      title: 'Who are you?',
      sub: 'Select your gender.',
      heroTitle: 'A little about you.',
      heroSub: 'This helps us show your profile to the right people.',
      options: [
        ['👨', 'Man (Male)', 'Male'],
        ['👩', 'Woman (Female)', 'Female'],
      ],
    },
    {
      id: 'lookingFor',
      type: 'single',
      title: 'Who are you looking for?',
      sub: 'We will show matches based on your preference.',
      heroTitle: 'Who would you like to meet?',
      heroSub: 'We tailor your daily discovery feed to your preference.',
      options: [
        ['👩', 'Woman (Female)', 'Female'],
        ['👨', 'Man (Male)', 'Male'],
      ],
    },
    {
      id: 'relationshipGoal',
      type: 'relationship_goal',
      title: 'What are you looking for?',
      sub: 'Pick one. You can change it anytime.',
      heroTitle: 'Start with what you want.',
      heroSub: 'Saying it early helps you meet people who want the same thing.',
      skippable: true,
      showToggleKey: 'showRelationshipGoal',
      showToggleLabel: 'Show this on my profile',
      options: RELATIONSHIP_GOAL_OPTIONS,
    },
    {
      id: 'religion',
      type: 'chips',
      title: 'What is your religion?',
      sub: 'Helps us find the best compatible matches.',
      heroTitle: 'Share your faith & roots.',
      heroSub: 'Optional cultural alignment helps families connect faster.',
      options: ['Hindu', 'Muslim', 'Sikh', 'Christian', 'Jain', 'Buddhist', 'Other'],
    },
    {
      id: 'communityDetails',
      type: 'fields',
      title: 'Community & beliefs',
      sub: 'Optional details to help families find aligned matches.',
      heroTitle: 'Community & traditions.',
      heroSub: 'You can share your caste/community and Manglik preference.',
      skippable: true,
      fields: [
        { key: 'community', label: 'Community / Caste (Optional)', ph: 'e.g. Kayastha, Rajput, Agarwal, Khatri…', req: false },
        { key: 'manglik', label: 'Manglik (Optional)', type: 'select', ph: 'Select option', req: false, options: ['No', 'Yes', "Don't know"] },
      ],
    },
    {
      id: 'language',
      type: 'select',
      title: 'What is your mother tongue?',
      sub: 'Select your primary spoken language.',
      heroTitle: 'Language of home.',
      heroSub: 'Shared mother tongue often sparks instant comfort.',
      ph: 'Select language',
      options: [
        'Hindi', 'Bengali', 'Punjabi', 'Gujarati', 'Marathi', 'Tamil', 'Telugu',
        'Kannada', 'Malayalam', 'Urdu', 'Odia', 'Assamese', 'Rajasthani', 'Bhojpuri', 'Other',
      ],
    },
    {
      id: 'marital',
      type: 'single',
      title: 'What is your marital status?',
      sub: 'Be transparent for meaningful matches.',
      heroTitle: 'Your relationship status.',
      heroSub: 'Honesty upfront leads to stronger, lasting matches.',
      options: [
        ['💍', 'Never Married', 'Never Married'],
        ['💔', 'Divorced', 'Divorced'],
        ['🕊️', 'Widowed', 'Widowed'],
      ],
    },
    {
      id: 'height',
      type: 'select',
      title: 'What is your height?',
      sub: 'Select your height in feet and inches.',
      heroTitle: 'A quick detail.',
      heroSub: 'Helps complete your matrimonial & dating bio card.',
      ph: 'Select height',
      options: heights,
    },
    {
      id: 'education',
      type: 'select',
      title: 'Highest qualification',
      sub: 'Select your highest completed degree.',
      heroTitle: 'Your academic journey.',
      heroSub: 'Education is one of the top highlights families look for.',
      ph: 'Select qualification',
      options: [
        '10th / 12th', 'Diploma', 'Graduate (B.A/B.Sc/B.Com)', 'B.Tech / B.E.',
        'MBBS / BDS', 'Post Graduate (M.A/M.Sc/M.Com)', 'M.Tech / MBA', 'CA / CS', 'PhD', 'Other',
      ],
    },
    {
      id: 'work',
      type: 'fields',
      title: 'What do you do?',
      sub: 'Job, business, or profession.',
      heroTitle: 'Your career & work.',
      heroSub: 'Share what keeps you busy and your income bracket.',
      fields: [
        { key: 'profession', label: 'Profession', ph: 'Software Engineer, Doctor, Business…', req: true },
        {
          key: 'income',
          label: 'Annual Income',
          type: 'select',
          ph: 'Select income',
          req: false,
          options: ['Not earning', 'Up to ₹2 Lakh', '₹2–5 Lakh', '₹5–10 Lakh', '₹10–20 Lakh', '₹20–50 Lakh', '₹50 Lakh+'],
        },
      ],
    },
    {
      id: 'location',
      type: 'fields',
      title: 'Where do you live?',
      sub: 'Matches near your city will appear first.',
      heroTitle: 'Where life takes you.',
      heroSub: 'Connect with verified profiles in your city and state.',
      fields: [
        { key: 'city', label: 'City', ph: 'Jaipur, Bengaluru…', req: true },
        {
          key: 'state',
          label: 'State',
          type: 'select',
          ph: 'Select state',
          req: true,
          options: [
            'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
            'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
            'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana',
            'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other',
          ],
        },
      ],
    },
    {
      id: 'family',
      type: 'single',
      title: 'Family type',
      sub: 'Laventra is family-first — share your family setup.',
      heroTitle: 'Family comes first.',
      heroSub: 'Share whether you live in a nuclear or joint family.',
      options: [
        ['🏡', 'Nuclear Family', 'Nuclear Family'],
        ['🏘️', 'Joint Family', 'Joint Family'],
      ],
    },
    {
      id: 'familyValues',
      type: 'single',
      title: 'Family values',
      sub: 'What best describes your family outlook?',
      heroTitle: 'Values that align.',
      heroSub: 'Find someone whose family mindset complements yours.',
      options: [
        ['🪔', 'Traditional', 'Traditional'],
        ['⚖️', 'Moderate', 'Moderate'],
        ['🌿', 'Liberal', 'Liberal'],
      ],
    },
    {
      id: 'familyBackground',
      type: 'fields',
      title: 'Family background',
      sub: 'Share your family status and siblings.',
      heroTitle: 'Your family circle.',
      heroSub: 'Help prospective matches know your family background.',
      fields: [
        { key: 'familyStatus', label: 'Family Status', type: 'select', ph: 'Select family status', req: true, options: ['Middle Class', 'Upper Middle', 'Affluent'] },
        { key: 'siblings', label: 'Siblings (Optional)', ph: 'e.g. 1 Brother, 1 Sister', req: false },
      ],
    },
    {
      id: 'lifestyle',
      type: 'fields',
      title: 'Diet & lifestyle habits',
      sub: 'Helps match daily habits and family values.',
      heroTitle: 'Daily habits & lifestyle.',
      heroSub: 'Small daily choices make living together effortless.',
      fields: [
        { key: 'diet', label: 'Dietary Preference', type: 'select', ph: 'Select diet', req: true, options: ['Vegetarian', 'Non-Vegetarian', 'Eggetarian', 'Jain'] },
        { key: 'smoking', label: 'Smoking', type: 'select', ph: 'Select option', req: true, options: ['No', 'Occasionally', 'Yes'] },
        { key: 'drinking', label: 'Drinking', type: 'select', ph: 'Select option', req: true, options: ['No', 'Occasionally', 'Yes'] },
      ],
    },
    {
      id: 'interests',
      type: 'multi',
      title: 'Your hobbies & interests',
      sub: 'Select at least 3 (up to 5).',
      heroTitle: 'What lights up your weekends?',
      heroSub: 'Pick a few things you love doing so matches have great conversation starters.',
      min: 3,
      max: 5,
      options: [
        '🎵 Music', '🍳 Cooking', '✈️ Travel', '📚 Reading', '🎬 Movies', '🏏 Cricket',
        '🧘 Yoga', '🎨 Art', '💃 Dance', '🌱 Gardening', '📷 Photography', '🙏 Spirituality',
        '🎮 Gaming', '🏋️ Fitness', '🐶 Pets', '✍️ Writing',
      ],
    },
    {
      id: 'photos',
      type: 'photos',
      title: 'Add your photos',
      sub: 'At least 2 photos. First photo will be your main profile photo.',
      heroTitle: 'Put your best smile forward.',
      heroSub: 'Profiles with clear, recent photos receive up to 4x more genuine matches.',
      min: 2,
      max: 6,
    },
    {
      id: 'bio',
      type: 'textarea',
      title: 'Write about yourself',
      sub: 'Share your thoughts, family values, and partner expectations.',
      heroTitle: 'Finish with your story.',
      heroSub: 'A warm, honest bio makes all the difference when someone views your profile.',
      min: 30,
      max: 400,
      ph: 'I am a family-oriented person looking for...',
    },
  ];
  res.status(200).json({
    success: true,
    data: steps,
    timestamp: new Date().toISOString(),
  });
});

const updateMyLocation = asyncHandler(async (req, res) => {
  const { lat, lng, city, state, country, locationVisible } = req.body || {};
  const setFields = {};

  if (lat !== undefined && lng !== undefined) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (
      !Number.isFinite(numLat) ||
      !Number.isFinite(numLng) ||
      numLat < -90 ||
      numLat > 90 ||
      numLng < -180 ||
      numLng > 180 ||
      (numLat === 0 && numLng === 0)
    ) {
      throw new ApiError(400, 'INVALID_COORDINATES', 'Valid non-zero latitude and longitude are required');
    }
    setFields.location = { type: 'Point', coordinates: [numLng, numLat] };
    setFields.locationUpdatedAt = new Date();
  }

  if (typeof city === 'string' && city.trim()) setFields.city = city.trim().slice(0, 80);
  if (typeof state === 'string' && state.trim()) setFields.state = state.trim().slice(0, 80);
  if (typeof country === 'string' && country.trim()) setFields.country = country.trim().slice(0, 80);
  if (typeof locationVisible === 'boolean') setFields.locationVisible = locationVisible;

  if (Object.keys(setFields).length === 0) {
    throw new ApiError(400, 'NO_LOCATION_DATA', 'Provide coordinates, city, or locationVisible flag');
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: setFields },
    { new: true },
  ).select('city state country locationVisible locationUpdatedAt');

  if (!profile) {
    throw new ApiError(404, 'PROFILE_NOT_FOUND', 'Complete your profile before updating location');
  }

  res.status(200).json({
    success: true,
    data: {
      city: profile.city,
      state: profile.state,
      country: profile.country,
      locationVisible: profile.locationVisible !== false,
      locationUpdatedAt: profile.locationUpdatedAt ? profile.locationUpdatedAt.toISOString() : null,
      hasCoordinates: Boolean(setFields.location || profile.locationUpdatedAt),
    },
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
  updateMyLocation,
  deleteMyAccount,
  recordProfileView,
  getProfileViews,
};
