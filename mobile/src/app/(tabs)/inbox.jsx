import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, HeartHandshake, MessageCircle } from 'lucide-react-native';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { formatRelativeTime } from '@/utils/date';

export default function InboxScreen() {
  const { colors } = useAppTheme();
  const interests = useAppStore((s) => s.interests);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const chatThreads = useAppStore((s) => s.chatThreads);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const respondToInterest = useAppStore((s) => s.respondToInterest);

  const pendingReceived = interests.filter(
    (i) =>
      i.direction === 'received' &&
      i.status === 'pending' &&
      !blockedIds.includes(i.profileId),
  );
  const sentPending = interests.filter(
    (i) =>
      i.direction === 'sent' &&
      i.status === 'pending' &&
      !blockedIds.includes(i.profileId),
  );
  const visibleThreads = chatThreads.filter(
    (t) => !blockedIds.includes(t.profileId),
  );

  return (
    <ScreenContainer bottomPadding={28}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <SaathText variant="h1">Inbox</SaathText>
        <Pressable
          onPress={() => router.push('/interests')}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: colors.soft,
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 99,
          }}
        >
          <HeartHandshake size={15} color={colors.rose} />
          <SaathText variant="caption" color={colors.purple}>
            All Interests ({interests.length})
          </SaathText>
        </Pressable>
      </View>

      {/* Received Interests Section */}
      <View style={{ marginBottom: 20 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <SaathText variant="bodySemibold" style={{ fontSize: 16 }}>
            Received Interests ({pendingReceived.length})
          </SaathText>
          <Pressable onPress={() => router.push('/interests')}>
            <SaathText variant="caption" color={colors.rose}>
              Manage →
            </SaathText>
          </Pressable>
        </View>

        {pendingReceived.length > 0 ? (
          pendingReceived.map((item) => {
            const p = matchService.getProfileById(item.profileId, remoteCandidates);
            if (!p) return null;
            return (
              <View
                key={item.id}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 14,
                  marginBottom: 10,
                }}
              >
                <Pressable
                  onPress={() => router.push(`/profile/${p.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                >
                  <ProfileAvatar
                    source={p.photos[0]}
                    name={p.name}
                    accentColor={p.accentColor}
                    size={54}
                    online={p.online}
                  />
                  <View style={{ flex: 1 }}>
                    <SaathText variant="bodySemibold">
                      {p.name}, {p.age}
                    </SaathText>
                    <SaathText variant="muted" numberOfLines={1}>
                      {p.profession} · {p.city}
                    </SaathText>
                    {item.note ? (
                      <SaathText
                        variant="caption"
                        numberOfLines={2}
                        style={{ marginTop: 3 }}
                      >
                        &ldquo;{item.note}&rdquo;
                      </SaathText>
                    ) : null}
                  </View>
                </Pressable>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  <View style={{ flex: 1 }}>
                    <SaathButton
                      label="Decline"
                      variant="ghost"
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
                </View>
              </View>
            );
          })
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SaathText variant="muted">
              No pending interest requests right now.
            </SaathText>
          </View>
        )}
      </View>

      {/* Conversations List */}
      <View style={{ marginBottom: 20 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <SaathText variant="bodySemibold" style={{ fontSize: 16 }}>
            Conversations ({visibleThreads.length})
          </SaathText>
          <SaathText variant="caption">Demo Local Chat</SaathText>
        </View>

        {visibleThreads.length > 0 ? (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: 'hidden',
            }}
          >
            {visibleThreads.map((thread, idx) => {
              const p = matchService.getProfileById(thread.profileId, remoteCandidates);
              if (!p) return null;
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <Pressable
                  key={thread.id}
                  onPress={() => router.push(`/chat/${p.id}`)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderBottomWidth: idx < visibleThreads.length - 1 ? 1 : 0,
                    borderBottomColor: colors.border,
                  }}
                >
                  <ProfileAvatar
                    source={p.photos[0]}
                    name={p.name}
                    accentColor={p.accentColor}
                    size={54}
                    online={p.online}
                  />
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <SaathText variant="bodySemibold" numberOfLines={1} style={{ flex: 1 }}>
                        {p.name}
                      </SaathText>
                      <SaathText variant="caption">
                        {formatRelativeTime(thread.updatedAt)}
                      </SaathText>
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginTop: 2,
                      }}
                    >
                      <SaathText
                        variant="muted"
                        numberOfLines={1}
                        style={{ flex: 1, fontSize: 13.5 }}
                      >
                        {lastMsg ? `${lastMsg.sender === 'me' ? 'You: ' : ''}${lastMsg.text}` : 'Tap to message'}
                      </SaathText>
                      {thread.unreadCount > 0 ? (
                        <View
                          style={{
                            minWidth: 20,
                            height: 20,
                            borderRadius: 99,
                            backgroundColor: colors.rose,
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 6,
                          }}
                        >
                          <SaathText variant="caption" color="#FFFFFF" style={{ fontSize: 11 }}>
                            {thread.unreadCount}
                          </SaathText>
                        </View>
                      ) : (
                        <ChevronRight size={16} color={colors.muted} />
                      )}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 18,
              padding: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <MessageCircle size={24} color={colors.muted} />
            <SaathText variant="muted" style={{ textAlign: 'center', marginTop: 8 }}>
              Conversations open automatically as soon as an interest is accepted.
            </SaathText>
          </View>
        )}
      </View>

      {/* Sent Waiting Summary */}
      {sentPending.length > 0 ? (
        <View style={{ marginBottom: 8 }}>
          <SaathText variant="bodySemibold" style={{ fontSize: 16, marginBottom: 10 }}>
            Sent & Awaiting Reply ({sentPending.length})
          </SaathText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {sentPending.map((item) => {
              const p = matchService.getProfileById(item.profileId, remoteCandidates);
              if (!p) return null;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => router.push(`/profile/${p.id}`)}
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 16,
                    padding: 12,
                    width: 148,
                    alignItems: 'center',
                  }}
                >
                  <ProfileAvatar
                    source={p.photos[0]}
                    name={p.name}
                    accentColor={p.accentColor}
                    size={52}
                  />
                  <SaathText
                    variant="bodySemibold"
                    numberOfLines={1}
                    style={{ marginTop: 8, fontSize: 14 }}
                  >
                    {p.name}
                  </SaathText>
                  <SaathText variant="caption" numberOfLines={1}>
                    {p.city}
                  </SaathText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </ScreenContainer>
  );
}
