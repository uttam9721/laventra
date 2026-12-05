import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bookmark,
  Compass,
  HeartHandshake,
  MessageCircleHeart,
  Search,
  UserRound,
} from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';

const TAB_CONFIG = {
  index: { label: 'Home', Icon: Compass },
  search: { label: 'Search', Icon: Search },
  matches: { label: 'Matches', Icon: HeartHandshake },
  shortlist: { label: 'Shortlist', Icon: Bookmark },
  inbox: { label: 'Inbox', Icon: MessageCircleHeart },
  profile: { label: 'Profile', Icon: UserRound },
};

export function CustomTabBar({
  state,
  emitter,
  navigateToTab,
  navigation,
  insets: tabInsets,
}) {
  const { colors } = useAppTheme();
  const safeInsets = useSafeAreaInsets();
  const bottomInset = tabInsets?.bottom ?? safeInsets.bottom ?? 0;

  const interests = useAppStore((s) => s.interests);
  const chatThreads = useAppStore((s) => s.chatThreads);
  const shortlistedIds = useAppStore((s) => s.shortlistedIds);
  const notifications = useAppStore((s) => s.notifications);

  const pendingReceivedCount = interests.filter(
    (i) => i.direction === 'received' && i.status === 'pending',
  ).length;
  const unreadChatCount = chatThreads.reduce((sum, t) => sum + t.unreadCount, 0);
  const inboxBadge = pendingReceivedCount + unreadChatCount;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingTop: 8,
        paddingBottom: Math.max(bottomInset, 8),
        paddingHorizontal: 6,
      }}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const meta = TAB_CONFIG[route.name] ?? {
          label: route.name,
          Icon: Compass,
        };
        const { Icon } = meta;

        let badgeCount = 0;
        if (route.name === 'inbox') badgeCount = inboxBadge;
        if (route.name === 'shortlist') badgeCount = shortlistedIds.length;
        if (route.name === 'profile') badgeCount = unreadNotifCount;

        const onPress = () => {
          const eventPayload = {
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          };
          const event = emitter?.emit
            ? emitter.emit(eventPayload)
            : navigation?.emit
              ? navigation.emit(eventPayload)
              : { defaultPrevented: false };

          if (!isFocused && !event?.defaultPrevented) {
            if (typeof navigateToTab === 'function') {
              navigateToTab(route.key);
            } else if (navigation?.navigate) {
              navigation.navigate(route.name);
            } else {
              const targetPath =
                route.name === 'index' ? '/(tabs)' : `/(tabs)/${route.name}`;
              router.navigate(targetPath);
            }
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={meta.label}
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 4,
              position: 'relative',
            }}
          >
            <View
              style={{
                paddingHorizontal: 14,
                paddingVertical: 5,
                borderRadius: 99,
                backgroundColor: isFocused ? colors.soft : 'transparent',
                position: 'relative',
              }}
            >
              <Icon
                size={21}
                color={isFocused ? colors.rose : colors.muted}
                strokeWidth={isFocused ? 2.3 : 1.9}
              />
              {badgeCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: 4,
                    minWidth: 17,
                    height: 17,
                    borderRadius: 99,
                    backgroundColor: colors.rose,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 4,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: FONT_FAMILIES.semibold,
                      fontSize: 10,
                      color: '#FFFFFF',
                    }}
                  >
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text
              numberOfLines={1}
              style={{
                marginTop: 2,
                fontFamily: isFocused ? FONT_FAMILIES.semibold : FONT_FAMILIES.sans,
                fontSize: 11.5,
                color: isFocused ? colors.rose : colors.muted,
              }}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
