import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Heart,
  MapPin,
  MessageCircle,
  MoreVertical,
  Send,
  Star,
} from 'lucide-react-native';
import { MatchBadge, VerifiedBadge } from '@/components/common/Badge';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathText } from '@/components/common/SaathText';
import { ReportBlockModal } from '@/components/modals/ReportBlockModal';
import { ProfileSectionCard } from '@/components/profile/ProfileSectionCard';
import { matchService } from '@/services/match.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateMatchPercentage } from '@/utils/matching';
import { safeGoBack } from '@/utils/navigation';

const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ProfileDetailScreen() {
  const { id } = useLocalSearchParams();
  const profileId = Array.isArray(id) ? id[0] : id;

  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const userProfile = useAppStore((s) => s.userProfile);
  const remoteCandidates = useAppStore((s) => s.remoteCandidates);
  const shortlistedIds = useAppStore((s) => s.shortlistedIds);
  const interests = useAppStore((s) => s.interests);
  const toggleShortlist = useAppStore((s) => s.toggleShortlist);
  const sendInterest = useAppStore((s) => s.sendInterest);
  const sendSuperLike = useAppStore((s) => s.sendSuperLike);
  const subscription = useAppStore((s) => s.subscription);
  const showToast = useAppStore((s) => s.showToast);
  const blockProfile = useAppStore((s) => s.blockProfile);
  const reportProfile = useAppStore((s) => s.reportProfile);
  const ensureChatThread = useAppStore((s) => s.ensureChatThread);

  const [activePhoto, setActivePhoto] = useState(0);
  const [safetyOpen, setSafetyOpen] = useState(false);

  const profile = useMemo(
    () => matchService.getProfileById(profileId, remoteCandidates),
    [profileId, remoteCandidates],
  );

  if (!profile) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <SaathText variant="h2" style={{ marginBottom: 10 }}>
          Profile not found
        </SaathText>
        <SaathButton label="Go Back" fullWidth={false} onPress={() => safeGoBack('/(tabs)')} />
      </SafeAreaView>
    );
  }

  const matchPct = calculateMatchPercentage(profile, userProfile);
  const isShortlisted = shortlistedIds.includes(profile.id);
  const relatedInterest = interests.find((i) => i.profileId === profile.id);
  const isAccepted = relatedInterest?.status === 'accepted';
  const isSent = relatedInterest?.direction === 'sent';

  const gallery = profile.photos.length > 0 ? profile.photos : [null];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 96, 110) }}
      >
        {/* Image Gallery */}
        <View style={{ height: 380, position: 'relative', backgroundColor: profile.accentColor }}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActivePhoto(idx);
            }}
          >
            {gallery.map((photo, idx) => (
              <View key={idx} style={{ width: SCREEN_WIDTH, height: 380 }}>
                <SaathImage
                  source={photo}
                  fallbackName={profile.name}
                  accentColor={profile.accentColor}
                  initialsSize={76}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 18, marginTop: 6, marginBottom: 18 }}>
          <Pressable
            onPress={() => setSafetyOpen(true)}
            style={{
              flex: 1,
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(245, 158, 11, 0.35)',
              borderRadius: 14,
              paddingVertical: 11,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SaathText variant="bodySemibold" color="#D97706" style={{ fontSize: 13 }}>
              Report Profile
            </SaathText>
          </Pressable>
          <Pressable
            onPress={() => setSafetyOpen(true)}
            style={{
              flex: 1,
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(239, 68, 68, 0.35)',
              borderRadius: 14,
              paddingVertical: 11,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SaathText variant="bodySemibold" color="#DC2626" style={{ fontSize: 13 }}>
              Block Profile
            </SaathText>
          </Pressable>
        </View>
      </ScrollView>

          {/* Overlay Top Navigation */}
          <View
            style={{
              position: 'absolute',
              top: Math.max(insets.top + 8, 16),
              left: 16,
              right: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
            }}
          >
            <Pressable
              onPress={() => safeGoBack('/(tabs)')}
              accessibilityLabel="Back"
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: 'rgba(20, 8, 26, 0.56)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft size={20} color="#FFFFFF" />
            </Pressable>

            <Pressable
              onPress={() => setSafetyOpen(true)}
              accessibilityLabel="Block or report profile"
              style={{
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: 'rgba(20, 8, 26, 0.56)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MoreVertical size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Gallery Dots + Badges */}
          <View
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <MatchBadge percentage={matchPct} />
            {gallery.length > 1 ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {gallery.map((_, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: activePhoto === idx ? 18 : 7,
                      height: 7,
                      borderRadius: 99,
                      backgroundColor:
                        activePhoto === idx ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                    }}
                  />
                ))}
              </View>
            ) : null}
            {profile.verified ? <VerifiedBadge /> : <View />}
          </View>
        </View>

        {/* Body Content */}
        <View style={{ paddingHorizontal: 18, paddingTop: 18 }}>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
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
                gap: 8,
              }}
            >
              <SaathText variant="h1" style={{ flex: 1 }}>
                {profile.name}, {profile.age}
              </SaathText>
              <SaathText
                variant="caption"
                color={profile.online ? colors.success : colors.muted}
              >
                {profile.lastActive}
              </SaathText>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginTop: 4,
              }}
            >
              <MapPin size={15} color={colors.muted} />
              <SaathText variant="muted">
                {profile.city}, {profile.state} · Profile for {profile.profileCreatedFor}
              </SaathText>
            </View>

            <View style={{ marginTop: 14 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <SaathText variant="bodySemibold" style={{ fontSize: 14 }}>
                  Compatibility Score
                </SaathText>
                <SaathText variant="bodySemibold" color={colors.rose} style={{ fontSize: 14 }}>
                  {matchPct}% Match
                </SaathText>
              </View>
              <ProgressBar percentage={matchPct} height={9} />
            </View>

            <SaathText variant="body" style={{ marginTop: 14, lineHeight: 23 }}>
              {profile.bio}
            </SaathText>
          </View>

          <ProfileSectionCard
            title="Basic & Cultural Details"
            rows={[
              ...(profile.relationshipGoal
                ? [{ label: 'Looking For', value: profile.relationshipGoal }]
                : []),
              { label: 'Height', value: profile.height },
              { label: 'Marital Status', value: profile.maritalStatus },
              { label: 'Religion', value: profile.religion },
              { label: 'Community', value: profile.community },
              { label: 'Mother Tongue', value: profile.motherTongue },
              { label: 'Manglik', value: profile.manglik },
            ]}
          />

          <ProfileSectionCard
            title="Education & Career"
            rows={[
              { label: 'Profession', value: profile.profession },
              { label: 'Organization', value: profile.companyOrUnit },
              { label: 'Education', value: profile.education },
              { label: 'Annual Income', value: profile.annualIncome },
            ]}
          />

          <ProfileSectionCard
            title="Family Details"
            rows={[
              { label: 'Family Type', value: profile.familyType },
              { label: 'Family Status', value: profile.familyStatus },
              { label: 'Siblings', value: profile.siblings },
            ]}
          />

          <ProfileSectionCard
            title="Lifestyle & Hobbies"
            rows={[
              { label: 'Diet', value: profile.diet },
              { label: 'Smoking', value: profile.smoking },
              { label: 'Drinking', value: profile.drinking },
              { label: 'Hobbies', value: profile.hobbies.join(', ') },
            ]}
          />

          <ProfileSectionCard
            title="Partner Preferences"
            rows={[{ label: 'Looking For', value: profile.partnerSummary }]}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 18, marginTop: 6, marginBottom: 18 }}>
          <Pressable
            onPress={() => setSafetyOpen(true)}
            style={{
              flex: 1,
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(245, 158, 11, 0.35)',
              borderRadius: 14,
              paddingVertical: 11,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SaathText variant="bodySemibold" color="#D97706" style={{ fontSize: 13 }}>
              Report Profile
            </SaathText>
          </Pressable>
          <Pressable
            onPress={() => setSafetyOpen(true)}
            style={{
              flex: 1,
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              borderWidth: 1,
              borderColor: 'rgba(239, 68, 68, 0.35)',
              borderRadius: 14,
              paddingVertical: 11,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SaathText variant="bodySemibold" color="#DC2626" style={{ fontSize: 13 }}>
              Block Profile
            </SaathText>
          </Pressable>
        </View>
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 14,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 12),
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Pressable
          onPress={() => toggleShortlist(profile.id)}
          accessibilityLabel={isShortlisted ? 'Liked' : 'Like'}
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: isShortlisted ? colors.rose : colors.border,
            backgroundColor: isShortlisted ? colors.soft : colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Heart
            size={20}
            color={colors.rose}
            fill={isShortlisted ? colors.rose : 'transparent'}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            const res = sendSuperLike(profile.id);
            if (res?.upgradeRequired) router.push('/membership');
          }}
          accessibilityLabel="Super Like"
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: 'rgba(245, 184, 46, 0.55)',
            backgroundColor: 'rgba(245, 184, 46, 0.16)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Star size={20} color="#F5B82E" fill="#F5B82E" />
        </Pressable>

        <Pressable
          onPress={() => {
            const tier = String(subscription?.currentTier || 'free').toLowerCase();
            if (tier === 'free') {
              showToast('Chat requires Silver or higher plan. Upgrade to continue.');
              router.push('/membership');
              return;
            }
            ensureChatThread(profile.id);
            router.push(`/chat/${profile.id}`);
          }}
          accessibilityLabel="Chat"
          style={{
            width: 46,
            height: 46,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MessageCircle size={20} color={colors.purple} />
        </Pressable>

        <View style={{ flex: 1 }}>
          {isAccepted ? (
            <SaathButton
              label="Mutual Match"
              leftIcon={<MessageCircle size={16} color="#FFFFFF" />}
              onPress={() => {
                const tier = String(subscription?.currentTier || 'free').toLowerCase();
                if (tier === 'free') {
                  showToast('Chat requires Silver or higher plan.');
                  router.push('/membership');
                  return;
                }
                ensureChatThread(profile.id);
                router.push(`/chat/${profile.id}`);
              }}
            />
          ) : (
            <SaathButton
              label={isSent ? 'Interest Sent' : 'Send Interest'}
              variant={isSent ? 'muted' : 'primary'}
              disabled={isSent}
              leftIcon={!isSent ? <Send size={15} color="#FFFFFF" /> : undefined}
              onPress={() => {
                const res = sendInterest(profile.id);
                if (res?.upgradeRequired) router.push('/membership');
              }}
            />
          )}
        </View>
      </View>

      <ReportBlockModal
        visible={safetyOpen}
        profileName={profile.name}
        onClose={() => setSafetyOpen(false)}
        onBlock={() => {
          blockProfile(profile.id);
          safeGoBack('/(tabs)');
        }}
        onReport={(reason) => reportProfile(profile.id, reason)}
      />
    </View>
  );
}
