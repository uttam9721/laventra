import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Ban,
  ChevronRight,
  Flag,
  HelpCircle,
  LogOut,
  Pencil,
  Shield,
  Trash2,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathText } from '@/components/common/SaathText';
import { SegmentControl } from '@/components/forms/SegmentControl';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { ENV } from '@/constants/env';
import {
  HELP_SUPPORT_TEXT,
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/legal';
import { CANDIDATE_PROFILES } from '@/data/profiles';
import { useApi } from '@/context/ApiContext';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { safeGoBack } from '@/utils/navigation';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { baseUrl, serverStatus, checkHealth, refreshData } = useApi();
  const showToast = useAppStore((s) => s.showToast);
  const privacy = useAppStore((s) => s.privacy);
  const notificationPrefs = useAppStore((s) => s.notificationPrefs);
  const themePreference = useAppStore((s) => s.themePreference);
  const updatePrivacy = useAppStore((s) => s.updatePrivacy);
  const updateNotificationPrefs = useAppStore((s) => s.updateNotificationPrefs);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const setRegistrationStep = useAppStore((s) => s.setRegistrationStep);
  const setIsEditingFromProfile = useAppStore((s) => s.setIsEditingFromProfile);
  const blockedIds = useAppStore((s) => s.blockedIds);
  const reportedIds = useAppStore((s) => s.reportedIds);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const unblockProfile = useAppStore((s) => s.unblockProfile);
  const logout = useAppStore((s) => s.logout);
  const deleteDemoAccount = useAppStore((s) => s.deleteDemoAccount);

  const [infoSheet, setInfoSheet] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [remoteBlocked, setRemoteBlocked] = useState([]);
  const [remoteReported, setRemoteReported] = useState([]);
  const [loadingSafety, setLoadingSafety] = useState(!ENV.USE_MOCK_API);

  useEffect(() => {
    if (ENV.USE_MOCK_API) return;
    let active = true;
    Promise.all([
      matchService.getBlockedProfilesRemote().catch(() => null),
      matchService.getReportedProfilesRemote().catch(() => null),
    ])
      .then(([blk, rpt]) => {
        if (!active) return;
        if (blk?.success && Array.isArray(blk.data)) setRemoteBlocked(blk.data);
        if (rpt?.success && Array.isArray(rpt.data)) setRemoteReported(rpt.data);
      })
      .finally(() => {
        if (active) setLoadingSafety(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allLocalPool = useMemo(() => {
    const map = new Map();
    const localList = Array.isArray(CANDIDATE_PROFILES) ? CANDIDATE_PROFILES : [];
    const remoteList = Array.isArray(remoteCandidates) ? remoteCandidates : [];
    [...localList, ...remoteList].forEach((p) => {
      if (p?.id) map.set(p.id, p);
    });
    return map;
  }, [remoteCandidates]);

  const blockedProfiles = useMemo(() => {
    const safeBlockedIds = Array.isArray(blockedIds) ? blockedIds : [];
    if (!ENV.USE_MOCK_API && remoteBlocked.length > 0) {
      return remoteBlocked.filter((p) => safeBlockedIds.includes(p.id) || remoteBlocked.some((r) => r.id === p.id));
    }
    return safeBlockedIds.map((id) => allLocalPool.get(id) || { id, name: 'Blocked Member', city: 'thelaventra' });
  }, [remoteBlocked, blockedIds, allLocalPool]);

  const reportedProfiles = useMemo(() => {
    const safeReportedIds = Array.isArray(reportedIds) ? reportedIds : [];
    if (!ENV.USE_MOCK_API && remoteReported.length > 0) {
      return remoteReported;
    }
    return safeReportedIds.map((id) => ({
      ...(allLocalPool.get(id) || { id, name: 'Reported Member', city: 'thelaventra' }),
      reportReason: 'Reported',
    }));
  }, [remoteReported, reportedIds, allLocalPool]);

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

      {/* Blocked & Reported Profiles */}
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
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Shield size={17} color={colors.rose} />
            <SaathText variant="h3">Blocked & Reported</SaathText>
          </View>
          <SaathText variant="caption" color={colors.muted}>
            {loadingSafety ? 'Loading...' : `${blockedProfiles.length} blocked · ${reportedProfiles.length} reported`}
          </SaathText>
        </View>
        <SaathText variant="caption" style={{ marginBottom: 12 }}>
          Profiles you have blocked or reported are listed here. You can unblock profiles anytime.
        </SaathText>

        {/* Blocked Sub-section */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Ban size={13} color={colors.rose} />
          <SaathText variant="bodySemibold" style={{ fontSize: 13 }}>
            Blocked Profiles ({blockedProfiles.length})
          </SaathText>
        </View>
        {blockedProfiles.length === 0 ? (
          <SaathText variant="caption" color={colors.muted} style={{ marginBottom: 12 }}>
            No blocked profiles.
          </SaathText>
        ) : (
          <View style={{ gap: 8, marginBottom: 14 }}>
            {blockedProfiles.map((p) => (
              <View
                key={`blk_${p.id}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 10,
                  borderRadius: 14,
                  backgroundColor: colors.bg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <SaathImage
                    source={p.photo || p.photos?.[0]}
                    fallbackName={p.name}
                    accentColor={p.accentColor}
                    initialsSize={14}
                    style={{ width: 38, height: 38, borderRadius: 19 }}
                  />
                  <View style={{ flex: 1 }}>
                    <SaathText variant="bodySemibold" numberOfLines={1}>
                      {p.name}{p.age ? `, ${p.age}` : ''}
                    </SaathText>
                    <SaathText variant="caption" numberOfLines={1}>
                      {p.city || 'Member'}
                    </SaathText>
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    unblockProfile(p.id);
                    setRemoteBlocked((prev) => prev.filter((item) => item.id !== p.id));
                  }}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 99,
                    backgroundColor: colors.roseSoft,
                  }}
                >
                  <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700' }}>
                    Unblock
                  </SaathText>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Reported Sub-section */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <Flag size={13} color="#D97706" />
          <SaathText variant="bodySemibold" style={{ fontSize: 13 }}>
            Reported Profiles ({reportedProfiles.length})
          </SaathText>
        </View>
        {reportedProfiles.length === 0 ? (
          <SaathText variant="caption" color={colors.muted}>
            No reported profiles.
          </SaathText>
        ) : (
          <View style={{ gap: 8 }}>
            {reportedProfiles.map((p) => (
              <View
                key={`rpt_${p.id}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 10,
                  borderRadius: 14,
                  backgroundColor: colors.bg,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <SaathImage
                    source={p.photo || p.photos?.[0]}
                    fallbackName={p.name}
                    accentColor={p.accentColor}
                    initialsSize={14}
                    style={{ width: 38, height: 38, borderRadius: 19 }}
                  />
                  <View style={{ flex: 1 }}>
                    <SaathText variant="bodySemibold" numberOfLines={1}>
                      {p.name}{p.age ? `, ${p.age}` : ''}
                    </SaathText>
                    <SaathText variant="caption" numberOfLines={1}>
                      {p.reportReason || 'Reported'}
                    </SaathText>
                  </View>
                </View>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 99,
                    backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  }}
                >
                  <SaathText variant="caption" color="#B45309" style={{ fontWeight: '700' }}>
                    Reported
                  </SaathText>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* API Connection Status (Axios + Context API) */}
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
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 4,
          }}
        >
          <SaathText variant="h3">Backend API</SaathText>
          <SaathText
            variant="caption"
            color={serverStatus === 'online' ? colors.success : colors.rose}
          >
            {serverStatus.toUpperCase()}
          </SaathText>
        </View>
        <SaathText variant="caption" style={{ marginBottom: 10 }}>
          {baseUrl}
        </SaathText>
        <SaathButton
          label="Test Connection & Sync"
          variant="ghost"
          size="sm"
          onPress={async () => {
            const ok = await checkHealth();
            if (ok) {
              await refreshData();
              showToast('Connected to Laventra server');
            } else {
              showToast('Server unreachable — check EXPO_PUBLIC_API_BASE_URL');
            }
          }}
        />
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
          variant="outline"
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
              : 'Laventra Privacy Policy'
        }
      >
        {infoSheet === 'help' ? (
          <SaathText variant="body" style={{ lineHeight: 23, marginBottom: 14 }}>
            {HELP_SUPPORT_TEXT}
          </SaathText>
        ) : (
          <View style={{ gap: 14, marginBottom: 16 }}>
            <SaathText variant="caption">
              Effective Date: {LEGAL_EFFECTIVE_DATE}
            </SaathText>
            {(infoSheet === 'terms'
              ? TERMS_OF_SERVICE_SECTIONS
              : PRIVACY_POLICY_SECTIONS
            ).map((sec) => (
              <View key={sec.title} style={{ gap: 4 }}>
                <SaathText variant="bodySemibold" style={{ fontSize: 15 }}>
                  {sec.title}
                </SaathText>
                <SaathText variant="body" style={{ fontSize: 14, lineHeight: 21 }}>
                  {sec.body}
                </SaathText>
              </View>
            ))}
          </View>
        )}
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
