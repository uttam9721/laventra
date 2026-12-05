import React, { useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { BookmarkX, Heart, Send } from 'lucide-react-native';
import { MatchBadge, VerifiedBadge } from '@/components/common/Badge';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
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

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <FlatList
        data={shortlistedProfiles}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <SaathText variant="h1">Shortlisted Profiles</SaathText>
            <SaathText variant="muted">
              {shortlistedProfiles.length}{' '}
              {shortlistedProfiles.length === 1 ? 'profile saved' : 'profiles saved'} for family review
            </SaathText>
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
                <View style={{ flex: 1 }}>
                  <SaathButton
                    label="Remove"
                    variant="ghost"
                    size="sm"
                    onPress={() => toggleShortlist(item.id)}
                    leftIcon={<BookmarkX size={15} color={colors.purple} />}
                  />
                </View>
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
              <Heart size={28} color={colors.rose} />
            </View>
            <SaathText variant="h3" style={{ marginBottom: 6 }}>
              No shortlisted profiles yet
            </SaathText>
            <SaathText
              variant="muted"
              style={{ textAlign: 'center', marginBottom: 18 }}
            >
              Tap the heart icon on any profile in Home or Search to save matches here for your family.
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
