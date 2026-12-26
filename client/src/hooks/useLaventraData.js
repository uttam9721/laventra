import { useEffect } from 'react';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSocket } from '../api/socket';
import {
  authApi,
  profilesApi,
  matchesApi,
  interestsApi,
  chatsApi,
  subscriptionsApi,
} from '../api';
import { useAuth } from '../context/AuthContext';
import { IMG_PINK } from '../data/laventraData';

export function normalizeProfile(p = {}) {
  const id = p.id || p._id || p.profileId || '';
  const rawPhoto =
    p.photo ||
    (Array.isArray(p.photos) && p.photos.length > 0
      ? typeof p.photos[0] === 'string'
        ? p.photos[0]
        : p.photos[0]?.url
      : null) ||
    p.avatar ||
    IMG_PINK;

  return {
    ...p,
    id,
    name: p.name || p.fullName || 'Member',
    age: p.age || 25,
    city: p.city || p.location?.city || 'India',
    state: p.state || p.location?.state || '',
    height: p.height || "5'5\"",
    profession: p.profession || p.occupation || 'Professional',
    org: p.org || p.organization || p.companyOrUnit || p.company || '—',
    education: p.education || p.highestQualification || 'Graduate',
    income: p.income || p.annualIncome || '—',
    religion: p.religion || 'Hindu',
    community: p.community || p.caste || '—',
    motherTongue: p.motherTongue || 'Hindi',
    manglik: p.manglik || 'No',
    maritalStatus: p.maritalStatus || 'Never married',
    profileFor: p.profileFor || p.profileCreatedFor || p.createdFor || 'Self',
    familyType: p.familyType || 'Nuclear',
    familyStatus: p.familyStatus || 'Middle Class',
    siblings: p.siblings || '—',
    diet: p.diet || 'Vegetarian',
    smoking: p.smoking || 'No',
    drinking: p.drinking || 'No',
    hobbies: Array.isArray(p.hobbies)
      ? p.hobbies.join(', ')
      : p.hobbies || 'Reading, Music',
    bio: p.bio || p.about || p.aboutMe || 'Verified Laventra member.',
    match: p.match ?? p.matchScore ?? p.matchPercentage ?? 85,
    online: Boolean(p.online ?? p.isOnline),
    lastActive: p.lastActive || (p.online ? 'Online now' : 'Recently active'),
    photo: rawPhoto,
    liked: Boolean(p.liked ?? p.isShortlisted),
    status: p.status || p.interestStatus || 'none',
  };
}

function extractArray(res, keys = []) {
  if (Array.isArray(res)) return res;
  for (const k of keys) {
    if (Array.isArray(res?.[k])) return res[k];
    if (Array.isArray(res?.data?.[k])) return res.data[k];
  }
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export function useProfilesQuery() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();
    if (!socket) return;
    const onProfileUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['shortlist'] });
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
      queryClient.invalidateQueries({ queryKey: ['interests'] });
    };
    const onShortlistReceived = () => {
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
    };
    socket.on('profile:updated', onProfileUpdated);
    socket.on('profile:added', onProfileUpdated);
    socket.on('shortlist:received', onShortlistReceived);
    return () => {
      socket.off('profile:updated', onProfileUpdated);
      socket.off('profile:added', onProfileUpdated);
      socket.off('shortlist:received', onShortlistReceived);
    };
  }, [isAuthenticated, queryClient]);

  return useQuery({
    queryKey: ['profiles'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await matchesApi.discover({ page: 1, limit: 50 });
      const list = extractArray(res, ['profiles', 'matches', 'items', 'results']);
      return list.map(normalizeProfile);
    },
  });
}

export function useInfiniteProfilesQuery(limit = 20) {
  const { isAuthenticated } = useAuth();
  return useInfiniteQuery({
    queryKey: ['profiles', 'infinite', limit],
    enabled: isAuthenticated,
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const res = await matchesApi.discover({ page: pageParam, limit });
      const list = extractArray(res, ['profiles', 'matches', 'items', 'results']);
      const pagination = res?.pagination || {
        page: pageParam,
        limit,
        hasMore: list.length >= limit,
      };
      return {
        profiles: list.map(normalizeProfile),
        pagination,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore
        ? (lastPage.pagination.page || 1) + 1
        : undefined,
  });
}

export function useShortlistQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['shortlist'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await matchesApi.getShortlist();
      const list = extractArray(res, ['profiles', 'shortlist', 'items']);
      return list.map((p) => normalizeProfile({ ...p, liked: true }));
    },
  });
}

