import React, { useMemo } from 'react';
import { Pressable, SectionList, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  BellOff,
  CheckCheck,
  Eye,
  Heart,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { formatRelativeTime } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

const NOTIF_ICON = {
  new_interest: Heart,
  accepted_interest: Sparkles,
  new_message: MessageCircle,
  profile_view: Eye,
  verification_update: ShieldCheck,
};

export default function NotificationsScreen() {
  const { colors } = useAppTheme();
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const clearNotifications = useAppStore((s) => s.clearNotifications);

  const handlePressNotification = (item) => {
    markNotificationRead(item.id);
    if (item.type === 'new_message' && item.profileId) {
      router.push(`/chat/${item.profileId}`);
    } else if (
      (item.type === 'new_interest' || item.type === 'accepted_interest') &&
      item.profileId
    ) {
      router.push(`/profile/${item.profileId}`);
    } else if (item.type === 'profile_view' && item.profileId) {
      router.push(`/profile/${item.profileId}`);
    }
  };

  return (
    <ScreenContainer scroll={false} bottomPadding={0}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            onPress={() => safeGoBack('/(tabs)')}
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
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>
          <SaathText variant="h1">Notifications</SaathText>
        </View>

        {notifications.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={markAllNotificationsRead}
              accessibilityLabel="Mark all read"
              style={{
                padding: 9,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <CheckCheck size={18} color={colors.purple} />
            </Pressable>
            <Pressable
              onPress={clearNotifications}
              accessibilityLabel="Clear notifications"
              style={{
                padding: 9,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Trash2 size={18} color={colors.rose} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {(() => {
        const unread = notifications.filter((n) => !n.read);
        const earlier = notifications.filter((n) => n.read);
        const sections = [
          ...(unread.length > 0 ? [{ title: 'New', data: unread }] : []),
          ...(earlier.length > 0 ? [{ title: 'Earlier', data: earlier }] : []),
        ];
        return (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={{ paddingBottom: 28, flexGrow: 1 }}
            renderSectionHeader={({ section: { title } }) => (
              <SaathText
                variant="bodySemibold"
                color={colors.muted}
                style={{ fontSize: 13, marginTop: 8, marginBottom: 8 }}
              >
                {title}
              </SaathText>
            )}
            renderItem={({ item }) => {
              const Icon = NOTIF_ICON[item.type] ?? Sparkles;
              return (
                <Pressable
                  onPress={() => handlePressNotification(item)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: item.read ? 'transparent' : colors.soft,
                    borderRadius: 18,
                    padding: 14,
                    marginBottom: 8,
                    borderWidth: item.read ? 0 : 1,
                    borderColor: item.read ? 'transparent' : colors.border,
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      backgroundColor: colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Icon size={18} color={colors.rose} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SaathText variant="bodySemibold" style={{ fontSize: 14 }}>
                      {item.title}
                    </SaathText>
                    <SaathText variant="muted" style={{ fontSize: 13, marginTop: 2 }}>
                      {item.body}
                    </SaathText>
                    <SaathText variant="caption" color={colors.muted} style={{ fontSize: 11.5, marginTop: 4 }}>
                      {formatRelativeTime(item.createdAt)}
                    </SaathText>
                  </View>
                  {!item.read ? (
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: colors.rose,
                      }}
                    />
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
                  borderRadius: 20,
                  padding: 28,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <BellOff size={28} color={colors.muted} />
                <SaathText variant="h3" style={{ marginTop: 12, marginBottom: 4 }}>
                  No notifications
                </SaathText>
                <SaathText variant="muted" style={{ textAlign: 'center' }}>
                  Updates on interests, messages, and profile views will appear here.
                </SaathText>
              </View>
            }
          />
        );
      })()}
    </ScreenContainer>
  );
}
