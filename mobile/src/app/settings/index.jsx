import React, { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  HelpCircle,
  LogOut,
  Pencil,
  Shield,
  Trash2,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { SegmentControl } from '@/components/forms/SegmentControl';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { safeGoBack } from '@/utils/navigation';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const privacy = useAppStore((s) => s.privacy);
  const notificationPrefs = useAppStore((s) => s.notificationPrefs);
  const themePreference = useAppStore((s) => s.themePreference);
  const updatePrivacy = useAppStore((s) => s.updatePrivacy);
  const updateNotificationPrefs = useAppStore((s) => s.updateNotificationPrefs);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const setRegistrationStep = useAppStore((s) => s.setRegistrationStep);
  const setIsEditingFromProfile = useAppStore((s) => s.setIsEditingFromProfile);
  const logout = useAppStore((s) => s.logout);
  const deleteDemoAccount = useAppStore((s) => s.deleteDemoAccount);

  const [infoSheet, setInfoSheet] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const renderToggleRow = (label, subtitle, value, onChange) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
      }}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <SaathText variant="bodyMedium">{label}</SaathText>
        {subtitle ? <SaathText variant="caption">{subtitle}</SaathText> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.rose }}
        thumbColor="#FFFFFF"
      />
    </View>
  );

  return (
    <ScreenContainer bottomPadding={34}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <Pressable
          onPress={() => safeGoBack('/(tabs)/profile')}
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
        <SaathText variant="h1">Settings</SaathText>
      </View>

      {/* Account Shortcut */}
      <Pressable
        onPress={() => {
          setIsEditingFromProfile(true);
          setRegistrationStep(0);
          router.push('/(onboarding)/register');
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.surface,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pencil size={18} color={colors.rose} />
          <View>
            <SaathText variant="bodySemibold">Edit Matrimonial Profile</SaathText>
            <SaathText variant="caption">Update basic info, family, career & preferences</SaathText>
          </View>
        </View>
        <ChevronRight size={18} color={colors.muted} />
      </Pressable>

      {/* Appearance */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 12,
        }}
      >
        <SaathText variant="h3" style={{ marginBottom: 10 }}>
          Appearance
        </SaathText>
        <SegmentControl
          options={['light', 'dark', 'system']}
          value={themePreference}
          onChange={(pref) => setThemePreference(pref)}
        />
      </View>

      {/* Privacy Settings */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Shield size={18} color={colors.purple} />
          <SaathText variant="h3">Privacy Controls</SaathText>
        </View>

        {renderToggleRow(
          'Profile Visibility',
          'Allow verified members to discover your profile',
          privacy.profileVisible,
          (v) => updatePrivacy({ profileVisible: v }),
        )}

        {renderToggleRow(
          'Hide Phone Number',
          'Keep your mobile number hidden until mutual interest',
          privacy.hidePhoneNumber,
          (v) => updatePrivacy({ hidePhoneNumber: v }),
        )}

        <View style={{ marginTop: 8 }}>
          <SegmentControl
            label="Photo Privacy"
            options={['everyone', 'matches_only', 'on_request']}
            value={privacy.photoPrivacy}
            onChange={(photoPrivacy) => updatePrivacy({ photoPrivacy })}
          />
        </View>
      </View>

      {/* Notification Preferences */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 12,
        }}
      >
        <SaathText variant="h3" style={{ marginBottom: 6 }}>
          Notification Preferences
        </SaathText>
        {renderToggleRow(
          'Push Notifications',
          'Enable local & push match alerts',
          notificationPrefs.pushEnabled,
          (v) => updateNotificationPrefs({ pushEnabled: v }),
        )}
        {renderToggleRow(
          'New Interests',
          undefined,
          notificationPrefs.newInterests,
          (v) => updateNotificationPrefs({ newInterests: v }),
        )}
        {renderToggleRow(
          'Accepted Interests',
          undefined,
          notificationPrefs.acceptedInterests,
          (v) => updateNotificationPrefs({ acceptedInterests: v }),
        )}
        {renderToggleRow(
          'Messages',
          undefined,
          notificationPrefs.messages,
          (v) => updateNotificationPrefs({ messages: v }),
        )}
        {renderToggleRow(
          'Profile Views',
          undefined,
          notificationPrefs.profileViews,
          (v) => updateNotificationPrefs({ profileViews: v }),
        )}
      </View>

      {/* Help & Legal */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 16,
          overflow: 'hidden',
        }}
      >
        {[
          { key: 'help', label: 'Help & Support' },
          { key: 'terms', label: 'Terms of Service' },
          { key: 'privacy', label: 'Privacy Policy' },
        ].map((item, idx) => (
          <Pressable
            key={item.key}
            onPress={() => setInfoSheet(item.key)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 16,
              borderBottomWidth: idx < 2 ? 1 : 0,
              borderBottomColor: colors.border,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <HelpCircle size={17} color={colors.muted} />
              <SaathText variant="bodyMedium">{item.label}</SaathText>
            </View>
            <ChevronRight size={17} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 10 }}>
        <SaathButton
          label="Logout"
          variant="ghost"
          leftIcon={<LogOut size={16} color={colors.purple} />}
          onPress={async () => {
            await logout();
            router.replace('/(auth)/welcome');
          }}
        />
        <SaathButton
          label="Delete Demo Account & Reset Data"
          variant="outline"
          leftIcon={<Trash2 size={16} color={colors.danger} />}
          onPress={() => setDeleteConfirmOpen(true)}
        />
      </View>

      <BottomSheetModal
        visible={infoSheet !== null}
        onClose={() => setInfoSheet(null)}
        title={
          infoSheet === 'help'
            ? 'Help & Support'
            : infoSheet === 'terms'
              ? 'Terms of Service'
              : 'Privacy Policy'
        }
      >
        <SaathText variant="body" style={{ lineHeight: 23, marginBottom: 14 }}>
          {infoSheet === 'help'
            ? 'Need assistance with your Laventra profile? Contact support anytime or update your preferences in Settings.'
            : infoSheet === 'terms'
              ? 'Laventra is a marriage matchmaking platform strictly for individuals aged 18+. Respectful family conduct is expected across all profiles and chats.'
              : 'All profile details, shortlisted matches, and demo chats remain stored locally on your device in this frontend-only release. No real Aadhaar/PAN documents or payment details are collected.'}
        </SaathText>
        <SaathButton label="Close" variant="ghost" onPress={() => setInfoSheet(null)} />
      </BottomSheetModal>

      <BottomSheetModal
        visible={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Demo Account?"
      >
        <SaathText variant="body" style={{ marginBottom: 16 }}>
          This will permanently erase your local demo profile, shortlist, interests, and chat threads from this device.
        </SaathText>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <SaathButton
              label="Cancel"
              variant="ghost"
              onPress={() => setDeleteConfirmOpen(false)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <SaathButton
              label="Delete Data"
              variant="danger"
              onPress={async () => {
                setDeleteConfirmOpen(false);
                await deleteDemoAccount();
                router.replace('/(auth)/welcome');
              }}
            />
          </View>
        </View>
      </BottomSheetModal>
    </ScreenContainer>
  );
}
