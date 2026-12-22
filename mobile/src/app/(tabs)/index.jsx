import React, { useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, PanResponder, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react-native';
import { MatchCard } from '@/components/cards/MatchCard';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathLogo } from '@/components/common/SaathLogo';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ENV } from '@/constants/env';
import { useApi } from '@/context/ApiContext';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 105;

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
  const sendSuperLike = useAppStore((s) => s.sendSuperLike);
  const subscription = useAppStore((s) => s.subscription);
  const showToast = useAppStore((s) => s.showToast);
  const resetSkipped = useAppStore((s) => s.resetSkipped);
  const ensureChatThread = useAppStore((s) => s.ensureChatThread);

  const firstName = (userProfile.fullName || 'Member').trim().split(' ')[0];
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const [quickFilter, setQuickFilter] = useState('All');

  const sentIds = useMemo(
    () =>
      new Set(
        interests
          .filter((i) => i.direction === 'sent')
          .map((i) => i.profileId),
      ),
    [interests],
  );

  const userCityLower = String(userProfile.city || '').trim().toLowerCase();
  const userStateLower = String(userProfile.state || '').trim().toLowerCase();
  const quickFilters = useMemo(
    () => ['All', 'Near Me', 'Hindu', 'Sikh', 'Muslim'],
    [],
  );

  const matches = useMemo(() => {
    const baseList =
      !ENV.USE_MOCK_API && remoteCandidates.length > 0
        ? remoteCandidates.filter(
            (p) => !skippedIds.includes(p.id) && !blockedIds.includes(p.id),
          )
        : matchService.getDiscoverFeed(userProfile, skippedIds, blockedIds);

    return baseList.filter((p) => {
      if (shortlistedIds.includes(p.id) || sentIds.has(p.id)) {
        return false;
      }
      if (quickFilter === 'Near Me') {
        if (p.sameLocation) return true;
        const candCity = String(p.city || '').trim().toLowerCase();
        const candState = String(p.state || '').trim().toLowerCase();
        const cityHit =
          Boolean(userCityLower && candCity) &&
          (candCity === userCityLower ||
            candCity.includes(userCityLower) ||
            userCityLower.includes(candCity));
        const stateHit =
          Boolean(userStateLower && candState) && candState === userStateLower;
        return cityHit || stateHit;
      }
      if (quickFilter !== 'All') {
        return String(p.religion || '').toLowerCase() === quickFilter.toLowerCase();
      }
      return true;
    });
  }, [remoteCandidates, userProfile, skippedIds, blockedIds, shortlistedIds, sentIds, quickFilter, userCityLower, userStateLower]);

  const activeProfile = matches[0] || null;
  const nextProfile = matches[1] || null;

  const position = useRef(new Animated.ValueXY()).current;
  const [swiping, setSwiping] = useState(false);

  const swipeOut = (direction, profile) => {
    if (!profile || swiping) return;
    setSwiping(true);
    const toX = direction === 'right' ? SCREEN_WIDTH + 120 : -SCREEN_WIDTH - 120;
    Animated.timing(position, {
      toValue: { x: toX, y: 0 },
      duration: 240,
      useNativeDriver: true,
    }).start(() => {
      position.setValue({ x: 0, y: 0 });
      setSwiping(false);
      if (direction === 'right') {
        if (!shortlistedIds.includes(profile.id)) {
          toggleShortlist(profile.id);
        }
        sendInterest(profile.id);
      } else {
        skipProfile(profile.id);
      }
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_, gesture) => {
          position.setValue({ x: gesture.dx, y: gesture.dy * 0.25 });
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > SWIPE_THRESHOLD) {
            swipeOut('right', activeProfile);
          } else if (gesture.dx < -SWIPE_THRESHOLD) {
            swipeOut('left', activeProfile);
          } else {
            Animated.spring(position, {
              toValue: { x: 0, y: 0 },
              friction: 6,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [activeProfile, swiping],
  );

  const cardRotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-8deg', '0deg', '8deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [20, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-100, -20],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <ScreenContainer
      scroll={false}
      bottomPadding={6}
      contentStyle={{ paddingHorizontal: 14, paddingTop: 8 }}
    >
      {/* Compact Top Bar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <View>
          <SaathLogo />
          <SaathText variant="muted" style={{ fontSize: 12.5, marginTop: 1 }}>
            Hello, {firstName} · {isSyncing ? 'Syncing...' : serverStatus === 'online' ? 'Live API' : 'Local Mode'}
          </SaathText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => router.push('/(tabs)/search')}
            accessibilityLabel="Open filters and search"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SlidersHorizontal size={15} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={refreshData}
            accessibilityLabel="Refresh discover feed"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RotateCcw size={15} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Notifications"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <Bell size={16} color={colors.text} />
            {unreadNotifications > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: 7,
                  right: 7,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.rose,
                }}
              />
            ) : null}
          </Pressable>
        </View>
      </View>

      {/* Quick Filter Chips & Match Counter */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 8,
          gap: 8,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ flexDirection: 'row', gap: 7, paddingRight: 6 }}
        >
          {quickFilters.map((label) => {
            const active = quickFilter === label;
            return (
              <Pressable
                key={label}
                onPress={() => {
                  if (label === 'Near Me' && !userCityLower && !userStateLower) {
                    showToast('Set your city or state in Profile to see nearby matches');
                  }
                  setQuickFilter(label);
                }}
                style={{
                  paddingHorizontal: 13,
                  paddingVertical: 6,
                  borderRadius: 99,
                  backgroundColor: active ? colors.rose : colors.surface,
                  borderWidth: 1,
                  borderColor: active ? colors.rose : colors.border,
                }}
              >
                <SaathText
                  variant="caption"
                  color={active ? '#FFFFFF' : colors.text}
                  style={{ fontWeight: active ? '700' : '600', fontSize: 12 }}
                >
                  {label}
                </SaathText>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: colors.roseSoft,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 99,
          }}
        >
          <Sparkles size={11} color={colors.rose} />
          <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700', fontSize: 11.5 }}>
            {matches.length}
          </SaathText>
        </View>
      </View>

      {/* Single Stacked Tinder-Style Swipe Deck (No Vertical Scroll) */}
      <View style={{ flex: 1 }}>
        {activeProfile ? (
          <View style={{ flex: 1, position: 'relative' }}>
            {nextProfile ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 6,
                  left: 0,
                  right: 0,
                  bottom: 64,
                  transform: [{ scale: 0.96 }],
                  opacity: 0.55,
                }}
              >
                <MatchCard
                  profile={nextProfile}
                  matchPercentage={nextProfile.matchPercentage}
                  isShortlisted={shortlistedIds.includes(nextProfile.id)}
                  interestSent={sentIds.has(nextProfile.id)}
                  fillHeight
                  hideActions
                />
              </View>
            ) : null}

            <Animated.View
              {...panResponder.panHandlers}
              style={{
                flex: 1,
                transform: [
                  { translateX: position.x },
                  { translateY: position.y },
                  { rotate: cardRotate },
                ],
              }}
            >
              {/* LIKE / PASS Swipe Stamps */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 32,
                  left: 24,
                  zIndex: 20,
                  opacity: likeOpacity,
                  borderWidth: 3,
                  borderColor: '#22C55E',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  transform: [{ rotate: '-12deg' }],
                }}
              >
                <SaathText variant="h2" color="#22C55E" style={{ fontWeight: '800' }}>
                  LIKE
                </SaathText>
              </Animated.View>

              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 32,
                  right: 24,
                  zIndex: 20,
                  opacity: nopeOpacity,
                  borderWidth: 3,
                  borderColor: '#EF4444',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  transform: [{ rotate: '12deg' }],
                }}
              >
                <SaathText variant="h2" color="#EF4444" style={{ fontWeight: '800' }}>
                  PASS
                </SaathText>
              </Animated.View>

              <MatchCard
                profile={activeProfile}
                matchPercentage={activeProfile.matchPercentage}
                isShortlisted={shortlistedIds.includes(activeProfile.id)}
                interestSent={sentIds.has(activeProfile.id)}
                fillHeight
                onPressDetails={() => router.push(`/profile/${activeProfile.id}`)}
                onPressShortlist={() => toggleShortlist(activeProfile.id)}
                onPressSkip={() => swipeOut('left', activeProfile)}
                onPressSendInterest={() => {
                  const res = sendInterest(activeProfile.id);
                  if (res?.upgradeRequired) router.push('/membership');
                }}
                onPressSuperLike={() => {
                  const res = sendSuperLike(activeProfile.id);
                  if (res?.upgradeRequired) router.push('/membership');
                }}
                onPressRewind={resetSkipped}
                onPressChat={() => {
                  const tier = String(subscription?.currentTier || 'free').toLowerCase();
                  if (tier === 'free') {
                    showToast('Chat requires Silver or higher plan. Upgrade to continue.');
                    router.push('/membership');
                    return;
                  }
                  if (!sentIds.has(activeProfile.id)) sendInterest(activeProfile.id);
                  ensureChatThread(activeProfile.id);
                  router.push(`/chat/${activeProfile.id}`);
                }}
              />
            </Animated.View>
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 24,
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
        )}
      </View>
    </ScreenContainer>
  );
}
