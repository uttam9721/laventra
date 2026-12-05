import React, { useMemo } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { HeartHandshake, MessageCircle, Sparkles } from 'lucide-react-native';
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

export default function MatchesScreen() {
  const { colors } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const interests = useAppStore((s) => s.interests);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const ensureChatThread = useAppStore((s) => s.ensureChatThread);

  const matchedProfiles = useMemo(() => {
    const acceptedIds = Array.from(
      new Set(
        interests
          .filter((i) => i.status === 'accepted' && !blockedIds.includes(i.profileId))
          .map((i) => i.profileId),
      ),
    );

    return acceptedIds
      .map(
        (id) =>
          matchService.getProfileById(id, remoteCandidates) ||
          DEMO_PROFILES.find((p) => p.id === id),
      )
      .filter(Boolean)
      .map((profile) => ({
        ...profile,
        matchPercentage:
          profile.matchPercentage ?? calculateMatchPercentage(profile, userProfile),
      }));
  }, [interests, blockedIds, remoteCandidates, userProfile]);

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <FlatList
        data={matchedProfiles}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <HeartHandshake size={24} color={colors.rose} />
              <SaathText variant="h1">Matches</SaathText>
            </View>
            <SaathText variant="muted" style={{ marginTop: 2 }}>
              {matchedProfiles.length}{' '}
              {matchedProfiles.length === 1 ? 'mutual match' : 'mutual matches'} — you both liked each other
            </SaathText>
          </View>
        }
        renderItem={({ item }) => (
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
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      backgroundColor: colors.soft,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 99,
                    }}
                  >
                    <Sparkles size={11} color={colors.rose} />
                    <SaathText variant="caption" color={colors.rose}>
                      Mutual Match
                    </SaathText>
                  </View>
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
                  label="View Profile"
                  variant="ghost"
                  size="sm"
                  onPress={() => router.push(`/profile/${item.id}`)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <SaathButton
                  label="Message"
                  size="sm"
                  onPress={() => {
                    ensureChatThread(item.id);
                    router.push(`/chat/${item.id}`);
                  }}
                  leftIcon={<MessageCircle size={15} color="#FFFFFF" />}
                />
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 24,
              paddingVertical: 48,
            }}
          >
            <View
              style={{
                width: 68,
                height: 68,
                borderRadius: 34,
                backgroundColor: colors.soft,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <HeartHandshake size={30} color={colors.rose} />
            </View>
            <SaathText variant="h3" style={{ textAlign: 'center', marginBottom: 6 }}>
              No Mutual Matches Yet
            </SaathText>
            <SaathText variant="muted" style={{ textAlign: 'center', marginBottom: 18 }}>
              When you like a profile and they like you back (or accept your interest), they will appear here.
            </SaathText>
            <SaathButton
              label="Explore Profiles"
              onPress={() => router.navigate('/(tabs)')}
            />
          </View>
        }
      />
    </ScreenContainer>
  );
}
