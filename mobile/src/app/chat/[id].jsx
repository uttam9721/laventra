import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Ban, Check, CheckCheck, Pencil, Send, Trash2, X } from 'lucide-react-native';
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
  const editMessage = useAppStore((s) => s.editMessage);
  const deleteMessage = useAppStore((s) => s.deleteMessage);
  const clearChat = useAppStore((s) => s.clearChat);

  const [draft, setDraft] = useState('');
  const [editingMsg, setEditingMsg] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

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
    const trimmed = draft.trim();
    if (!trimmed || !profile) return;
    if (editingMsg) {
      setDraft('');
      const target = editingMsg;
      setEditingMsg(null);
      if (trimmed !== target.text) {
        const ok = await editMessage(profile.id, target.id, trimmed);
        if (!ok) Alert.alert('Could not edit', 'Unable to edit message right now.');
      }
      return;
    }
    setDraft('');
    await sendMessage(profile.id, trimmed);
    setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
  };

  const handleStartEdit = (msg) => {
    setActionMsg(null);
    setEditingMsg({ id: msg.id, text: msg.text });
    setDraft(msg.text || '');
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleDelete = async (msg, scope) => {
    setActionMsg(null);
    if (!profile) return;
    const ok = await deleteMessage(profile.id, msg.id, scope);
    if (!ok) {
      Alert.alert('Could not delete', 'Unable to delete message right now.');
    }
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

        {messages.length > 0 ? (
          <Pressable
            onPress={() => {
              Alert.alert(
                'Clear this chat?',
                'All messages in this conversation will be deleted for you.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Clear chat',
                    style: 'destructive',
                    onPress: () => clearChat(profile.id),
                  },
                ],
              );
            }}
            accessibilityLabel="Clear chat"
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: colors.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Trash2 size={17} color={colors.rose} />
          </Pressable>
        ) : null}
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
            const isDeleted = Boolean(item.deleted);
            return (
              <Pressable
                onLongPress={() => setActionMsg(item)}
                delayLongPress={250}
                style={({ pressed }) => ({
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
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                {isDeleted ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ban size={13} color={isMe ? 'rgba(255,255,255,0.8)' : colors.muted} />
                    <SaathText
                      variant="body"
                      color={isMe ? 'rgba(255,255,255,0.85)' : colors.muted}
                      style={{ fontSize: 13.5, fontStyle: 'italic' }}
                    >
                      {isMe ? 'You deleted this message' : 'This message was deleted'}
                    </SaathText>
                  </View>
                ) : (
                  <SaathText
                    variant="body"
                    color={isMe ? '#FFFFFF' : colors.ink}
                    style={{ fontSize: 15, lineHeight: 21 }}
                  >
                    {item.text}
                  </SaathText>
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 4,
                    marginTop: 3,
                  }}
                >
                  {item.edited && !isDeleted ? (
                    <SaathText
                      variant="caption"
                      color={isMe ? 'rgba(255,255,255,0.78)' : colors.muted}
                      style={{ fontSize: 10, fontStyle: 'italic' }}
                    >
                      Edited
                    </SaathText>
                  ) : null}
                  <SaathText
                    variant="caption"
                    color={isMe ? 'rgba(255,255,255,0.78)' : colors.muted}
                    style={{ fontSize: 10.5 }}
                  >
                    {formatShortTime(item.createdAt)}
                  </SaathText>
                  {isMe && !isDeleted ? (
                    item.read ? (
                      <CheckCheck size={14} color="#7DD3FC" />
                    ) : (
                      <Check size={13} color="rgba(255,255,255,0.78)" />
                    )
                  ) : null}
                </View>
              </Pressable>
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
        <View>
          {editingMsg ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 8,
                backgroundColor: colors.soft,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pencil size={14} color={colors.rose} />
                <View style={{ flex: 1 }}>
                  <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700' }}>
                    Editing message
                  </SaathText>
                  <SaathText variant="caption" color={colors.muted} numberOfLines={1}>
                    {editingMsg.text}
                  </SaathText>
                </View>
              </View>
              <Pressable
                onPress={() => {
                  setEditingMsg(null);
                  setDraft('');
                }}
                style={{ padding: 4 }}
              >
                <X size={16} color={colors.muted} />
              </Pressable>
            </View>
          ) : null}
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
              ref={inputRef}
              value={draft}
              onChangeText={setDraft}
              placeholder={editingMsg ? 'Edit your message...' : 'Write a message...'}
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
              accessibilityLabel={editingMsg ? 'Save edit' : 'Send message'}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: draft.trim() ? colors.rose : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {editingMsg ? <Check size={18} color="#FFFFFF" /> : <Send size={18} color="#FFFFFF" />}
            </Pressable>
          </View>
        </View>
        )}
      </KeyboardAvoidingView>

      {/* Message Actions Modal (Long Press) */}
      <Modal
        visible={Boolean(actionMsg)}
        transparent
        animationType="fade"
        onRequestClose={() => setActionMsg(null)}
      >
        <Pressable
          onPress={() => setActionMsg(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.45)',
            justifyContent: 'flex-end',
            padding: 16,
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              padding: 16,
              gap: 8,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SaathText variant="bodySemibold" style={{ marginBottom: 4 }}>
              Message Options
            </SaathText>
            {actionMsg?.sender === 'me' && !actionMsg?.deleted ? (
              <>
                <Pressable
                  onPress={() => handleStartEdit(actionMsg)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: colors.bg,
                  }}
                >
                  <Pencil size={17} color={colors.ink} />
                  <SaathText variant="bodySemibold">Edit Message</SaathText>
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(actionMsg, 'everyone')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: 'rgba(220,38,38,0.08)',
                  }}
                >
                  <Trash2 size={17} color="#DC2626" />
                  <SaathText variant="bodySemibold" color="#DC2626">
                    Delete for Everyone
                  </SaathText>
                </Pressable>
              </>
            ) : null}
            {actionMsg ? (
              <Pressable
                onPress={() => handleDelete(actionMsg, 'me')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  backgroundColor: 'rgba(220,38,38,0.06)',
                }}
              >
                <Trash2 size={17} color="#DC2626" />
                <SaathText variant="bodySemibold" color="#DC2626">
                  Delete for Me
                </SaathText>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => setActionMsg(null)}
              style={{
                alignItems: 'center',
                paddingVertical: 10,
                marginTop: 2,
              }}
            >
              <SaathText variant="bodySemibold" color={colors.muted}>
                Cancel
              </SaathText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
