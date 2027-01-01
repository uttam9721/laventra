import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { ENV } from '@/constants/env';
import { authService } from '@/services/auth.service';
import { chatService } from '@/services/chat.service';
import { matchService } from '@/services/match.service';
import { notificationService } from '@/services/notification.service';
import { profileService } from '@/services/profile.service';
import { subscriptionService } from '@/services/subscription.service';
import { STORAGE_KEYS } from '@/utils/storage';

export const DEFAULT_USER_PROFILE = {
  id: 'me_demo',
  profileFor: 'Self',
  fullName: '',
  gender: 'Male',
  dob: '',
  height: '5\'8"',
  city: '',
  state: '',
  maritalStatus: 'Never married',
  relationshipGoal: '',
  showRelationshipGoal: true,
  religion: 'Hindu',
  community: '',
  motherTongue: 'Hindi',
  manglik: 'No',
  education: 'Graduate (B.Tech / B.Com / B.A. / B.Sc)',
  profession: '',
  annualIncome: '₹10–20 LPA',
  familyType: 'Nuclear',
  familyStatus: 'Upper Middle',
  siblings: '1 Sibling',
  diet: 'Vegetarian',
  smoking: 'No',
  drinking: 'No',
  hobbies: ['Travel', 'Music'],
  aboutMe: '',
  partnerAgeMin: 22,
  partnerAgeMax: 30,
  partnerReligion: 'Any',
  partnerCity: '',
  partnerEducation: 'Graduate',
  photos: [],
  liveSelfiePhoto: '',
  liveSelfieFilter: 'Natural',
  verificationStatus: 'unverified',
  consentAccepted: false,
  onboardingCompleted: false,
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_SEARCH_FILTERS = {
  query: '',
  city: '',
  religion: 'All',
  community: '',
  ageMin: 20,
  ageMax: 38,
  heightMinInches: 56,
  heightMaxInches: 76,
  education: '',
  profession: '',
  maritalStatus: 'All',
  verifiedOnly: false,
};

export const DEFAULT_PRIVACY = {
  profileVisible: true,
  photoPrivacy: 'everyone',
  hidePhoneNumber: true,
};

export const DEFAULT_NOTIF_PREFS = {
  pushEnabled: true,
  newInterests: true,
  acceptedInterests: true,
  messages: true,
  profileViews: true,
};

const persistState = async (state) => {
  try {
    const payload = {
      userProfile: state.userProfile,
      registrationStep: state.registrationStep,
      shortlistedIds: state.shortlistedIds,
      skippedIds: state.skippedIds,
      blockedIds: state.blockedIds,
      reportedIds: state.reportedIds,
      interests: state.interests,
      chatThreads: state.chatThreads,
      notifications: state.notifications,
      subscription: state.subscription,
      privacy: state.privacy,
      notificationPrefs: state.notificationPrefs,
      themePreference: state.themePreference,
    };
    await AsyncStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
};

function inferNextRegistrationStep(profile) {
  if (!profile || profile.onboardingCompleted) return 0;
  const hasStep0 = Boolean(profile.fullName && profile.dob && profile.height && profile.city && profile.maritalStatus);
  if (!hasStep0) return 0;
  const hasStep2 = Boolean(profile.religion && profile.community && profile.motherTongue && profile.manglik);
  if (!profile.relationshipGoal && !hasStep2) return 1;
  if (!hasStep2) return 2;
  const hasStep3 = Boolean(profile.education && profile.profession && profile.annualIncome);
  if (!hasStep3) return 3;
  const hasStep4 = Boolean(profile.familyType && profile.familyStatus && profile.siblings);
  if (!hasStep4) return 4;
  const hasStep5 = Boolean(
    profile.diet &&
      profile.smoking &&
      profile.drinking &&
      Array.isArray(profile.hobbies) &&
      profile.hobbies.length > 0 &&
      String(profile.aboutMe || '').trim().length >= 15,
  );
  if (!hasStep5) return 5;
  const hasStep6 = Boolean(
    profile.partnerAgeMin &&
      profile.partnerAgeMax &&
      profile.partnerReligion &&
      profile.partnerEducation,
  );
  if (!hasStep6) return 6;
  return 7;
}

export const useAppStore = create((set, get) => ({
  isHydrated: false,
  session: null,
  pendingPhone: '',
  pendingDialCode: '+91',
  isEditingFromProfile: false,
  searchFilters: DEFAULT_SEARCH_FILTERS,
  toastMessage: null,
  remoteCandidates: [],
  userProfile: DEFAULT_USER_PROFILE,
  registrationStep: 0,
  shortlistedIds: [],
  skippedIds: [],
  blockedIds: [],
  reportedIds: [],
  interests: [],
  chatThreads: [],
  notifications: [],
  subscription: {
    currentTier: 'free',
    isDemoPlan: false,
  },
  privacy: DEFAULT_PRIVACY,
  notificationPrefs: DEFAULT_NOTIF_PREFS,
  themePreference: 'light',

  hydrate: async () => {
    try {
      const [session, raw] = await Promise.all([
        authService.restoreSession(),
        AsyncStorage.getItem(STORAGE_KEYS.APP_STATE),
      ]);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          session,
          userProfile: { ...DEFAULT_USER_PROFILE, ...(parsed.userProfile ?? {}) },
          registrationStep: parsed.registrationStep ?? 0,
          shortlistedIds: parsed.shortlistedIds ?? [],
          skippedIds: parsed.skippedIds ?? [],
          blockedIds: parsed.blockedIds ?? [],
          reportedIds: parsed.reportedIds ?? [],
          interests: parsed.interests ?? [],
          chatThreads: parsed.chatThreads ?? [],
          notifications: parsed.notifications ?? [],
          subscription: parsed.subscription ?? { currentTier: 'free', isDemoPlan: false },
          privacy: { ...DEFAULT_PRIVACY, ...(parsed.privacy ?? {}) },
          notificationPrefs: {
            ...DEFAULT_NOTIF_PREFS,
            ...(parsed.notificationPrefs ?? {}),
          },
          themePreference: parsed.themePreference ?? 'light',
          isHydrated: true,
        });
      } else {
        set({ session, isHydrated: true });
      }

      if (session && !ENV.USE_MOCK_API) {
        get().syncWithServer();
      }
    } catch {
      set({ isHydrated: true });
    }
  },

  syncWithServer: async () => {
    if (ENV.USE_MOCK_API) return;
    try {
      const [meRes, discoverRes, shortRes, intRes, chatsRes, notifRes] = await Promise.all([
        authService.fetchMe(),
        matchService.fetchDiscoverFeedRemote(),
        matchService.fetchShortlistRemote(),
        matchService.fetchInterestsRemote(),
        chatService.fetchThreads(),
        notificationService.fetchNotifications([]),
      ]);

      const patch = {};
      if (meRes?.success && meRes.data?.profile) {
        const p = meRes.data.profile;
        const origin = String(ENV.API_BASE_URL || '').replace(/\/api\/v1\/?$/, '');
        const normalizedPhotos = Array.from(
          new Set(
            [
              ...(Array.isArray(p.photos) ? p.photos : []),
              ...(Array.isArray(p.profileImages)
                ? p.profileImages.map((img) => img?.url || img)
                : []),
              ...(p.profileImage ? [p.profileImage] : []),
            ]
              .map((item) => (typeof item === 'string' ? item : item?.url))
              .filter(Boolean)
              .map((u) => {
                let s = String(u).trim();
                if (s.startsWith('/') && origin) s = `${origin}${s}`;
                if (s.startsWith('http://') && !/^http:\/\/(127\.0\.0\.1|localhost|10\.|192\.168\.)/i.test(s)) {
                  s = s.replace(/^http:\/\//i, 'https://');
                }
                return s;
              }),
          ),
        );
        patch.userProfile = {
          ...DEFAULT_USER_PROFILE,
          ...p,
          photos: normalizedPhotos.length > 0 ? normalizedPhotos : (p.photos || []),
        };
      }
      if (meRes?.success && meRes.data?.user) {
        if (meRes.data.user.privacy) patch.privacy = meRes.data.user.privacy;
        if (meRes.data.user.notificationPrefs) {
          patch.notificationPrefs = meRes.data.user.notificationPrefs;
        }
        if (meRes.data.user.themePreference) {
          patch.themePreference = meRes.data.user.themePreference;
        }
        if (meRes.data.user.subscriptionTier || meRes.data.user.subscription) {
          const rawT = String(meRes.data.user.subscription?.tier || meRes.data.user.subscriptionTier || 'free').toLowerCase();
          const normT = rawT === 'silver' ? 'basic' : rawT === 'platinum' ? 'premium' : rawT;
          patch.subscription = {
            ...(meRes.data.user.subscription || {}),
            currentTier: normT,
            isDemoPlan: Boolean(meRes.data.user.subscriptionTier && normT !== 'free'),
          };
        }
      }
      if (discoverRes?.success && Array.isArray(discoverRes.data)) {
        patch.remoteCandidates = discoverRes.data;
      }
      if (shortRes?.success && shortRes.data?.ids) {
        patch.shortlistedIds = shortRes.data.ids;
        if (Array.isArray(shortRes.data.profiles)) {
          const existing = patch.remoteCandidates || get().remoteCandidates;
          const map = new Map(existing.map((p) => [p.id, p]));
          shortRes.data.profiles.forEach((p) => map.set(p.id, p));
          patch.remoteCandidates = Array.from(map.values());
        }
      }
      if (intRes?.success && Array.isArray(intRes.data)) {
        patch.interests = intRes.data;
      }
      if (chatsRes?.success && Array.isArray(chatsRes.data)) {
        patch.chatThreads = chatsRes.data;
      }
      if (notifRes?.success && Array.isArray(notifRes.data)) {
        patch.notifications = notifRes.data;
      }

      if (Object.keys(patch).length > 0) {
        set(patch);
        persistState(get());
      }
    } catch {
      // Offline / unreachable server falls back to cached AsyncStorage data
    }
  },

  applyAuthLoginPayload: async (data) => {
    const patch = {
      session: data.session,
    };
    if (data.profile) {
      const mergedProfile = { ...DEFAULT_USER_PROFILE, ...data.profile };
      patch.userProfile = mergedProfile;
      if (mergedProfile.onboardingCompleted) {
        patch.registrationStep = 0;
      } else {
        const savedStep = Number(data.profile.registrationStep || 0);
        const inferredStep = inferNextRegistrationStep(mergedProfile);
        patch.registrationStep = Math.max(0, Math.min(7, Math.max(savedStep, inferredStep)));
      }
    }
    if (data.settings) {
      if (data.settings.privacy) patch.privacy = data.settings.privacy;
      if (data.settings.notificationPrefs) {
        patch.notificationPrefs = data.settings.notificationPrefs;
      }
      if (data.settings.themePreference) {
        patch.themePreference = data.settings.themePreference;
      }
      if (data.settings.subscriptionTier) {
        patch.subscription = {
          currentTier: data.settings.subscriptionTier,
          isDemoPlan: true,
        };
      }
    }
    set(patch);
    await persistState(get());
    if (!ENV.USE_MOCK_API) {
      get().syncWithServer();
    }
  },

  setPendingPhone: (dialCode, phone) => {
    set({ pendingDialCode: dialCode, pendingPhone: phone });
  },

  setSession: (session) => {
    set({ session });
  },

  setRegistrationStep: (step) => {
    set({ registrationStep: Math.max(0, Math.min(7, step)) });
    persistState(get());
  },

  setIsEditingFromProfile: (editing) => {
    set({ isEditingFromProfile: editing });
  },

  updateUserProfile: async (partial) => {
    const next = {
      ...get().userProfile,
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    set({ userProfile: next });
    const res = await profileService.saveProfile(next);
    if (res?.success && res.data && !ENV.USE_MOCK_API) {
      set({ userProfile: { ...next, ...res.data } });
    }
    await persistState(get());
  },

  completeRegistration: async () => {
    const next = {
      ...get().userProfile,
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    set({ userProfile: next, isEditingFromProfile: false, registrationStep: 0 });
    await profileService.saveProfile(next);
    await persistState(get());
    if (!ENV.USE_MOCK_API) {
      get().syncWithServer();
    }
  },

  toggleShortlist: (profileId) => {
    const current = get().shortlistedIds;
    const exists = current.includes(profileId);
    const updated = exists
      ? current.filter((id) => id !== profileId)
      : [profileId, ...current];
    set({
      shortlistedIds: updated,
      toastMessage: exists ? 'Removed from Shortlist' : 'Added to Shortlist ♥',
    });
    persistState(get());
    matchService.toggleShortlistRemote(profileId).catch(() => {});
  },

  skipProfile: (profileId) => {
    const current = get().skippedIds;
    if (current.includes(profileId)) return;
    set({
      skippedIds: [...current, profileId],
      toastMessage: 'Profile skipped for today',
    });
    persistState(get());
    matchService.skipProfileRemote(profileId).catch(() => {});
  },

  resetSkipped: () => {
    set({ skippedIds: [], toastMessage: 'Skipped profiles restored' });
    persistState(get());
    matchService.resetSkippedRemote().catch(() => {});
  },

  blockProfile: (profileId) => {
    const current = get().blockedIds;
    if (current.includes(profileId)) return;
    set({
      blockedIds: [...current, profileId],
      shortlistedIds: get().shortlistedIds.filter((id) => id !== profileId),
      toastMessage: 'Profile blocked and hidden from your feed',
    });
    persistState(get());
    matchService.blockProfileRemote(profileId).catch(() => {});
  },

  unblockProfile: (profileId) => {
    set({
      blockedIds: get().blockedIds.filter((id) => id !== profileId),
      toastMessage: 'Profile unblocked',
    });
    persistState(get());
    matchService.unblockProfileRemote(profileId).catch(() => {});
  },

  reportProfile: (profileId, reason) => {
    const current = get().reportedIds;
    set({
      reportedIds: current.includes(profileId) ? current : [...current, profileId],
      toastMessage: `Report submitted (${reason}). Our safety team reviews all reports.`,
    });
    persistState(get());
    matchService.reportProfileRemote(profileId, reason).catch(() => {});
  },

  sendInterest: (profileId, note) => {
    const existing = get().interests.find(
      (item) => item.profileId === profileId && item.direction === 'sent',
    );
    if (existing) {
      set({ toastMessage: 'Interest already sent to this profile' });
      return { ok: true };
    }
    const rawT = String(get().subscription?.currentTier || 'free').toLowerCase();
    const tier = rawT === 'silver' ? 'basic' : rawT === 'platinum' ? 'premium' : rawT;
    const dailyLimit = tier === 'free' ? 20 : Infinity;
    if (Number.isFinite(dailyLimit)) {
      const dayStart = new Date();
      dayStart.setUTCHours(0, 0, 0, 0);
      const usedToday = get().interests.filter(
        (item) => item.direction === 'sent' && item.createdAt && new Date(item.createdAt) >= dayStart,
      ).length;
      if (usedToday >= dailyLimit) {
        set({
          toastMessage: `Your Free plan allows ${dailyLimit} Likes/day. Upgrade to Basic (₹49) for Unlimited Likes.`,
        });
        return { upgradeRequired: true, requiredPlan: 'basic' };
      }
    }
    const now = new Date().toISOString();
    const reverseReceived = get().interests.find(
      (item) =>
        item.profileId === profileId &&
        item.direction === 'received' &&
        item.status !== 'declined',
    );
    const isLocalMatch = Boolean(reverseReceived);
    const newInterest = {
      id: `int_sent_${profileId}_${Date.now()}`,
      profileId,
      direction: 'sent',
      status: isLocalMatch ? 'accepted' : 'pending',
      note,
      createdAt: now,
      updatedAt: now,
    };
    const updatedInterests = [
      newInterest,
      ...get().interests.map((item) =>
        reverseReceived && item.id === reverseReceived.id
          ? { ...item, status: 'accepted', updatedAt: now }
          : item,
      ),
    ];
    set({
      interests: updatedInterests,
      toastMessage: isLocalMatch
        ? "It's a Match! You both liked each other."
        : 'Interest sent! Waiting for their response.',
    });
    if (isLocalMatch) {
      get().ensureChatThread(profileId);
    }
    persistState(get());
    matchService.sendInterestRemote(profileId, note).then((res) => {
      if (res?.success && res.data?.id && !ENV.USE_MOCK_API) {
        const isRemoteMatch = Boolean(res.data.isMatch || res.data.status === 'accepted');
        set({
          interests: get().interests.map((item) =>
            item.id === newInterest.id
              ? res.data
              : isRemoteMatch && item.profileId === profileId
                ? { ...item, status: 'accepted' }
                : item,
          ),
          ...(isRemoteMatch
            ? { toastMessage: "It's a Match! You both liked each other." }
            : {}),
        });
        if (isRemoteMatch) {
          get().syncWithServer();
        }
        persistState(get());
      } else if (res && res.success === false && res.error?.message) {
        set({ toastMessage: res.error.message });
      }
    }).catch(() => {});
    return { ok: true };
  },

  sendSuperLike: (profileId, note) => {
    const rawT = String(get().subscription?.currentTier || 'free').toLowerCase();
    const tier = rawT === 'silver' ? 'basic' : rawT === 'platinum' ? 'premium' : rawT;
    if (tier === 'free') {
      set({ toastMessage: 'Super Like requires Basic, Gold, or Premium membership.' });
      return { upgradeRequired: true, requiredPlan: 'basic' };
    }
    const superLimit = tier === 'basic' ? 5 : tier === 'gold' ? 20 : 50;
    const superUsed = get().subscription?.usage?.superLikes?.used;
    if (typeof superUsed === 'number' && superUsed >= superLimit) {
      set({
        toastMessage: `Monthly limit of ${superLimit} Super Likes reached on ${tier} plan.`,
      });
      return { upgradeRequired: true, requiredPlan: tier === 'basic' ? 'gold' : 'premium' };
    }

    const currentShortlist = get().shortlistedIds;
    if (!currentShortlist.includes(profileId)) {
      set({ shortlistedIds: [...currentShortlist, profileId] });
    }

    const now = new Date().toISOString();
    const existing = get().interests.find(
      (item) => item.profileId === profileId && item.direction === 'sent',
    );
    if (existing) {
      set({
        interests: get().interests.map((item) =>
          item.id === existing.id ? { ...item, isSuperLike: true, updatedAt: now } : item,
        ),
        toastMessage: '★ Super Like sent!',
      });
    } else {
      const newSuper = {
        id: `int_super_${profileId}_${Date.now()}`,
        profileId,
        direction: 'sent',
        status: 'pending',
        isSuperLike: true,
        note,
        createdAt: now,
        updatedAt: now,
      };
      set({
        interests: [newSuper, ...get().interests],
        toastMessage: '★ Super Like sent!',
      });
    }
    persistState(get());
    matchService.sendSuperLikeRemote(profileId, note).then((res) => {
      if (res?.success && res.data?.id && !ENV.USE_MOCK_API) {
        get().syncWithServer();
      } else if (res && res.success === false && res.error?.message) {
        set({ toastMessage: res.error.message });
      }
    }).catch(() => {});
    return { ok: true };
  },

  respondToInterest: (interestId, action) => {
    const now = new Date().toISOString();
    const target = get().interests.find((i) => i.id === interestId);
    if (!target) return;
    const updatedInterests = get().interests.map((item) =>
      item.id === interestId
        ? {
            ...item,
            status: action === 'accept' ? 'accepted' : 'declined',
            updatedAt: now,
          }
        : item,
    );
    let updatedThreads = get().chatThreads;
    let updatedNotifs = get().notifications;
    if (action === 'accept') {
      const existingThread = updatedThreads.find(
        (t) => t.profileId === target.profileId,
      );
      if (!existingThread) {
        const threadId = `thread_${target.profileId}`;
        updatedThreads = [
          {
            id: threadId,
            profileId: target.profileId,
            unreadCount: 1,
            updatedAt: now,
            messages: [
              {
                id: `welcome_${Date.now()}`,
                threadId,
                sender: 'them',
                text: 'Hello! Thank you for accepting my interest. Would love to connect with you and your family.',
                createdAt: now,
                read: false,
              },
            ],
          },
          ...updatedThreads,
        ];
      }
      updatedNotifs = [
        {
          id: `notif_acc_${Date.now()}`,
          type: 'accepted_interest',
          title: 'Interest Accepted',
          body: 'You accepted an interest! Your conversation thread is now open in Inbox.',
          profileId: target.profileId,
          read: false,
          createdAt: now,
        },
        ...updatedNotifs,
      ];
      if (get().notificationPrefs.pushEnabled && get().notificationPrefs.acceptedInterests) {
        notificationService.scheduleDemoLocalNotification(
          'thelaventra Match Connected',
          'You can now message each other in Inbox.',
        );
      }
    }
    set({
      interests: updatedInterests,
      chatThreads: updatedThreads,
      notifications: updatedNotifs,
      toastMessage:
        action === 'accept'
          ? 'Interest accepted! Conversation started in Inbox.'
          : 'Interest declined.',
    });
    persistState(get());
    matchService.respondInterestRemote(interestId, action).catch(() => {});
  },

  ensureChatThread: (profileId) => {
    const existing = get().chatThreads.find((t) => t.profileId === profileId);
    if (existing) return existing.id;
    const now = new Date().toISOString();
    const threadId = `thread_${profileId}`;
    const newThread = {
      id: threadId,
      profileId,
      unreadCount: 0,
      updatedAt: now,
      messages: [
        {
          id: `intro_${Date.now()}`,
          threadId,
          sender: 'them',
          text: 'Hello! Glad to connect on thelaventra. Feel free to start the conversation.',
          createdAt: now,
          read: true,
        },
      ],
    };
    set({ chatThreads: [newThread, ...get().chatThreads] });
    persistState(get());
    return threadId;
  },

  sendMessage: async (profileId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const threadId = get().ensureChatThread(profileId);
    const res = await chatService.sendMessage({
      threadId,
      profileId,
      text: trimmed,
    });
    if (!res?.success) return;
    const updatedThreads = get().chatThreads.map((thread) =>
      thread.id === threadId
        ? {
            ...thread,
            messages: [...thread.messages, res.data],
            updatedAt: res.data.createdAt,
            unreadCount: 0,
          }
        : thread,
    );
    set({ chatThreads: updatedThreads });
    persistState(get());

    if (ENV.USE_MOCK_API) {
      const replyCount =
        updatedThreads.find((t) => t.id === threadId)?.messages.length ?? 0;
      setTimeout(() => {
        const currentThread = get().chatThreads.find((t) => t.id === threadId);
        if (!currentThread) return;
        const reply = chatService.createDemoAutoReply(threadId, replyCount);
        set({
          chatThreads: get().chatThreads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  messages: [...t.messages, reply],
                  updatedAt: reply.createdAt,
                }
              : t,
          ),
        });
        persistState(get());
      }, 1100);
    } else {
      setTimeout(() => {
        chatService.fetchThreads().then((threadsRes) => {
          if (threadsRes?.success && Array.isArray(threadsRes.data)) {
            set({ chatThreads: threadsRes.data });
            persistState(get());
          }
        }).catch(() => {});
      }, 1400);
    }
  },

  editMessage: async (profileId, messageId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return false;
    const prevThreads = get().chatThreads;
    const now = new Date().toISOString();
    set({
      chatThreads: prevThreads.map((t) =>
        t.profileId === profileId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId ? { ...m, text: trimmed, edited: true, editedAt: now } : m,
              ),
            }
          : t,
      ),
    });
    persistState(get());
    try {
      const res = await chatService.editMessage({ profileId, messageId, text: trimmed });
      if (!res?.success) {
        set({ chatThreads: prevThreads });
        persistState(get());
        return false;
      }
      return true;
    } catch {
      set({ chatThreads: prevThreads });
      persistState(get());
      return false;
    }
  },

  clearChat: async (profileId) => {
    const prevThreads = get().chatThreads;
    set({
      chatThreads: prevThreads.map((t) =>
        t.profileId === profileId ? { ...t, messages: [], unreadCount: 0 } : t,
      ),
    });
    persistState(get());
    try {
      const res = await chatService.clearThread(profileId);
      if (!res?.success) {
        set({ chatThreads: prevThreads });
        persistState(get());
        return false;
      }
      return true;
    } catch {
      set({ chatThreads: prevThreads });
      persistState(get());
      return false;
    }
  },

  deleteMessage: async (profileId, messageId, scope = 'everyone') => {
    const prevThreads = get().chatThreads;
    const now = new Date().toISOString();
    set({
      chatThreads: prevThreads.map((t) =>
        t.profileId === profileId
          ? {
              ...t,
              messages:
                scope === 'me'
                  ? t.messages.filter((m) => m.id !== messageId)
                  : t.messages.map((m) =>
                      m.id === messageId
                        ? {
                            ...m,
                            deleted: true,
                            deletedAt: now,
                            edited: false,
                            text: 'This message was deleted',
                          }
                        : m,
                    ),
            }
          : t,
      ),
    });
    persistState(get());
    try {
      const res = await chatService.deleteMessage({ profileId, messageId, scope });
      if (!res?.success) {
        set({ chatThreads: prevThreads });
        persistState(get());
        return false;
      }
      return true;
    } catch {
      set({ chatThreads: prevThreads });
      persistState(get());
      return false;
    }
  },

  markThreadRead: (threadId) => {
    const target = get().chatThreads.find((t) => t.id === threadId);
    set({
      chatThreads: get().chatThreads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unreadCount: 0,
              messages: t.messages.map((m) => ({ ...m, read: true })),
            }
          : t,
      ),
    });
    persistState(get());
    if (target?.profileId) {
      chatService.markThreadRead(target.profileId).catch(() => {});
    }
  },

  markNotificationRead: (id) => {
    set({
      notifications: get().notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    });
    persistState(get());
    notificationService.markReadRemote(id).catch(() => {});
  },

  markAllNotificationsRead: () => {
    set({
      notifications: get().notifications.map((n) => ({ ...n, read: true })),
    });
    persistState(get());
    notificationService.markAllReadRemote().catch(() => {});
  },

  clearNotifications: () => {
    set({
      notifications: [],
      toastMessage: 'All notifications cleared',
    });
    persistState(get());
    notificationService.clearAllRemote().catch(() => {});
  },

  setSearchFilters: (partial) => {
    set({ searchFilters: { ...get().searchFilters, ...partial } });
  },

  resetSearchFilters: () => {
    set({ searchFilters: DEFAULT_SEARCH_FILTERS });
  },

  selectMembershipPlan: (tier) => {
    set({
      subscription: {
        currentTier: tier,
        activatedAt: new Date().toISOString(),
        isDemoPlan: true,
      },
      toastMessage: `${tier.charAt(0).toUpperCase() + tier.slice(1)} membership selected`,
    });
    persistState(get());
    subscriptionService.selectDemoPlan(tier).catch(() => {});
  },

  cancelMembership: async () => {
    const result = await subscriptionService.cancel();
    if (!result?.success) {
      throw new Error(result?.error?.message || 'Unable to cancel membership.');
    }
    set({
      subscription: {
        currentTier: 'free',
        canceledAt: result.data?.canceledAt || new Date().toISOString(),
        isDemoPlan: false,
      },
      toastMessage: result.message || 'Membership cancelled. Your plan is now Free.',
    });
    persistState(get());
    return result;
  },

  updatePrivacy: (partial) => {
    const next = { ...get().privacy, ...partial };
    set({ privacy: next });
    persistState(get());
    profileService.updateSettings({ privacy: next }).catch(() => {});
  },

  updateNotificationPrefs: (partial) => {
    const next = { ...get().notificationPrefs, ...partial };
    set({ notificationPrefs: next });
    persistState(get());
    profileService.updateSettings({ notificationPrefs: next }).catch(() => {});
  },

  setThemePreference: (pref) => {
    set({ themePreference: pref });
    persistState(get());
    profileService.updateSettings({ themePreference: pref }).catch(() => {});
  },

  showToast: (msg) => {
    set({ toastMessage: msg });
  },

  clearToast: () => {
    set({ toastMessage: null });
  },

  logout: async () => {
    await notificationService.removeAndroidFcmToken().catch(() => {});
    await authService.logout();
    set({
      session: null,
      pendingPhone: '',
      toastMessage: 'Logged out safely',
    });
  },

  deleteDemoAccount: async () => {
    await profileService.deleteAccount().catch(() => {});
    await authService.logout();
    await AsyncStorage.removeItem(STORAGE_KEYS.APP_STATE);
    set({
      session: null,
      pendingPhone: '',
      remoteCandidates: [],
      userProfile: DEFAULT_USER_PROFILE,
      registrationStep: 0,
      shortlistedIds: [],
      skippedIds: [],
      blockedIds: [],
      reportedIds: [],
      interests: [],
      chatThreads: [],
      notifications: [],
      subscription: { currentTier: 'free', isDemoPlan: false },
      privacy: DEFAULT_PRIVACY,
      notificationPrefs: DEFAULT_NOTIF_PREFS,
      searchFilters: DEFAULT_SEARCH_FILTERS,
      toastMessage: 'Account and data deleted',
    });
  },
}));
