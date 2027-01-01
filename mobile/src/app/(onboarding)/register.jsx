import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Animated, { FadeInRight } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Heart,
  ImagePlus,
  Lock,
  Trash2,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ChipGroup } from '@/components/forms/ChipGroup';
import { SegmentControl } from '@/components/forms/SegmentControl';
import { SelectField } from '@/components/forms/SelectField';
import { TextInputField } from '@/components/forms/TextInputField';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { LiveSelfieModal, SELFIE_FILTERS } from '@/components/modals/LiveSelfieModal';
import {
  DIET_OPTIONS,
  EDUCATION_OPTIONS,
  FAMILY_STATUS_OPTIONS,
  FAMILY_TYPE_OPTIONS,
  GENDER_OPTIONS,
  HABIT_OPTIONS,
  HEIGHT_OPTIONS,
  HOBBY_OPTIONS,
  INCOME_OPTIONS,
  INDIA_CITIES_BY_STATE,
  INDIA_STATES,
  MANGLIK_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  POPULAR_CITIES,
  PROFILE_FOR_OPTIONS,
  RELATIONSHIP_GOAL_OPTIONS,
  RELIGION_OPTIONS,
  SIBLING_OPTIONS,
  STEP_TITLES,
} from '@/constants/options';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { STEP_SCHEMAS } from '@/schemas';
import { profileService } from '@/services/profile.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import {
  calculateAge,
  formatDobDisplay,
  formatDobInput,
  getDobValidationError,
  parseDobToIso,
} from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

const TOTAL_STEPS = STEP_TITLES.length; // 8
const ACCENT = '#B51E5E';

const STEP_SUBTITLES = [
  'Tell us who this profile is for and basic details (minimum age 18).',
  'Pick one. You can change it anytime.',
  'Help families understand your cultural and spiritual background.',
  'Share your education and career journey.',
  'Indian marriages bring families together — share a brief overview.',
  'Your lifestyle, hobbies, and a short personal introduction.',
  'Set your partner preferences for better match percentages.',
  'Add a profile photo and complete your verification consent.',
];

const STEP_HERO_COPY = [
  {
    title: 'Tell us a little about yourself.',
    sub: 'Share who this profile is for, your age, height, and city.',
  },
  {
    title: 'Start with what you want.',
    sub: 'Saying it early helps you meet people who want the same thing.',
  },
  {
    title: 'Share your roots & traditions.',
    sub: 'Help families understand your cultural and spiritual background.',
  },
  {
    title: 'Your education & career.',
    sub: 'Share your qualifications, profession, and annual income.',
  },
  {
    title: 'Family comes first.',
    sub: 'Share your family setup, status, and siblings.',
  },
  {
    title: 'Lifestyle & your story.',
    sub: 'Daily habits, hobbies, and a warm personal introduction.',
  },
  {
    title: 'Who you hope to meet.',
    sub: 'Set your partner preferences for better compatibility.',
  },
  {
    title: 'Put your best smile forward.',
    sub: 'Verify with a live selfie or gallery photo and accept consent.',
  },
];

