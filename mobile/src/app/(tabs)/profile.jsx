import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  Bell,
  Crown,
  ImagePlus,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import { VerifiedBadge } from '@/components/common/Badge';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathImage } from '@/components/common/SaathImage';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ProfileSectionCard } from '@/components/profile/ProfileSectionCard';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { profileService } from '@/services/profile.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateAge } from '@/utils/date';
import { calculateProfileCompletion } from '@/utils/matching';

export default function MyProfileScreen() {
  const { colors } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const subscription = useAppStore((s) => s.subscription);
  const notifications = useAppStore((s) => s.notifications);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const setRegistrationStep = useAppStore((s) => s.setRegistrationStep);
  const setIsEditingFromProfile = useAppStore((s) => s.setIsEditingFromProfile);
  const showToast = useAppStore((s) => s.showToast);

  const { picking, pickFromLibrary } = usePhotoPicker();

  const completionPct = calculateProfileCompletion(userProfile);
  const age = calculateAge(userProfile.dob);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const openStepEditor = (stepIndex) => {
    setIsEditingFromProfile(true);
    setRegistrationStep(stepIndex);
    router.push('/(onboarding)/register');
  };

  const handleAddPhoto = async () => {
    const uri = await pickFromLibrary();
    if (!uri) return;
    try {
      const uploadRes = await profileService.uploadDemoPhoto(uri);
      const nextPhotos = Array.isArray(uploadRes?.data?.photos)
        ? uploadRes.data.photos
        : [...userProfile.photos, uploadRes?.data?.url || uri];
      await updateUserProfile({ photos: nextPhotos });
      showToast('Photo added');
    } catch {
      await updateUserProfile({ photos: [...userProfile.photos, uri] });
      showToast('Photo added locally');
    }
  };

  const handleRemovePhoto = async (index) => {
    const next = userProfile.photos.filter((_, i) => i !== index);
    await updateUserProfile({ photos: next });
    showToast('Photo removed');
  };

  const handleVerifyDemo = async () => {
    const res = await profileService.requestDemoVerification();
    if (res.success) {
      await updateUserProfile({ verificationStatus: 'verified' });
      showToast('Demo Verified badge enabled');
    }
  };

  return (
    <ScreenContainer bottomPadding={30}>
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <SaathText variant="h1">My Profile</SaathText>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityLabel="Notifications"
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <Bell size={19} color={colors.purple} />
            {unreadCount > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: 7,
                  right: 8,
                  width: 8,
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: colors.rose,
                }}
              />
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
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
            <Settings size={19} color={colors.purple} />
          </Pressable>
        </View>
      </View>

      {/* Profile Header Card */}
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ProfileAvatar
            source={userProfile.photos[0]}
            name={userProfile.fullName || 'Laventra Member'}
            size={76}
            online
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <SaathText variant="h2">
                {userProfile.fullName || 'Laventra Member'}
                {age ? `, ${age}` : ''}
              </SaathText>
              {userProfile.verificationStatus === 'verified' ? (
                <VerifiedBadge />
              ) : null}
            </View>
            <SaathText variant="muted" style={{ marginTop: 2 }}>
              {[userProfile.profession, userProfile.city].filter(Boolean).join(' · ') ||
                'Add profession & city'}
            </SaathText>
            <SaathText variant="caption" color={colors.purple} style={{ marginTop: 4 }}>
              Plan: {subscription.currentTier.toUpperCase()} (Demo)
            </SaathText>
          </View>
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
              Profile Completion: {completionPct}%
            </SaathText>
            {userProfile.verificationStatus !== 'verified' ? (
              <Pressable onPress={handleVerifyDemo}>
                <SaathText variant="caption" color={colors.rose}>
                  Enable Demo Verified →
                </SaathText>
              </Pressable>
            ) : null}
          </View>
          <ProgressBar percentage={completionPct} height={8} />
        </View>
      </View>

      {/* Photo Manager */}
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
            marginBottom: 10,
          }}
        >
          <SaathText variant="bodySemibold" style={{ fontSize: 16 }}>
            Photo Gallery ({userProfile.photos.length})
          </SaathText>
          <Pressable
            onPress={handleAddPhoto}
            disabled={picking}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <ImagePlus size={16} color={colors.rose} />
            <SaathText variant="bodySemibold" color={colors.rose} style={{ fontSize: 13.5 }}>
              {picking ? 'Opening...' : 'Add Photo'}
            </SaathText>
          </Pressable>
        </View>

        {userProfile.photos.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            {userProfile.photos.map((uri, idx) => (
              <View key={`${uri}_${idx}`} style={{ position: 'relative' }}>
                <SaathImage
                  source={uri}
                  fallbackName={userProfile.fullName || 'Member'}
                  initialsSize={24}
                  style={{
                    width: 88,
                    height: 112,
                    borderRadius: 14,
                    backgroundColor: colors.soft,
                  }}
                />
                <Pressable
                  onPress={() => handleRemovePhoto(idx)}
                  style={{
                    position: 'absolute',
                    top: 5,
                    right: 5,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: 'rgba(0,0,0,0.65)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={12} color="#FFFFFF" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : (
          <SaathText variant="muted" style={{ fontSize: 13.5 }}>
            No photos uploaded yet. Tap &ldquo;Add Photo&rdquo; to pick from your gallery.
          </SaathText>
        )}
      </View>

      {/* Laventra Premium Banner */}
      <LinearGradient
        colors={colors.premiumGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 20,
          padding: 18,
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Crown size={18} color={colors.gold} />
          <SaathText variant="h3" color="#FFFFFF">
            Laventra Membership
          </SaathText>
        </View>
        <SaathText variant="body" color="rgba(255,255,255,0.9)" style={{ fontSize: 14, marginBottom: 12 }}>
          Unlock verified contacts, unlimited interests, and profile spotlights. Plans starting from ₹49/mo via Cashfree.
        </SaathText>
        <SaathButton
          label="Explore Plans"
          variant="gold"
          size="sm"
          fullWidth={false}
          onPress={() => router.push('/membership')}
        />
      </LinearGradient>

      {/* Editable Profile Sections */}
      <ProfileSectionCard
        title="Basic Information"
        onEdit={() => openStepEditor(0)}
        rows={[
          { label: 'Created For', value: userProfile.profileFor },
          { label: 'Gender', value: userProfile.gender },
          { label: 'Height', value: userProfile.height },
          { label: 'City', value: userProfile.city },
          { label: 'Marital Status', value: userProfile.maritalStatus },
        ]}
      />

      <ProfileSectionCard
        title="What I'm Looking For"
        onEdit={() => openStepEditor(1)}
        rows={[
          {
            label: 'Relationship Goal',
            value: userProfile.relationshipGoal || 'Not selected yet',
          },
          {
            label: 'Profile Visibility',
            value: userProfile.showRelationshipGoal !== false ? 'Shown on profile' : 'Hidden',
          },
        ]}
      />

      <ProfileSectionCard
        title="Religion & Community"
        onEdit={() => openStepEditor(2)}
        rows={[
          { label: 'Religion', value: userProfile.religion },
          { label: 'Community', value: userProfile.community },
          { label: 'Mother Tongue', value: userProfile.motherTongue },
          { label: 'Manglik', value: userProfile.manglik },
        ]}
      />

      <ProfileSectionCard
        title="Education & Career"
        onEdit={() => openStepEditor(3)}
        rows={[
          { label: 'Education', value: userProfile.education },
          { label: 'Profession', value: userProfile.profession },
          { label: 'Annual Income', value: userProfile.annualIncome },
        ]}
      />

      <ProfileSectionCard
        title="Family Information"
        onEdit={() => openStepEditor(4)}
        rows={[
          { label: 'Family Type', value: userProfile.familyType },
          { label: 'Family Status', value: userProfile.familyStatus },
          { label: 'Siblings', value: userProfile.siblings },
        ]}
      />

      <ProfileSectionCard
        title="Lifestyle & Bio"
        onEdit={() => openStepEditor(5)}
        rows={[
          { label: 'Diet', value: userProfile.diet },
          { label: 'Smoking', value: userProfile.smoking },
          { label: 'Drinking', value: userProfile.drinking },
          { label: 'Hobbies', value: userProfile.hobbies.join(', ') },
          { label: 'About Me', value: userProfile.aboutMe },
        ]}
      />

      <ProfileSectionCard
        title="Partner Preferences"
        onEdit={() => openStepEditor(6)}
        rows={[
          {
            label: 'Age Range',
            value: `${userProfile.partnerAgeMin} – ${userProfile.partnerAgeMax} yrs`,
          },
          { label: 'Religion', value: userProfile.partnerReligion },
          { label: 'Preferred City', value: userProfile.partnerCity || 'Any city' },
          { label: 'Education', value: userProfile.partnerEducation },
        ]}
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: colors.surface,
          borderRadius: 16,
          padding: 14,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <ShieldCheck
          size={18}
          color={
            userProfile.verificationStatus === 'verified'
              ? colors.success
              : colors.muted
          }
        />
        <SaathText variant="caption" style={{ flex: 1 }}>
          Verification Status: {userProfile.verificationStatus.toUpperCase()} (Demo only — no real ID documents stored)
        </SaathText>
      </View>
    </ScreenContainer>
  );
}