export function useWhoLikedMeQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['who-liked-me'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await matchesApi.getWhoLikedMe({ page: 1, limit: 50 });
      const list = extractArray(res, ['profiles', 'items']);
      return list.map((p) =>
        normalizeProfile({
          ...p,
          likedMe: true,
          likedAt: p.likedAt,
          isMutualLike: Boolean(p.isMutualLike),
        }),
      );
    },
  });
}

const dedupeInterestItems = (list = []) => {
  const seen = new Set();
  return list.filter((item) => {
    const pid = String(
      item?.profile?.id ||
        item?.profile?._id ||
        item?.targetProfile?.id ||
        item?.targetProfile?._id ||
        item?.fromProfile?.id ||
        item?.fromProfile?._id ||
        item?.profileId ||
        item?.id ||
        item?._id ||
        ''
    );
    if (!pid || seen.has(pid)) return false;
    seen.add(pid);
    return true;
  });
};

export function useInterestsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['interests'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await interestsApi.list();
      const raw = res?.data || res || {};
      if (Array.isArray(raw)) {
        return {
          sent: dedupeInterestItems(raw.filter((i) => i.direction === 'sent' && i.status === 'pending')),
          received: dedupeInterestItems(raw.filter((i) => i.direction === 'received' && i.status === 'pending')),
          mutual: dedupeInterestItems(raw.filter((i) => i.status === 'accepted')),
          history: raw,
        };
      }
      return {
        sent: dedupeInterestItems(extractArray(raw, ['sent'])),
        received: dedupeInterestItems(extractArray(raw, ['received'])),
        mutual: dedupeInterestItems(extractArray(raw, ['mutual', 'accepted', 'matches'])),
        history: extractArray(raw, ['items', 'history']),
      };
    },
  });
}

export function useProfileDetailQuery(id) {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['profile', id],
    enabled: isAuthenticated && Boolean(id),
    queryFn: async () => {
      const res = await matchesApi.getById(id);
      const raw = res?.data?.profile || res?.data || res?.profile || res;
      return raw ? normalizeProfile(raw) : null;
    },
  });
}

