import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { BookmarkX, Heart, Send, Sparkles } from 'lucide-react-native';
import { MatchBadge, VerifiedBadge } from '@/components/common/Badge';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ENV } from '@/constants/env';
import { DEMO_PROFILES } from '@/data/profiles';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateMatchPercentage } from '@/utils/matching';

export default function ShortlistScreen() {
  const { colors } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const shortlistedIds = useAppStore((s) => s.shortlistedIds);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const interests = useAppStore((s) => s.interests);
  const toggleShortlist = useAppStore((s) => s.toggleShortlist);
  const sendInterest = useAppStore((s) => s.sendInterest);

  const [activeTab, setActiveTab] = useState('shortlist'); // 'shortlist' | 'whoLikedMe'
  const [whoLikedRemote, setWhoLikedRemote] = useState([]);
  const [loadingWhoLiked, setLoadingWhoLiked] = useState(!ENV.USE_MOCK_API);

  useEffect(() => {
    if (ENV.USE_MOCK_API) return;
    let active = true;
    matchService
      .fetchWhoLikedMeRemote()
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data?.profiles)) {
          setWhoLikedRemote(res.data.profiles);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingWhoLiked(false);
      });
    return () => {
      active = false;
    };
  }, [interests.length, shortlistedIds.length]);

  const sentIds = useMemo(
    () =>
      new Set(
        interests
          .filter((i) => i.direction === 'sent')
          .map((i) => i.profileId),
      ),
    [interests],
  );

  const shortlistedProfiles = useMemo(() => {
    return shortlistedIds
      .filter((id) => !blockedIds.includes(id))
      .map((id) => matchService.getProfileById(id, remoteCandidates) || DEMO_PROFILES.find((p) => p.id === id))
      .filter(Boolean)
      .map((profile) => ({
        ...profile,
        matchPercentage:
          profile.matchPercentage ?? calculateMatchPercentage(profile, userProfile),
      }));
  }, [shortlistedIds, blockedIds, remoteCandidates, userProfile]);

  const whoLikedProfiles = useMemo(() => {
    if (!ENV.USE_MOCK_API && whoLikedRemote.length > 0) {
      return whoLikedRemote
        .filter((p) => p?.id && !blockedIds.includes(p.id))
        .map((profile) => ({
          ...profile,
          matchPercentage:
            profile.matchPercentage ?? calculateMatchPercentage(profile, userProfile),
        }));
    }
    const receivedIds = interests
      .filter((i) => i.direction === 'received' && i.status !== 'declined')
      .map((i) => i.profileId);
    return Array.from(new Set(receivedIds))
      .filter((id) => !blockedIds.includes(id))
      .map((id) => matchService.getProfileById(id, remoteCandidates) || DEMO_PROFILES.find((p) => p.id === id))
      .filter(Boolean)
      .map((profile) => ({
        ...profile,
        matchPercentage:
          profile.matchPercentage ?? calculateMatchPercentage(profile, userProfile),
      }));
  }, [whoLikedRemote, interests, blockedIds, remoteCandidates, userProfile]);

  const activeList = activeTab === 'whoLikedMe' ? whoLikedProfiles : shortlistedProfiles;

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <FlatList
        data={activeList}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <SaathText variant="h1">
              {activeTab === 'whoLikedMe' ? 'Who Liked You' : 'Shortlisted Profiles'}
            </SaathText>
            <SaathText variant="muted" style={{ marginBottom: 12 }}>
              {activeTab === 'whoLikedMe'
                ? `${whoLikedProfiles.length} ${whoLikedProfiles.length === 1 ? 'member' : 'members'} liked your profile`
                : `${shortlistedProfiles.length} ${shortlistedProfiles.length === 1 ? 'profile saved' : 'profiles saved'} for family review`}
            </SaathText>

            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.surface,
                borderRadius: 14,
                padding: 4,
                borderWidth: 1,
                borderColor: colors.border,
                gap: 4,
              }}
            >
              {[
                { id: 'shortlist', label: `Liked (${shortlistedProfiles.length})` },
                { id: 'whoLikedMe', label: `Who Liked You (${whoLikedProfiles.length})` },
              ].map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setActiveTab(tab.id)}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 11,
                      alignItems: 'center',
                      backgroundColor: selected ? colors.rose : 'transparent',
                    }}
                  >
                    <SaathText
                      variant="caption"
                      color={selected ? '#FFFFFF' : colors.ink}
                      style={{ fontWeight: '700' }}
                    >
                      {tab.label}
                    </SaathText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isSent = sentIds.has(item.id);
          return (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 14,
                marginBottom: 12,
              }}
            >
              <Pressable
                onPress={() => router.push(`/profile/${item.id}`)}
                style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
              >
                <SaathImage
                  source={item.photos[0]}
                  fallbackName={item.name}
                  accentColor={item.accentColor}
                  initialsSize={28}
                  style={{ width: 84, height: 102, borderRadius: 14 }}
                />
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                      marginBottom: 4,
                    }}
                  >
                    <MatchBadge percentage={item.matchPercentage} />
                    {item.verified ? <VerifiedBadge label="Verified" /> : null}
                  </View>
                  <SaathText variant="h3">
                    {item.name}, {item.age}
                  </SaathText>
                  <SaathText variant="muted" numberOfLines={1}>
                    {item.profession} · {item.city}
                  </SaathText>
                  <SaathText variant="caption" numberOfLines={1} style={{ marginTop: 2 }}>
                    {item.religion} · {item.height} · {item.education}
                  </SaathText>
                </View>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                {activeTab === 'shortlist' ? (
                  <View style={{ flex: 1 }}>
                    <SaathButton
                      label="Remove"
                      variant="ghost"
                      size="sm"
                      onPress={() => toggleShortlist(item.id)}
                      leftIcon={<BookmarkX size={15} color={colors.purple} />}
                    />
                  </View>
                ) : (
                  <View style={{ flex: 1 }}>
                    <SaathButton
                      label={shortlistedIds.includes(item.id) ? 'Liked' : 'Like Back'}
                      variant="ghost"
                      size="sm"
                      onPress={() => {
                        if (!shortlistedIds.includes(item.id)) {
                          toggleShortlist(item.id);
                        }
                      }}
                      leftIcon={<Heart size={15} color={colors.rose} />}
                    />
                  </View>
                )}
                <View style={{ flex: 1.4 }}>
                  <SaathButton
                    label={isSent ? 'Interest Sent' : 'Send Interest'}
                    variant={isSent ? 'muted' : 'primary'}
                    size="sm"
                    disabled={isSent}
                    onPress={() => sendInterest(item.id)}
                    leftIcon={!isSent ? <Send size={14} color="#FFFFFF" /> : undefined}
                  />
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderRadius: 22,
              padding: 28,
              borderWidth: 1,
              borderColor: colors.border,
              marginTop: 12,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: colors.soft,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              {activeTab === 'whoLikedMe' && loadingWhoLiked ? (
                <ActivityIndicator size="small" color={colors.rose} />
              ) : activeTab === 'whoLikedMe' ? (
                <Sparkles size={28} color={colors.rose} />
              ) : (
                <Heart size={28} color={colors.rose} />
              )}
            </View>
            <SaathText variant="h3" style={{ marginBottom: 6 }}>
              {activeTab === 'whoLikedMe'
                ? loadingWhoLiked
                  ? 'Loading admirers...'
                  : 'No likes received yet'
                : 'No shortlisted profiles yet'}
            </SaathText>
            <SaathText
              variant="muted"
              style={{ textAlign: 'center', marginBottom: 18 }}
            >
              {activeTab === 'whoLikedMe'
                ? 'Members who like or send interest to your profile will appear here.'
                : 'Tap the heart icon on any profile in Home or Search to save matches here for your family.'}
            </SaathText>
            <SaathButton
              label="Discover Matches"
              onPress={() => router.push('/(tabs)')}
            />
          </View>
        }
      />
    </ScreenContainer>
  );
}