export default function RegisterWizardScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const isWideDesktop = screenWidth >= 860;
  const { colors, isDark } = useAppTheme();
  const userProfile = useAppStore((s) => s.userProfile);
  const step = useAppStore((s) => s.registrationStep);
  const setRegistrationStep = useAppStore((s) => s.setRegistrationStep);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
  const completeRegistration = useAppStore((s) => s.completeRegistration);
  const isEditingFromProfile = useAppStore((s) => s.isEditingFromProfile);
  const setIsEditingFromProfile = useAppStore((s) => s.setIsEditingFromProfile);
  const showToast = useAppStore((s) => s.showToast);

  const { picking, pickFromLibrary } = usePhotoPicker();
  const [liveSelfieOpen, setLiveSelfieOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentSchema = STEP_SCHEMAS[step] || STEP_SCHEMAS[0];

  const buildDefaults = (profile) => ({
    profileFor: profile.profileFor || 'Self',
    fullName: profile.fullName || '',
    gender: profile.gender === 'Female' ? 'Female' : 'Male',
    dob: formatDobDisplay(profile.dob),
    height: profile.height || '5\'8"',
    city: profile.city || '',
    state: profile.state || '',
    maritalStatus: profile.maritalStatus || 'Never married',
    relationshipGoal: profile.relationshipGoal || '',
    showRelationshipGoal: profile.showRelationshipGoal !== false,
    religion: profile.religion || 'Hindu',
    community: profile.community || '',
    motherTongue: profile.motherTongue || 'Hindi',
    manglik: profile.manglik || 'No',
    education: profile.education || 'Graduate (B.Tech / B.Com / B.A. / B.Sc)',
    profession: profile.profession || '',
    annualIncome: profile.annualIncome || '₹10–20 LPA',
    familyType: profile.familyType || 'Nuclear',
    familyStatus: profile.familyStatus || 'Upper Middle',
    siblings: profile.siblings || '1 Sibling',
    diet: profile.diet || 'Vegetarian',
    smoking: profile.smoking || 'No',
    drinking: profile.drinking || 'No',
    hobbies: Array.isArray(profile.hobbies) ? profile.hobbies : ['Travel', 'Music'],
    aboutMe: profile.aboutMe || '',
    partnerAgeMin: String(profile.partnerAgeMin ?? 22),
    partnerAgeMax: String(profile.partnerAgeMax ?? 30),
    partnerReligion: profile.partnerReligion || 'Any',
    partnerCity: profile.partnerCity || '',
    partnerEducation: profile.partnerEducation || 'Graduate',
    liveSelfieCaptured: Boolean(
      profile.liveSelfiePhoto || (profile.photos && profile.photos.length > 0),
    ),
    consentAccepted: Boolean(profile.consentAccepted),
  });

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(currentSchema),
    defaultValues: buildDefaults(userProfile),
  });

  useEffect(() => {
    reset(buildDefaults(userProfile));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, reset]);

  const handleBack = () => {
    if (step > 0) {
      setRegistrationStep(step - 1);
      return;
    }
    if (isEditingFromProfile) {
      setIsEditingFromProfile(false);
      safeGoBack('/(tabs)/profile');
      return;
    }
    router.replace('/(auth)/login');
  };

  const handleStepSubmit = async (values) => {
    setSaving(true);
    try {
      const patch = { ...values };
      if (values.dob) {
        patch.dob = parseDobToIso(values.dob) || values.dob;
      }
      if (values.partnerAgeMin !== undefined) {
        patch.partnerAgeMin = Number(values.partnerAgeMin);
      }
      if (values.partnerAgeMax !== undefined) {
        patch.partnerAgeMax = Number(values.partnerAgeMax);
      }
      patch.registrationStep = step < TOTAL_STEPS - 1 ? step + 1 : 0;

      await updateUserProfile(patch);

      if (step < TOTAL_STEPS - 1) {
        setRegistrationStep(step + 1);
        return;
      }

      await completeRegistration();
      if (isEditingFromProfile) {
        showToast('Profile updated!');
        router.replace('/(tabs)/profile');
      } else {
        router.replace('/(onboarding)/complete');
      }
    } catch (err) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to save profile details. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddPhoto = async () => {
    const uri = await pickFromLibrary();
    if (!uri) return;
    let finalUrl = uri;
    try {
      const uploaded = await profileService.uploadDemoPhoto(uri);
      if (uploaded?.success && uploaded.data?.url) {
        finalUrl = uploaded.data.url;
      }
    } catch {
      // Fallback to local URI
    }
    const currentPhotos = Array.isArray(userProfile.photos) ? userProfile.photos : [];
    const nextPhotos = currentPhotos.includes(finalUrl)
      ? currentPhotos
      : [...currentPhotos, finalUrl];
    await updateUserProfile({ photos: nextPhotos });
    setValue('liveSelfieCaptured', true, { shouldValidate: true });
    showToast('Photo added from gallery ✓');
  };

  const handleLiveSelfieCaptured = async ({ uri, filterName }) => {
    let finalUrl = uri;
    try {
      const uploaded = await profileService.uploadDemoPhoto(uri);
      if (uploaded?.success && uploaded.data?.url) {
        finalUrl = uploaded.data.url;
      }
    } catch {
      // Fallback to local URI
    }
    const currentPhotos = Array.isArray(userProfile.photos) ? userProfile.photos : [];
    const nextPhotos = currentPhotos.includes(finalUrl)
      ? currentPhotos
      : [finalUrl, ...currentPhotos];
    await updateUserProfile({
      liveSelfiePhoto: finalUrl,
      liveSelfieFilter: filterName,
      photos: nextPhotos,
      verificationStatus: 'verified',
    });
    setValue('liveSelfieCaptured', true, { shouldValidate: true });
    showToast(`Live selfie saved (${filterName} filter) ✓`);
  };

  const handleRemovePhoto = async (index) => {
    const currentPhotos = Array.isArray(userProfile.photos) ? userProfile.photos : [];
    const updated = currentPhotos.filter((_, i) => i !== index);
    await updateUserProfile({ photos: updated });
    const hasVerification = Boolean(userProfile.liveSelfiePhoto || updated.length > 0);
    setValue('liveSelfieCaptured', hasVerification, { shouldValidate: true });
  };

  const heightLabels = HEIGHT_OPTIONS.map((h) => h.label);
  const galleryPhotos = Array.isArray(userProfile.photos) ? userProfile.photos : [];
  const hasPhotoVerification = Boolean(userProfile.liveSelfiePhoto || galleryPhotos.length > 0);
  const consentChecked = useWatch({ control, name: 'consentAccepted' });
  const selectedState = useWatch({ control, name: 'state' });
  const selectedCity = useWatch({ control, name: 'city' });
  const watchedDob = useWatch({ control, name: 'dob' });
  const watchedGoal = useWatch({ control, name: 'relationshipGoal' }) || '';
  const isGoalStep = step === 1;
  const isGoalMissing = isGoalStep && !watchedGoal;

  const dobTrimmed = String(watchedDob || '').trim();
  const liveDobError = dobTrimmed.length === 10 ? getDobValidationError(dobTrimmed) : null;
  const liveDobAge = dobTrimmed.length === 10 && !liveDobError ? calculateAge(dobTrimmed) : null;
  const cityOptions =
    selectedState && INDIA_CITIES_BY_STATE[selectedState]
      ? INDIA_CITIES_BY_STATE[selectedState]
      : POPULAR_CITIES;

  const handleSkipStep = async () => {
    if (step !== 1 || saving) return;
    setSaving(true);
    try {
      await updateUserProfile({
        relationshipGoal: watchedGoal || '',
        showRelationshipGoal: true,
        registrationStep: step + 1,
      });
      setRegistrationStep(step + 1);
    } finally {
      setSaving(false);
    }
  };

  const renderWizardFormBody = () => (
    <>
      {/* Header Row */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="Previous step"
            hitSlop={8}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: isDark ? colors.soft : '#F6EBF0',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={19} color={colors.ink} />
          </Pressable>

          {!isWideDesktop ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Heart size={16} color={ACCENT} fill={ACCENT} />
              <SaathText
                style={{
                  fontFamily: FONT_FAMILIES.serif,
                  fontSize: 19,
                  color: colors.ink,
                }}
              >
                thelaventra
              </SaathText>
            </View>
          ) : null}
        </View>

        {isGoalStep ? (
          <Pressable
            onPress={handleSkipStep}
            hitSlop={8}
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 }}
          >
            <SaathText variant="bodySemibold" color={colors.muted} style={{ fontSize: 14 }}>
              Skip
            </SaathText>
          </Pressable>
        ) : (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 99,
              backgroundColor: isDark ? colors.soft : '#F6EBF0',
            }}
          >
            <SaathText
              variant="caption"
              color={isDark ? colors.purple : ACCENT}
              style={{ fontSize: 11.5, fontWeight: '700' }}
            >
              Step {step + 1} / {TOTAL_STEPS}
            </SaathText>
          </View>
        )}
      </View>

      {/* Segmented Progress Bar */}
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => {
          const activeOrDone = i <= step;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 5,
                borderRadius: 99,
                backgroundColor: activeOrDone ? ACCENT : isDark ? colors.soft : '#EADCE3',
              }}
            />
          );
        })}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <SaathText variant="caption" color={colors.muted} style={{ fontSize: 12, fontWeight: '500' }}>
          Step {step + 1} of {TOTAL_STEPS}
        </SaathText>
        <SaathText variant="caption" color={ACCENT} style={{ fontSize: 12, fontWeight: '700' }}>
          {Math.round(((step + 1) / TOTAL_STEPS) * 100)}%
        </SaathText>
      </View>

      <Animated.View
        key={step}
        entering={FadeInRight.duration(220)}
        style={{ marginTop: 16, flex: 1 }}
      >
        <SaathText variant="h1" style={{ fontSize: 27, lineHeight: 33, marginBottom: 4 }}>
          {STEP_TITLES[step]}
        </SaathText>
        <SaathText variant="muted" style={{ fontSize: 14, marginBottom: 20 }}>
          {STEP_SUBTITLES[step]}
        </SaathText>

        {/* STEP 0: BASIC INFORMATION */}
        {step === 0 ? (
          <>
            <Controller
              control={control}
              name="profileFor"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Profile Created For"
                  required
                  options={PROFILE_FOR_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.profileFor?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="fullName"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="Full Name"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={value}
                  onChangeText={onChange}
                  error={errors.fullName?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="gender"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Gender"
                  required
                  options={GENDER_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.gender?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="dob"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="Date of Birth (DD-MM-YYYY)"
                  required
                  placeholder="15-08-1997"
                  hint={
                    liveDobAge !== null
                      ? `Calculated age: ${liveDobAge} years ✓`
                      : "Type digits — '-' is added automatically (18+ required)"
                  }
                  keyboardType="number-pad"
                  maxLength={10}
                  value={value}
                  onChangeText={(txt) => onChange(formatDobInput(txt))}
                  error={errors.dob?.message || liveDobError || undefined}
                />
              )}
            />
            <Controller
              control={control}
              name="height"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Height"
                  required
                  options={heightLabels}
                  value={value}
                  onChange={onChange}
                  error={errors.height?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="state"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="State"
                  placeholder="Select your state"
                  options={INDIA_STATES}
                  value={value}
                  searchable
                  onChange={(nextState) => {
                    onChange(nextState);
                    const nextCities = INDIA_CITIES_BY_STATE[nextState] || [];
                    if (selectedCity && !nextCities.includes(selectedCity)) {
                      setValue('city', '', { shouldValidate: false });
                    }
                  }}
                  error={errors.state?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="city"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Current City"
                  required
                  placeholder={
                    selectedState ? `Select city in ${selectedState}` : 'Select state first (or popular city)'
                  }
                  options={cityOptions}
                  value={value}
                  searchable
                  onChange={onChange}
                  error={errors.city?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="maritalStatus"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Marital Status"
                  required
                  options={MARITAL_STATUS_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.maritalStatus?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 1: WHAT ARE YOU LOOKING FOR? */}
        {step === 1 ? (
          <View style={{ marginBottom: 8 }}>
            <Controller
              control={control}
              name="relationshipGoal"
              render={({ field: { value, onChange } }) => (
                <View
                  style={{
                    flexDirection: isWideDesktop ? 'row' : 'column',
                    flexWrap: isWideDesktop ? 'wrap' : 'nowrap',
                    gap: 11,
                  }}
                >
                  {RELATIONSHIP_GOAL_OPTIONS.map((opt) => {
                    const selected = value === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => onChange(opt.value)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        style={{
                          width: isWideDesktop ? '48.5%' : '100%',
                          borderRadius: 16,
                          paddingHorizontal: 18,
                          paddingVertical: 15,
                          borderWidth: 1.5,
                          borderColor: selected ? ACCENT : isDark ? colors.border : '#E8DCE2',
                          backgroundColor: selected
                            ? isDark
                              ? colors.soft
                              : '#FDF2F6'
                            : isDark
                              ? colors.surface
                              : '#FFFFFF',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <SaathText variant="bodySemibold" style={{ fontSize: 15.5, color: colors.ink }}>
                            {opt.label}
                          </SaathText>
                          <SaathText variant="caption" color={colors.muted} style={{ fontSize: 13, marginTop: 2 }}>
                            {opt.subtitle}
                          </SaathText>
                        </View>
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 11,
                            borderWidth: 2,
                            borderColor: selected ? ACCENT : '#9D8E96',
                            backgroundColor: selected ? ACCENT : 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {selected ? (
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }} />
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />

            <Controller
              control={control}
              name="showRelationshipGoal"
              render={({ field: { value, onChange } }) => (
                <Pressable
                  onPress={() => onChange(!value)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: Boolean(value) }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    marginTop: 18,
                    marginBottom: 14,
                    paddingVertical: 4,
                  }}
                >
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      borderWidth: 1.5,
                      borderColor: value ? ACCENT : '#B8A5B0',
                      backgroundColor: value ? ACCENT : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {value ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <SaathText variant="bodyMedium" style={{ fontSize: 14.5 }}>
                    Show this on my profile
                  </SaathText>
                </Pressable>
              )}
            />
          </View>
        ) : null}

        {/* STEP 2: RELIGION & COMMUNITY */}
        {step === 2 ? (
          <>
            <Controller
              control={control}
              name="religion"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Religion"
                  required
                  options={RELIGION_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.religion?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="community"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="Community / Caste"
                  required
                  placeholder="e.g. Khatri, Brahmin, Jat Sikh, Sunni"
                  value={value}
                  onChangeText={onChange}
                  error={errors.community?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="motherTongue"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Mother Tongue"
                  required
                  options={MOTHER_TONGUE_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.motherTongue?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="manglik"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Manglik Preference"
                  required
                  options={MANGLIK_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.manglik?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 3: EDUCATION & CAREER */}
        {step === 3 ? (
          <>
            <Controller
              control={control}
              name="education"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Highest Education"
                  required
                  options={EDUCATION_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.education?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="profession"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="Profession / Role"
                  required
                  placeholder="e.g. Software Engineer, Doctor, Business Owner"
                  value={value}
                  onChangeText={onChange}
                  error={errors.profession?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="annualIncome"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Annual Income"
                  required
                  options={INCOME_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.annualIncome?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 4: FAMILY INFORMATION */}
        {step === 4 ? (
          <>
            <Controller
              control={control}
              name="familyType"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Family Type"
                  required
                  options={FAMILY_TYPE_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.familyType?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="familyStatus"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Family Status"
                  required
                  options={FAMILY_STATUS_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.familyStatus?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="siblings"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Siblings"
                  required
                  options={SIBLING_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.siblings?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 5: LIFESTYLE & BIO */}
        {step === 5 ? (
          <>
            <Controller
              control={control}
              name="diet"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Diet"
                  required
                  options={DIET_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.diet?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="smoking"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Smoking"
                  required
                  options={HABIT_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.smoking?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="drinking"
              render={({ field: { value, onChange } }) => (
                <SegmentControl
                  label="Drinking"
                  required
                  options={HABIT_OPTIONS}
                  value={value}
                  onChange={onChange}
                  error={errors.drinking?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="hobbies"
              render={({ field: { value, onChange } }) => (
                <ChipGroup
                  label="Hobbies & Interests *"
                  multi
                  options={HOBBY_OPTIONS}
                  values={value || []}
                  onChange={onChange}
                  error={errors.hobbies?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="aboutMe"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="About Me"
                  required
                  multiline
                  maxLength={400}
                  placeholder="Share 2–3 lines about your nature, values, career, and family."
                  value={value}
                  onChangeText={onChange}
                  error={errors.aboutMe?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 6: PARTNER PREFERENCES */}
        {step === 6 ? (
          <>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="partnerAgeMin"
                  render={({ field: { value, onChange } }) => (
                    <TextInputField
                      label="Min Age"
                      required
                      keyboardType="number-pad"
                      maxLength={2}
                      value={String(value)}
                      onChangeText={(t) => onChange(t.replace(/\D/g, ''))}
                      error={errors.partnerAgeMin?.message}
                    />
                  )}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="partnerAgeMax"
                  render={({ field: { value, onChange } }) => (
                    <TextInputField
                      label="Max Age"
                      required
                      keyboardType="number-pad"
                      maxLength={2}
                      value={String(value)}
                      onChangeText={(t) => onChange(t.replace(/\D/g, ''))}
                      error={errors.partnerAgeMax?.message}
                    />
                  )}
                />
              </View>
            </View>
            <Controller
              control={control}
              name="partnerReligion"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Preferred Religion"
                  required
                  options={['Any', ...RELIGION_OPTIONS]}
                  value={value}
                  onChange={onChange}
                  error={errors.partnerReligion?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="partnerCity"
              render={({ field: { value, onChange } }) => (
                <TextInputField
                  label="Preferred City (Optional)"
                  placeholder="e.g. Delhi, Bengaluru, or leave blank"
                  value={value}
                  onChangeText={onChange}
                  error={errors.partnerCity?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="partnerEducation"
              render={({ field: { value, onChange } }) => (
                <SelectField
                  label="Minimum Preferred Education"
                  required
                  options={['Any', ...EDUCATION_OPTIONS]}
                  value={value}
                  onChange={onChange}
                  error={errors.partnerEducation?.message}
                />
              )}
            />
          </>
        ) : null}

        {/* STEP 7: PHOTO & VERIFICATION */}
        {step === 7 ? (
          <>
            <View
              style={{
                backgroundColor: colors.bg,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1.5,
                borderColor: errors.liveSelfieCaptured
                  ? colors.rose
                  : hasPhotoVerification
                    ? colors.success
                    : colors.purple,
                marginBottom: 16,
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
                <SaathText variant="bodySemibold">Photo Verification *</SaathText>
                <SaathText variant="caption" color={hasPhotoVerification ? colors.success : colors.rose}>
                  {hasPhotoVerification ? 'Ready ✓' : 'Choose 1 Option'}
                </SaathText>
              </View>
              <SaathText variant="caption" style={{ marginBottom: 14 }}>
                Verify your profile using either a Live Selfie or by choosing a photo from your Gallery.
              </SaathText>

              {userProfile.liveSelfiePhoto ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                  <View
                    style={{
                      width: 84,
                      height: 108,
                      borderRadius: 16,
                      overflow: 'hidden',
                      position: 'relative',
                      backgroundColor: colors.soft,
                    }}
                  >
                    <Image source={{ uri: userProfile.liveSelfiePhoto }} style={{ width: '100%', height: '100%' }} />
                    {(() => {
                      const f = SELFIE_FILTERS.find((item) => item.id === userProfile.liveSelfieFilter);
                      if (!f || f.overlayColor === 'transparent') return null;
                      return (
                        <View
                          pointerEvents="none"
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: f.overlayColor,
                          }}
                        />
                      );
                    })()}
                  </View>
                  <View style={{ flex: 1 }}>
                    <SaathText variant="bodySemibold">Live Selfie Ready</SaathText>
                    <SaathText variant="caption" color={colors.purple} style={{ marginTop: 2 }}>
                      Filter: {userProfile.liveSelfieFilter || 'Natural'}
                    </SaathText>
                  </View>
                </View>
              ) : null}

              {galleryPhotos.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  {galleryPhotos.map((uri, idx) => (
                    <View key={`${uri}_${idx}`} style={{ position: 'relative' }}>
                      <Image
                        source={{ uri }}
                        style={{
                          width: 90,
                          height: 116,
                          borderRadius: 14,
                          backgroundColor: colors.soft,
                        }}
                      />
                      <Pressable
                        onPress={() => handleRemovePhoto(idx)}
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          backgroundColor: 'rgba(0,0,0,0.65)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Trash2 size={13} color="#FFFFFF" />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              <View style={{ gap: 10 }}>
                <SaathButton
                  label={userProfile.liveSelfiePhoto ? 'Retake Live Selfie' : 'Live Selfie'}
                  variant="primary"
                  size="sm"
                  leftIcon={<Camera size={16} color="#FFFFFF" />}
                  onPress={() => setLiveSelfieOpen(true)}
                />
                <SaathButton
                  label="Choose from Gallery"
                  variant="ghost"
                  size="sm"
                  loading={picking}
                  leftIcon={<ImagePlus size={16} color={colors.purple} />}
                  onPress={handleAddPhoto}
                />
              </View>

              {errors.liveSelfieCaptured?.message ? (
                <SaathText variant="caption" color={colors.rose} style={{ marginTop: 8 }}>
                  {errors.liveSelfieCaptured.message}
                </SaathText>
              ) : null}
            </View>

            <Controller
              control={control}
              name="consentAccepted"
              render={({ field: { value, onChange } }) => (
                <View style={{ marginBottom: 18 }}>
                  <Pressable
                    onPress={() => onChange(!value)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 12,
                      padding: 14,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: errors.consentAccepted
                        ? colors.rose
                        : value
                          ? colors.purple
                          : colors.border,
                      backgroundColor: value ? colors.soft : colors.surface,
                    }}
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        borderWidth: 1.5,
                        borderColor: value ? colors.rose : colors.muted,
                        backgroundColor: value ? colors.rose : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: 2,
                      }}
                    >
                      {value ? <Check size={14} color="#FFFFFF" /> : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <SaathText variant="bodyMedium" style={{ fontSize: 14 }}>
                        I confirm I am at least 18 years old and all details shared are genuine for matrimonial matchmaking.
                      </SaathText>
                      <SaathText variant="caption" style={{ marginTop: 4 }}>
                        You control photo visibility and phone privacy anytime in Settings.
                      </SaathText>
                    </View>
                  </Pressable>
                  {errors.consentAccepted?.message ? (
                    <SaathText variant="caption" color={colors.rose} style={{ marginTop: 5 }}>
                      {errors.consentAccepted.message}
                    </SaathText>
                  ) : null}
                </View>
              )}
            />
          </>
        ) : null}

        {/* Primary CTA */}
        {isWideDesktop ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 14,
              gap: 12,
            }}
          >
            {step > 0 || isEditingFromProfile ? (
              <Pressable
                onPress={handleBack}
                style={{
                  paddingHorizontal: 30,
                  paddingVertical: 13,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: isDark ? colors.border : '#E5D3DC',
                  backgroundColor: isDark ? colors.surface : '#FFFFFF',
                }}
              >
                <SaathText variant="bodySemibold" style={{ fontSize: 14.5 }}>
                  Back
                </SaathText>
              </Pressable>
            ) : (
              <View />
            )}

            <SaathButton
              label={
                step === TOTAL_STEPS - 1
                  ? isEditingFromProfile
                    ? 'Save Changes'
                    : 'Create Profile'
                  : 'Continue'
              }
              fullWidth={false}
              loading={saving}
              disabled={isGoalMissing}
              leftIcon={
                step === TOTAL_STEPS - 1 && consentChecked ? (
                  <CheckCircle2 size={17} color="#FFFFFF" />
                ) : undefined
              }
              onPress={handleSubmit(handleStepSubmit)}
              style={{
                backgroundColor: ACCENT,
                borderRadius: 999,
                height: 48,
                paddingHorizontal: 36,
              }}
            />
          </View>
        ) : (
          <View style={{ marginTop: 8 }}>
            <SaathButton
              label={
                step === TOTAL_STEPS - 1
                  ? isEditingFromProfile
                    ? 'Save Changes'
                    : 'Create Profile'
                  : 'Continue'
              }
              loading={saving}
              disabled={isGoalMissing}
              leftIcon={
                step === TOTAL_STEPS - 1 && consentChecked ? (
                  <CheckCircle2 size={17} color="#FFFFFF" />
                ) : undefined
              }
              onPress={handleSubmit(handleStepSubmit)}
              style={{ backgroundColor: ACCENT, borderRadius: 999, height: 54 }}
            />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                marginTop: 14,
              }}
            >
              <Lock size={13} color={colors.muted} />
              <SaathText variant="caption" color={colors.muted} style={{ fontSize: 12 }}>
                Your details stay private
              </SaathText>
            </View>
          </View>
        )}
      </Animated.View>
    </>
  );

  if (isWideDesktop) {
    const hero = STEP_HERO_COPY[step] || STEP_HERO_COPY[0];
    return (
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          backgroundColor: isDark ? colors.bg : '#FCF9FA',
        }}
      >
        <View
          style={{
            width: '36%',
            minWidth: 300,
            backgroundColor: '#2A0B2B',
            padding: 36,
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Previous step"
              hitSlop={8}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Heart size={18} color="#F472B6" fill="#F472B6" />
              <SaathText
                color="#FFFFFF"
                style={{
                  fontFamily: FONT_FAMILIES.serif,
                  fontSize: 20,
                  letterSpacing: 0.3,
                }}
              >
                thelaventra
              </SaathText>
            </View>
          </View>

          <View style={{ gap: 18, maxWidth: 320 }}>
            <Svg width={72} height={44} viewBox="0 0 74 46">
              <Circle cx={23} cy={23} r={19} stroke="#EC4899" strokeWidth={3.5} fill="none" />
              <Circle cx={51} cy={23} r={19} stroke="#C084FC" strokeWidth={3.5} fill="none" />
            </Svg>
            <SaathText
              color="#FFFFFF"
              style={{ fontFamily: FONT_FAMILIES.bold, fontSize: 32, lineHeight: 38 }}
            >
              {hero.title}
            </SaathText>
            <SaathText color="rgba(255,255,255,0.75)" style={{ fontSize: 15, lineHeight: 22 }}>
              {hero.sub}
            </SaathText>
          </View>

          <SaathText color="rgba(255,255,255,0.65)" style={{ fontSize: 13 }}>
            Step {step + 1} of {TOTAL_STEPS}
          </SaathText>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 48,
            paddingVertical: 32,
          }}
        >
          <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center' }}>
            {renderWizardFormBody()}
          </View>
        </ScrollView>

        <LiveSelfieModal
          visible={liveSelfieOpen}
          onClose={() => setLiveSelfieOpen(false)}
          onCapture={handleLiveSelfieCaptured}
        />
      </View>
    );
  }

  return (
    <ScreenContainer
      keyboardAware
      useSurfaceBg={!isDark}
      contentStyle={{ backgroundColor: isDark ? colors.bg : '#FCF9FA' }}
      bottomPadding={34}
    >
      {renderWizardFormBody()}

      <LiveSelfieModal
        visible={liveSelfieOpen}
        onClose={() => setLiveSelfieOpen(false)}
        onCapture={handleLiveSelfieCaptured}
      />
    </ScreenContainer>
  );
}