export function useUserQuery() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();
    if (!socket) return;
    const onSync = () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    };
    socket.on('profile:updated', onSync);
    return () => {
      socket.off('profile:updated', onSync);
    };
  }, [isAuthenticated, queryClient]);

  return useQuery({
    queryKey: ['user'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await authApi.me();
      const d = res?.data || res || {};
      const userObj = d.user || d;
      const profileObj = d.profile || {};
      if (!userObj && !profileObj) return null;
      const rawPhotos = [
        ...(Array.isArray(profileObj.photos) ? profileObj.photos : []),
        ...(Array.isArray(profileObj.profileImages)
          ? profileObj.profileImages.map((img) => img?.url || img).filter(Boolean)
          : []),
        ...(profileObj.profileImage ? [profileObj.profileImage] : []),
      ]
        .map((p) => (typeof p === 'string' ? p : p?.url))
        .filter(Boolean);
      const uniquePhotos = Array.from(new Set(rawPhotos));
      return {
        ...userObj,
        ...profileObj,
        photos: uniquePhotos,
        photo: uniquePhotos[0] || profileObj.photo || userObj.photo || '',
        name: profileObj.name || profileObj.fullName || userObj.name || userObj.fullName || '',
        email: userObj.email || profileObj.email || '',
        phone: userObj.phone || profileObj.phone || '',
        dob: profileObj.dob || '',
        gender: profileObj.gender || 'Male',
        profileFor: profileObj.profileFor || 'Self',
        maritalStatus: profileObj.maritalStatus || 'Never married',
        motherTongue: profileObj.motherTongue || '',
        manglik: profileObj.manglik || 'No',
        state: profileObj.state || '',
        income: profileObj.annualIncome || profileObj.income || '',
        familyType: profileObj.familyType || '',
        familyStatus: profileObj.familyStatus || '',
        siblings: profileObj.siblings || '',
        diet: profileObj.diet || '',
        smoking: profileObj.smoking || '',
        drinking: profileObj.drinking || '',
        about: profileObj.aboutMe || profileObj.about || '',
        hobbies: Array.isArray(profileObj.hobbies)
          ? profileObj.hobbies.join(', ')
          : profileObj.hobbies || '',
        partnerAgeMin: profileObj.partnerAgeMin ?? '',
        partnerAgeMax: profileObj.partnerAgeMax ?? '',
        partnerReligion: profileObj.partnerReligion || '',
        partnerCity: profileObj.partnerCity || '',
        partnerEducation: profileObj.partnerEducation || '',
        verificationStatus: profileObj.verificationStatus || 'unverified',
        verified: profileObj.verificationStatus === 'verified',
        subscriptionTier: String(
          userObj.subscriptionTier ||
            d.settings?.subscriptionTier ||
            d.subscription?.tier ||
            userObj.plan ||
            profileObj.plan ||
            'free'
        ).toLowerCase(),
        subscriptionActivatedAt: userObj.subscriptionActivatedAt || null,
        subscriptionCanceledAt: userObj.subscriptionCanceledAt || null,
        plan: (() => {
          const rawTier = String(
            userObj.subscriptionTier ||
              d.settings?.subscriptionTier ||
              d.subscription?.tier ||
              userObj.plan ||
              profileObj.plan ||
              'Free'
          ).trim();
          return rawTier ? rawTier.charAt(0).toUpperCase() + rawTier.slice(1).toLowerCase() : 'Free';
        })(),
      };
    },
  });
}

export function useConversationsQuery(allowChat = true) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;
    const socket = getSocket();
    if (!socket) return;
    const onNewMessage = () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    };
    socket.on('chat:message', onNewMessage);
    socket.on('message:new', onNewMessage);
    socket.on('chat:message:updated', onNewMessage);
    socket.on('chat:message:deleted', onNewMessage);
    socket.on('chat:seen', onNewMessage);
    socket.on('profile:updated', onNewMessage);
    return () => {
      socket.off('chat:message', onNewMessage);
      socket.off('message:new', onNewMessage);
      socket.off('chat:message:updated', onNewMessage);
      socket.off('chat:message:deleted', onNewMessage);
      socket.off('chat:seen', onNewMessage);
      socket.off('profile:updated', onNewMessage);
    };
  }, [isAuthenticated, queryClient]);

  return useQuery({
    queryKey: ['conversations'],
    enabled: isAuthenticated && allowChat,
    refetchInterval: 5000,
    queryFn: async () => {
      const res = await chatsApi.list();
      const list = extractArray(res, ['chats', 'threads', 'conversations']);
      return list;
    },
  });
}

export function useRegistrationStepsQuery() {
  return useQuery({
    queryKey: ['registrationSteps'],
    queryFn: async () => {
      const res = await profilesApi.getRegistrationSteps();
      return Array.isArray(res?.data) ? res.data : [];
    },
  });
}

export function usePlansQuery() {
  return useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await subscriptionsApi.getPlans();
      const list = extractArray(res, ['plans']);
      return list.map((plan) => {
        const monthly = plan.monthly ?? plan.priceMonthlyInr ?? 0;
        const weekly = plan.weekly ?? plan.priceWeeklyInr ?? (monthly > 0 ? Math.max(1, Math.round(monthly * 0.35)) : 0);
        const annual = plan.annual ?? Math.round(monthly * 0.8);
        return {
          ...plan,
          subtitle: plan.subtitle || plan.tagline || '',
          weekly,
          monthly,
          annual,
          highlight: plan.highlight ?? plan.id === 'gold',
          features: Array.isArray(plan.features) ? plan.features : [],
        };
      });
    },
  });
}

