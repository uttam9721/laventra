import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  BellOff,
  CheckCheck,
  ChevronRight,
  Eye,
  Heart,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { formatRelativeTime } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

const NOTIF_META = {
  new_interest: { Icon: Heart, color: '#E11D64', bg: 'rgba(225, 29, 100, 0.14)' },
  accepted_interest: { Icon: Sparkles, color: '#E8A317', bg: 'rgba(232, 163, 23, 0.16)' },
  new_message: { Icon: MessageCircle, color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.15)' },
  profile_view: { Icon: Eye, color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.14)' },
  verification_update: { Icon: ShieldCheck, color: '#16A34A', bg: 'rgba(22, 163, 74, 0.15)' },
};

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'interests', label: 'Interests' },
  { id: 'messages', label: 'Messages' },
];

export default function NotificationsScreen() {
  const { colors, isDark } = useAppTheme();
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const clearNotifications = useAppStore((s) => s.clearNotifications);
  const [activeFilter, setActiveFilter] = useState('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const sections = useMemo(() => {
    const filtered = notifications.filter((item) => {
      if (activeFilter === 'unread') return !item.read;
      if (activeFilter === 'interests') {
        return item.type === 'new_interest' || item.type === 'accepted_interest';
      }
      if (activeFilter === 'messages') return item.type === 'new_message';
      return true;
    });
    const unread = filtered.filter((n) => !n.read);
    const earlier = filtered.filter((n) => n.read);
    return [
      ...(unread.length > 0 ? [{ title: `New (${unread.length})`, data: unread }] : []),
      ...(earlier.length > 0 ? [{ title: 'Earlier', data: earlier }] : []),
    ];
  }, [notifications, activeFilter]);

  const handlePressNotification = (item) => {
    markNotificationRead(item.id);
    if (item.type === 'new_message' && item.profileId) {
      router.push(`/chat/${item.profileId}`);
    } else if (
      (item.type === 'new_interest' ||
        item.type === 'accepted_interest' ||
        item.type === 'profile_view') &&
      item.profileId
    ) {
      router.push(`/profile/${item.profileId}`);
    }
  };

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
          gap: 10,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <Pressable
            onPress={() => safeGoBack('/(tabs)')}
            accessibilityLabel="Go back"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={20} color={colors.ink} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <SaathText variant="h1" numberOfLines={1}>
              Notifications
            </SaathText>
            <SaathText variant="caption" color={unreadCount > 0 ? colors.rose : colors.muted}>
              {unreadCount > 0 ? `${unreadCount} unread update${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
            </SaathText>
          </View>
        </View>

        {notifications.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={markAllNotificationsRead}
              accessibilityLabel="Mark all read"
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCheck size={18} color={colors.purple} />
            </Pressable>
            <Pressable
              onPress={clearNotifications}
              accessibilityLabel="Clear notifications"
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trash2 size={18} color={colors.rose} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Filter Pills */}
      {notifications.length > 0 ? (
        <View style={{ marginBottom: 12 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingRight: 8 }}
          >
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveFilter(tab.id)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 99,
                    backgroundColor: active ? colors.rose : colors.surface,
                    borderWidth: 1,
                    borderColor: active ? colors.rose : colors.border,
                  }}
                >
                  <SaathText
                    variant="caption"
                    color={active ? '#FFFFFF' : colors.ink}
                    style={{ fontWeight: active ? '700' : '600', fontSize: 13 }}
                  >
                    {tab.label}
                  </SaathText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: 28, flexGrow: 1 }}
        renderSectionHeader={({ section: { title } }) => (
          <SaathText
            variant="caption"
            color={colors.muted}
            style={{
              fontSize: 12.5,
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              marginTop: 6,
              marginBottom: 8,
            }}
          >
            {title}
          </SaathText>
        )}
        renderItem={({ item }) => {
          const meta = NOTIF_META[item.type] ?? {
            Icon: Sparkles,
            color: colors.rose,
            bg: 'rgba(194, 24, 91, 0.14)',
          };
          const { Icon } = meta;
          const isUnread = !item.read;

          return (
            <Pressable
              onPress={() => handlePressNotification(item)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: isUnread ? colors.soft : colors.surface,
                borderRadius: 18,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: isUnread
                  ? isDark
                    ? 'rgba(255, 111, 165, 0.35)'
                    : 'rgba(194, 24, 91, 0.25)'
                  : colors.border,
              }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: meta.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={20} color={meta.color} />
              </View>

              <View style={{ flex: 1 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <SaathText
                    variant="bodySemibold"
                    style={{ fontSize: 14.5, flex: 1 }}
                    numberOfLines={1}
                  >
                    {item.title}
                  </SaathText>
                  <SaathText variant="caption" color={colors.muted} style={{ fontSize: 11.5 }}>
                    {formatRelativeTime(item.createdAt)}
                  </SaathText>
                </View>

                <SaathText
                  variant="muted"
                  style={{ fontSize: 13, marginTop: 3, lineHeight: 18 }}
                  numberOfLines={2}
                >
                  {item.body}
                </SaathText>
              </View>

              {isUnread ? (
                <View
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: colors.rose,
                  }}
                />
              ) : item.profileId ? (
                <ChevronRight size={16} color={colors.muted} />
              ) : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderRadius: 24,
              padding: 28,
              borderWidth: 1,
              borderColor: colors.border,
              marginTop: 8,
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
              <BellOff size={28} color={colors.purple} />
            </View>
            <SaathText variant="h3" style={{ marginBottom: 6 }}>
              {activeFilter === 'all' ? 'No notifications yet' : `No ${activeFilter} notifications`}
            </SaathText>
            <SaathText variant="muted" style={{ textAlign: 'center', marginBottom: 18 }}>
              Updates on interests, messages, and profile views will appear here.
            </SaathText>
            <SaathButton
              label="Discover Matches"
              size="sm"
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
        }
      />
    </ScreenContainer>
  );
}
