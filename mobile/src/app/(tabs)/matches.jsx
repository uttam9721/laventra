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
  const respondToInterest = useAppStore((s) => s.respondToInterest);

  const receivedRequests = useMemo(() => {
    return interests
      .filter((i) => i.direction === 'received' && i.status === 'pending' && !blockedIds.includes(i.profileId))
      .map((i) => {
        const profile =
          i.profile ||
          matchService.getProfileById(i.profileId, remoteCandidates) ||
          DEMO_PROFILES.find((p) => p.id === i.profileId);
        return profile ? { interestId: i.id, isSuperLike: Boolean(i.isSuperLike), profile } : null;
      })
      .filter(Boolean)
      .sort((a, b) => Number(b.isSuperLike) - Number(a.isSuperLike));
  }, [interests, blockedIds, remoteCandidates]);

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
            {receivedRequests.length > 0 ? (
              <View style={{ marginBottom: 18 }}>
                <SaathText variant="h2" style={{ marginBottom: 10 }}>
                  Received Requests ({receivedRequests.length})
                </SaathText>
                {receivedRequests.map((reqItem) => (
                  <View
                    key={reqItem.interestId}
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: reqItem.isSuperLike ? '#F5B82E' : colors.border,
                      padding: 12,
                      marginBottom: 10,
                    }}
                  >
                    <Pressable
                      onPress={() => router.push(`/profile/${reqItem.profile.id}`)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                    >
                      <SaathImage
                        source={reqItem.profile.photos?.[0]}
                        fallbackName={reqItem.profile.name}
                        initialsSize={22}
                        style={{ width: 58, height: 70, borderRadius: 12 }}
                      />
                      <View style={{ flex: 1 }}>
                        {reqItem.isSuperLike ? (
                          <View
                            style={{
                              alignSelf: 'flex-start',
                              backgroundColor: 'rgba(245, 184, 46, 0.18)',
                              paddingHorizontal: 8,
                              paddingVertical: 2,
                              borderRadius: 99,
                              marginBottom: 4,
                            }}
                          >
                            <SaathText variant="caption" color="#D97706" style={{ fontWeight: '700' }}>
                              ★ Super Liked You
                            </SaathText>
                          </View>
                        ) : null}
                        <SaathText variant="h3">
                          {reqItem.profile.name}, {reqItem.profile.age}
                        </SaathText>
                        <SaathText variant="muted" numberOfLines={1}>
                          {reqItem.profile.profession} · {reqItem.profile.city}
                        </SaathText>
                      </View>
                    </Pressable>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                      <View style={{ flex: 1 }}>
                        <SaathButton
                          label="Accept"
                          size="sm"
                          onPress={() => respondToInterest(reqItem.interestId, 'accept')}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <SaathButton
                          label="Decline"
                          variant="ghost"
                          size="sm"
                          onPress={() => respondToInterest(reqItem.interestId, 'decline')}
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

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
          <Pressable
            onPress={() => router.push(`/profile/${item.id}`)}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 14,
              marginBottom: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <SaathImage
              source={item.photos[0]}
              fallbackName={item.name}
              accentColor={item.accentColor}
              initialsSize={22}
              style={{ width: 60, height: 60, borderRadius: 30 }}
            />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <SaathText variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {item.name}, {item.age}
                </SaathText>
                {item.verified ? (
                  <View
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 9,
                      backgroundColor: '#F5B82E',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Sparkles size={10} color="#1E1018" />
                  </View>
                ) : null}
              </View>
              <SaathText variant="muted" numberOfLines={1} style={{ fontSize: 12.5 }}>
                {item.profession || 'Professional'} · {item.city || 'India'}
              </SaathText>
              <SaathText variant="caption" numberOfLines={1} style={{ fontSize: 12, marginTop: 1 }}>
                {[item.religion, item.height, item.education].filter(Boolean).join(' · ')}
              </SaathText>
              <SaathText
                variant="caption"
                color={colors.rose}
                style={{ fontWeight: '700', fontSize: 12, marginTop: 3 }}
              >
                {item.matchPercentage}% match
              </SaathText>
            </View>
            <Pressable
              onPress={() => {
                ensureChatThread(item.id);
                router.push(`/chat/${item.id}`);
              }}
              accessibilityLabel={`Message ${item.name}`}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: '#E11D64',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MessageCircle size={20} color="#FFFFFF" />
            </Pressable>
          </Pressable>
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