export function useToggleLikeMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => matchesApi.toggleShortlist(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['profiles'] });
      const previous = queryClient.getQueryData(['profiles']);
      queryClient.setQueryData(['profiles'], (old) =>
        Array.isArray(old)
          ? old.map((p) => (p.id === id ? { ...p, liked: !p.liked } : p))
          : old,
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['profiles'], context.previous);
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['shortlist'] });
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
      if (onSuccessToast) {
        onSuccessToast(data?.message || 'Updated liked profiles', 'heart');
      }
    },
  });
}

export function useSendInterestMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => interestsApi.send(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['interests'] });
      if (onSuccessToast) {
        onSuccessToast(data?.message || 'Interest sent!', 'send');
      }
    },
  });
}

export function useSuperLikeMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => interestsApi.superLike(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['shortlist'] });
      queryClient.invalidateQueries({ queryKey: ['interests'] });
      if (onSuccessToast) {
        onSuccessToast(data?.message || '★ Super Like sent!', 'sparkles');
      }
    },
  });
}

export function useRespondInterestMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }) => interestsApi.respond(id, action),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['interests'] });
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      if (onSuccessToast) {
        onSuccessToast(data?.message || 'Interest updated!', 'check-circle-2');
      }
    },
  });
}

export function useUpdateUserMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (updated) => profilesApi.updateMe(updated),
    onSuccess: (data, updated) => {
      queryClient.setQueryData(['user'], (old) => ({
        ...old,
        ...(data?.data?.profile || data?.profile || data?.data || updated),
      }));
      queryClient.invalidateQueries({ queryKey: ['user'] });
      if (onSuccessToast) {
        onSuccessToast('Meri Profile updated!', 'check-circle-2');
      }
    },
  });
}

export function usePaymentHistoryQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: ['paymentHistory'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await subscriptionsApi.history();
      return extractArray(res, ['payments', 'history']);
    },
  });
}

export function useSelectPlanMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (arg) => {
      const tier = String(typeof arg === 'string' ? arg : arg?.tier || 'free').toLowerCase();
      const billing =
        typeof arg === 'object' && (arg?.billing === 'annual' || arg?.billing === 'weekly')
          ? arg.billing
          : 'monthly';
      const couponCode = typeof arg === 'object' ? arg?.couponCode : undefined;
      if (tier === 'free') {
        return subscriptionsApi.selectPlan('free', billing);
      }
      try {
        const intentRes = await subscriptionsApi.createPaymentIntent(tier, billing, couponCode);
        const intentData = intentRes?.data || intentRes || {};
        const paymentIntentId = intentData.paymentIntentId || intentData.id;
        if (paymentIntentId && intentData.mode !== 'stripe_live') {
          return await subscriptionsApi.confirmPayment(tier, paymentIntentId);
        }
      } catch {
        // Fallback to direct plan selection with recorded billing entry
      }
      return subscriptionsApi.selectPlan(tier, billing);
    },
    onSuccess: (data, arg) => {
      const tier = String(typeof arg === 'string' ? arg : arg?.tier || 'free').toLowerCase();
      const resultData = data?.data || data || {};
      const activeTier = String(resultData.currentTier || tier).toLowerCase();
      const displayPlan = activeTier.charAt(0).toUpperCase() + activeTier.slice(1);
      queryClient.setQueryData(['user'], (old) =>
        old
          ? {
              ...old,
              plan: displayPlan,
              subscriptionTier: activeTier,
              subscriptionActivatedAt:
                resultData.activatedAt || new Date().toISOString(),
              subscriptionCanceledAt: null,
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['paymentHistory'] });
      if (onSuccessToast) {
        onSuccessToast(data?.message || `${displayPlan} Plan activated!`, 'crown');
      }
    },
  });
}

export function useCancelSubscriptionMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => subscriptionsApi.cancel(),
    onSuccess: (response) => {
      const result = response?.data || response || {};
      queryClient.setQueryData(['user'], (old) => old ? {
        ...old,
        plan: 'Free',
        subscriptionTier: 'free',
        subscriptionCanceledAt: result.canceledAt || new Date().toISOString(),
      } : old);
      queryClient.removeQueries({ queryKey: ['conversations'], exact: true });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['paymentHistory'] });
      onSuccessToast?.(response?.message || 'Membership cancelled. Your plan is now Free.', 'check-circle-2');
    },
  });
}

