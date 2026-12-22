import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check, CheckCheck, Send } from 'lucide-react-native';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { SaathText } from '@/components/common/SaathText';
import { ENV } from '@/constants/env';
import { chatService } from '@/services/chat.service';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { formatShortTime } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams();
  const profileId = Array.isArray(id) ? id[0] : id;

  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const chatThreads = useAppStore((s) => s.chatThreads);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const ensureChatThread = useAppStore((s) => s.ensureChatThread);
  const markThreadRead = useAppStore((s) => s.markThreadRead);
  const sendMessage = useAppStore((s) => s.sendMessage);

  const [draft, setDraft] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const listRef = useRef(null);

  const profile = matchService.getProfileById(profileId, remoteCandidates);
  const thread = chatThreads.find((t) => t.profileId === profileId);

  useEffect(() => {
    if (!profile) return;
    const threadId = ensureChatThread(profile.id);
    markThreadRead(threadId);
  }, [profile, ensureChatThread, markThreadRead]);

  // Live 2s sync while chat thread is open so Web -> Mobile messages arrive automatically
  useEffect(() => {
    if (ENV.USE_MOCK_API || !profileId) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await chatService.fetchThreads();
        if (!active || !res?.success || !Array.isArray(res.data)) return;
        useAppStore.setState({ chatThreads: res.data });
        const updatedThread = res.data.find((t) => t.profileId === profileId);
        if (updatedThread && updatedThread.unreadCount > 0) {
          markThreadRead(updatedThread.id);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    const timer = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [profileId, markThreadRead]);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      setKeyboardVisible(true);
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const messages = thread?.messages ?? [];
  const isBlocked = blockedIds.includes(profileId);

  const handleSend = async () => {
    if (!draft.trim() || !profile) return;
    const text = draft;
    setDraft('');
    await sendMessage(profile.id, text);
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  if (!profile) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <SaathText variant="h2">Conversation not found</SaathText>
      </SafeAreaView>
    );
  }

  const chatModeLabel = ENV.USE_MOCK_API ? 'Demo Chat' : 'thelaventra Chat';

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      {/* Chat Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 16,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <Pressable
          onPress={() => safeGoBack('/(tabs)/inbox')}
          accessibilityLabel="Back to Inbox"
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={19} color={colors.purple} />
        </Pressable>

        <Pressable
          onPress={() => router.push(`/profile/${profile.id}`)}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <ProfileAvatar
            source={profile.photos[0]}
            name={profile.name}
            accentColor={profile.accentColor}
            size={42}
            online={profile.online}
          />
          <View style={{ flex: 1 }}>
            <SaathText variant="bodySemibold" numberOfLines={1}>
              {profile.name}
            </SaathText>
            <SaathText
              variant="caption"
              color={profile.online ? colors.success : colors.muted}
            >
              {profile.online
                ? `Online · ${chatModeLabel}`
                : `${profile.lastActive} · ${chatModeLabel}`}
            </SaathText>
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.bg }}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 16,
            gap: 10,
            flexGrow: 1,
            justifyContent: 'flex-end',
          }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const isMe = item.sender === 'me';
            return (
              <View
                style={{
                  alignSelf: isMe ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  backgroundColor: isMe ? colors.rose : colors.surface,
                  borderWidth: isMe ? 0 : 1,
                  borderColor: colors.border,
                  borderRadius: 18,
                  borderBottomRightRadius: isMe ? 4 : 18,
                  borderBottomLeftRadius: isMe ? 18 : 4,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                }}
              >
                <SaathText
                  variant="body"
                  color={isMe ? '#FFFFFF' : colors.ink}
                  style={{ fontSize: 15, lineHeight: 21 }}
                >
                  {item.text}
                </SaathText>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 4,
                    marginTop: 3,
                  }}
                >
                  <SaathText
                    variant="caption"
                    color={isMe ? 'rgba(255,255,255,0.78)' : colors.muted}
                    style={{ fontSize: 10.5 }}
                  >
                    {formatShortTime(item.createdAt)}
                  </SaathText>
                  {isMe ? (
                    item.read ? (
                      <CheckCheck size={14} color="#7DD3FC" />
                    ) : (
                      <Check size={13} color="rgba(255,255,255,0.78)" />
                    )
                  ) : null}
                </View>
              </View>
            );
          }}
        />

        {/* Composer */}
        {isBlocked ? (
          <View
            style={{
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 14),
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              alignItems: 'center',
            }}
          >
            <SaathText variant="caption" color="#DC2626" style={{ fontWeight: '600', textAlign: 'center' }}>
              Chat restricted. You have blocked this profile.
            </SaathText>
          </View>
        ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingHorizontal: 14,
            paddingTop: 10,
            paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 12),
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor={colors.muted}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            style={{
              flex: 1,
              backgroundColor: colors.bg,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 99,
              paddingHorizontal: 16,
              paddingVertical: 10,
              fontFamily: FONT_FAMILIES.sans,
              fontSize: 15,
              color: colors.ink,
              maxHeight: 100,
            }}
          />
          <Pressable
            onPress={handleSend}
            accessibilityRole="button"
            accessibilityLabel="Send message"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: draft.trim() ? colors.rose : colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Send size={18} color="#FFFFFF" />
          </Pressable>
        </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
