import React, { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, MessageCircle } from 'lucide-react-native';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { formatRelativeTime } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

const INTEREST_TABS = [
  { key: 'received', label: 'Received' },
  { key: 'sent', label: 'Sent' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'declined', label: 'Declined' },
];

export default function InterestsScreen() {
  const { colors } = useAppTheme();
  const interests = useAppStore((s) => s.interests);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const respondToInterest = useAppStore((s) => s.respondToInterest);
  const ensureChatThread = useAppStore((s) => s.ensureChatThread);

  const [tab, setTab] = useState('received');

  const filtered = interests.filter((item) => {
    if (blockedIds.includes(item.profileId)) return false;
    if (tab === 'received') return item.direction === 'received' && item.status === 'pending';
    if (tab === 'sent') return item.direction === 'sent' && item.status === 'pending';
    if (tab === 'accepted') return item.status === 'accepted';
    return item.status === 'declined';
  });

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <Pressable
          onPress={() => safeGoBack('/(tabs)/inbox')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={20} color={colors.purple} />
        </Pressable>
        <SaathText variant="h1">Interests</SaathText>
      </View>

      {/* 4 Segment Tabs */}
      <View
        style={{
          flexDirection: 'row',
          gap: 6,
          marginBottom: 16,
          backgroundColor: colors.surface,
          padding: 4,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        {INTEREST_TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setTab(t.key)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: active ? colors.purple : 'transparent',
                alignItems: 'center',
              }}
            >
              <SaathText
                variant="caption"
                color={
                  active
                    ? colors.isDark
                      ? '#120A16'
                      : '#FFFFFF'
                    : colors.muted
                }
              >
                {t.label}
              </SaathText>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 28, flexGrow: 1 }}
        renderItem={({ item }) => {
          const p = matchService.getProfileById(item.profileId, remoteCandidates);
          if (!p) return null;
          return (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: colors.border,
                marginBottom: 12,
              }}
            >
              <Pressable
                onPress={() => router.push(`/profile/${p.id}`)}
                style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}
              >
                <ProfileAvatar
                  source={p.photos[0]}
                  name={p.name}
                  accentColor={p.accentColor}
                  size={56}
                  online={p.online}
                />
                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <SaathText variant="bodySemibold">
                      {p.name}, {p.age}
                    </SaathText>
                    <SaathText variant="caption">
                      {formatRelativeTime(item.updatedAt)}
                    </SaathText>
                  </View>
                  <SaathText variant="muted" numberOfLines={1}>
                    {p.profession} · {p.city}
                  </SaathText>
                  {item.note ? (
                    <SaathText variant="caption" style={{ marginTop: 3 }}>
                      &ldquo;{item.note}&rdquo;
                    </SaathText>
                  ) : null}
                </View>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <View style={{ flex: 1 }}>
                  <SaathButton
                    label="View Profile"
                    variant="ghost"
                    size="sm"
                    onPress={() => router.push(`/profile/${p.id}`)}
                  />
                </View>
                {tab === 'received' ? (
                  <>
                    <View style={{ flex: 1 }}>
                      <SaathButton
                        label="Decline"
                        variant="outline"
                        size="sm"
                        onPress={() => respondToInterest(item.id, 'decline')}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <SaathButton
                        label="Accept"
                        size="sm"
                        onPress={() => respondToInterest(item.id, 'accept')}
                      />
                    </View>
                  </>
                ) : null}
                {tab === 'accepted' ? (
                  <View style={{ flex: 1 }}>
                    <SaathButton
                      label="Chat"
                      size="sm"
                      leftIcon={<MessageCircle size={15} color="#FFFFFF" />}
                      onPress={() => {
                        ensureChatThread(p.id);
                        router.push(`/chat/${p.id}`);
                      }}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              padding: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SaathText variant="h3" style={{ marginBottom: 4 }}>
              No {tab} interests
            </SaathText>
            <SaathText variant="muted" style={{ textAlign: 'center' }}>
              Explore profiles in Home or Search to send new interests.
            </SaathText>
          </View>
        }
      />
    </ScreenContainer>
  );
}