export function useSendMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ profileId, text }) => chatsApi.sendMessage(profileId, text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useEditMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ profileId, messageId, text }) =>
      chatsApi.editMessage(profileId, messageId, text),
    onMutate: async ({ profileId, messageId, text }) => {
      await queryClient.cancelQueries({ queryKey: ['conversations'] });
      const previous = queryClient.getQueryData(['conversations']);
      queryClient.setQueryData(['conversations'], (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((thread) => {
          const pid = String(thread.profile?.id || thread.profile?._id || thread.profileId || thread.id || '');
          if (pid !== String(profileId)) return thread;
          const msgs = Array.isArray(thread.messages)
            ? thread.messages.map((m) =>
                String(m.id || m._id) === String(messageId)
                  ? { ...m, text, edited: true, editedAt: new Date().toISOString() }
                  : m,
              )
            : thread.messages;
          return { ...thread, messages: msgs };
        });
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['conversations'], context.previous);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useDeleteMessageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ profileId, messageId, scope = 'everyone' }) =>
      chatsApi.deleteMessage(profileId, messageId, scope),
    onMutate: async ({ profileId, messageId, scope = 'everyone' }) => {
      await queryClient.cancelQueries({ queryKey: ['conversations'] });
      const previous = queryClient.getQueryData(['conversations']);
      queryClient.setQueryData(['conversations'], (old) => {
        if (!Array.isArray(old)) return old;
        return old.map((thread) => {
          const pid = String(thread.profile?.id || thread.profile?._id || thread.profileId || thread.id || '');
          if (pid !== String(profileId)) return thread;
          const msgs = Array.isArray(thread.messages)
            ? scope === 'me'
              ? thread.messages.filter((m) => String(m.id || m._id) !== String(messageId))
              : thread.messages.map((m) =>
                  String(m.id || m._id) === String(messageId)
                    ? {
                        ...m,
                        deleted: true,
                        deletedAt: new Date().toISOString(),
                        edited: false,
                        text: 'This message was deleted',
                      }
                    : m,
                )
            : thread.messages;
          return { ...thread, messages: msgs };
        });
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['conversations'], context.previous);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useMarkChatReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (profileId) => chatsApi.markRead(profileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useUploadPhotoMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file) => profilesApi.uploadPhoto(file),
    onSuccess: (res) => {
      const photos = res?.data?.photos || res?.photos;
      const uploadedUrl = res?.data?.url || res?.url;
      queryClient.setQueryData(['user'], (old) => {
        if (!old) return old;
        const nextPhotos = Array.isArray(photos)
          ? photos
          : uploadedUrl
            ? [...(old.photos || []), uploadedUrl]
            : old.photos || [];
        return {
          ...old,
          photos: nextPhotos,
          photo: nextPhotos[0] || old.photo || '',
        };
      });
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      onSuccessToast?.('Photo uploaded successfully!');
    },
  });
}

export function useVerifyProfileMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => profilesApi.verifyMe(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      onSuccessToast?.('Verification request submitted!');
    },
  });
}

export function useSkipProfileMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => matchesApi.skip(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
      onSuccessToast?.('Profile skipped', 'x');
    },
  });
}

export function useResetSkipsMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => matchesApi.resetSkips(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
      onSuccessToast?.('Skipped profiles restored!', 'rotate-ccw');
    },
  });
}

export function useBlockProfileMutation(onSuccessToast) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => matchesApi.block(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['shortlist'] });
      queryClient.invalidateQueries({ queryKey: ['who-liked-me'] });
      onSuccessToast?.('Profile blocked successfully.', 'ban');
    },
  });
}

export function useReportProfileMutation(onSuccessToast) {
  return useMutation({
    mutationFn: ({ id, reason }) => matchesApi.report(id, reason),
    onSuccess: () => {
      onSuccessToast?.('Report submitted. Our safety team will review it.', 'flag');
    },
  });
}
