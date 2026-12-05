import React, { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Crown,
  HeartHandshake,
  RotateCcw,
  Sparkles,
} from 'lucide-react-native';
import { MatchCard } from '@/components/cards/MatchCard';
import { MatchBadge, VerifiedBadge } from '@/components/common/Badge';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathLogo } from '@/components/common/SaathLogo';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ENV } from '@/constants/env';
import { useApi } from '@/context/ApiContext';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateProfileCompletion } from '@/utils/matching';

export default function HomeDiscoverScreen() {
  const { colors } = useAppTheme();
  const { serverStatus, isSyncing, refreshData } = useApi();
  const userProfile = useAppStore((s) => s.userProfile);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const shortlistedIds = useAppStore((s) => s.shortlistedIds);
  const skippedIds = useAppStore((s) => s.skippedIds);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const interests = useAppStore((s) => s.interests);
  const notifications = useAppStore((s) => s.notifications);
  const toggleShortlist = useAppStore((s) => s.toggleShortlist);
  const skipProfile = useAppStore((s) => s.skipProfile);
  const sendInterest = useAppStore((s) => s.sendInterest);
  const resetSkipped = useAppStore((s) => s.resetSkipped);
  const setRegistrationStep = useAppStore((s) => s.setRegistrationStep);
  const setIsEditingFromProfile = useAppStore((s) => s.setIsEditingFromProfile);

  const firstName = (userProfile.fullName || 'Member').trim().split(' ')[0];
  const completionPct = calculateProfileCompletion(userProfile);
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const pendingReceived = interests.filter(
    (i) => i.direction === 'received' && i.status === 'pending',
  ).length;

  const matches = useMemo(() => {
    if (!ENV.USE_MOCK_API && remoteCandidates.length > 0) {
      return remoteCandidates.filter(
        (p) => !skippedIds.includes(p.id) && !blockedIds.includes(p.id),
      );
    }
    return matchService.getDiscoverFeed(userProfile, skippedIds, blockedIds);
  }, [remoteCandidates, userProfile, skippedIds, blockedIds]);

  const dailyHighlights = matches.slice(0, 4);

  const sentIds = useMemo(
    () =>
      new Set(
        interests
          .filter((i) => i.direction === 'sent')
          .map((i) => i.profileId),
      ),
    [interests],
  );

  const handleCompleteProfile = () => {
    setIsEditingFromProfile(true);
    setRegistrationStep(6);
    router.push('/(onboarding)/register');
  };

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <FlatList
        data={matches}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        refreshing={isSyncing}
        onRefresh={refreshData}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View>
            {/* Top Bar */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <View>
                <SaathLogo />
                <SaathText variant="muted" style={{ fontSize: 13.5, marginTop: 1 }}>
                  Namaste, {firstName} · {isSyncing ? 'Syncing...' : serverStatus === 'online' ? 'Live API' : 'Local Mode'}
                </SaathText>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  onPress={() => router.push('/membership')}
                  accessibilityRole="button"
                  accessibilityLabel="Membership plans"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: colors.soft,
                    paddingHorizontal: 11,
                    paddingVertical: 8,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Crown size={15} color={colors.gold} />
                  <SaathText variant="caption" color={colors.purple}>
                    Plans
                  </SaathText>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/notifications')}
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 13,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <Bell size={19} color={colors.purple} />
                  {unreadNotifications > 0 ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: 7,
                        right: 8,
                        width: 8,
                        height: 8,
                        borderRadius: 99,
                        backgroundColor: colors.rose,
                      }}
                    />
                  ) : null}
                </Pressable>
              </View>
            </View>

            {/* Profile Completion Card */}
            {completionPct < 100 ? (
              <Pressable
                onPress={handleCompleteProfile}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 18,
                  padding: 14,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <SaathText variant="bodySemibold">
                    Profile {completionPct}% Complete
                  </SaathText>
                  <SaathText variant="caption" color={colors.rose}>
                    Finish Setup →
                  </SaathText>
                </View>
                <ProgressBar percentage={completionPct} height={8} />
                <SaathText variant="caption" style={{ marginTop: 7 }}>
                  Complete profiles with photo & verification receive up to 3x more responses.
                </SaathText>
              </Pressable>
            ) : null}

            {/* Quick Action Strip */}
            <Pressable
              onPress={() => router.push('/interests')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: colors.soft,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 11,
                marginBottom: 18,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <HeartHandshake size={18} color={colors.rose} />
                <SaathText variant="bodyMedium" style={{ fontSize: 14 }}>
                  {pendingReceived > 0
                    ? `${pendingReceived} pending interest requests waiting`
                    : 'View Sent, Received & Accepted Interests'}
                </SaathText>
              </View>
              <SaathText variant="caption" color={colors.rose}>
                Open →
              </SaathText>
            </Pressable>

            {/* Daily Matches Horizontal Carousel */}
            {dailyHighlights.length > 0 ? (
              <View style={{ marginBottom: 20 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    marginBottom: 10,
                  }}
                >
                  <Sparkles size={17} color={colors.gold} />
                  <SaathText variant="h2">Daily Matches</SaathText>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingRight: 6 }}
                >
                  {dailyHighlights.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => router.push(`/profile/${item.id}`)}
                      style={{
                        width: 158,
                        backgroundColor: colors.surface,
                        borderRadius: 18,
                        borderWidth: 1,
                        borderColor: colors.border,
                        overflow: 'hidden',
                      }}
                    >
                      <View style={{ height: 156, position: 'relative' }}>
                        <SaathImage
                          source={item.photos[0]}
                          fallbackName={item.name}
                          accentColor={item.accentColor}
                          initialsSize={38}
                          style={{ width: '100%', height: '100%' }}
                        />
                        <View style={{ position: 'absolute', left: 8, bottom: 8 }}>
                          <MatchBadge percentage={item.matchPercentage} />
                        </View>
                        {item.verified ? (
                          <View style={{ position: 'absolute', right: 8, top: 8 }}>
                            <VerifiedBadge label="✓" />
                          </View>
                        ) : null}
                      </View>
                      <View style={{ padding: 10 }}>
                        <SaathText variant="bodySemibold" numberOfLines={1}>
                          {item.name}, {item.age}
                        </SaathText>
                        <SaathText variant="caption" numberOfLines={1}>
                          {item.city} · {item.profession}
                        </SaathText>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <SaathText variant="h2">Recommended Profiles</SaathText>
              <SaathText variant="caption">{matches.length} matches</SaathText>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <MatchCard
            profile={item}
            matchPercentage={item.matchPercentage}
            isShortlisted={shortlistedIds.includes(item.id)}
            interestSent={sentIds.has(item.id)}
            onPressDetails={() => router.push(`/profile/${item.id}`)}
            onPressShortlist={() => toggleShortlist(item.id)}
            onPressSkip={() => skipProfile(item.id)}
            onPressSendInterest={() => sendInterest(item.id)}
          />
        )}
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              padding: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SaathText variant="h3" style={{ marginBottom: 6 }}>
              You&apos;re all caught up!
            </SaathText>
            <SaathText
              variant="muted"
              style={{ textAlign: 'center', marginBottom: 16 }}
            >
              Check Search to browse all community profiles or bring back skipped profiles.
            </SaathText>
            <SaathButton
              label="Browse All in Search"
              onPress={() => router.push('/(tabs)/search')}
            />
            {skippedIds.length > 0 ? (
              <View style={{ marginTop: 10, width: '100%' }}>
                <SaathButton
                  label="Reset Skipped Profiles"
                  variant="ghost"
                  leftIcon={<RotateCcw size={15} color={colors.purple} />}
                  onPress={resetSkipped}
                />
              </View>
            ) : null}
          </View>
        }
      />
    </ScreenContainer>
  );
}
