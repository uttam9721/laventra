import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Animated, { FadeInRight } from 'react-native-reanimated';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Trash2,
} from 'lucide-react-native';
import { ProgressBar } from '@/components/common/ProgressBar';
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
  RELIGION_OPTIONS,
  SIBLING_OPTIONS,
  STEP_TITLES,
} from '@/constants/options';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { STEP_SCHEMAS } from '@/schemas';
import { profileService } from '@/services/profile.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { calculateAge, formatDobDisplay, formatDobInput, getDobValidationError, parseDobToIso } from '@/utils/date';
import { safeGoBack } from '@/utils/navigation';

const TOTAL_STEPS = STEP_TITLES.length;

export default function RegisterWizardScreen() {
  const { colors } = useAppTheme();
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

  const currentSchema = STEP_SCHEMAS[step];

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(currentSchema),
    defaultValues: {
      profileFor: userProfile.profileFor,
      fullName: userProfile.fullName,
      gender: userProfile.gender,
      dob: formatDobDisplay(userProfile.dob),
      height: userProfile.height,
      city: userProfile.city,
      state: userProfile.state || '',
      maritalStatus: userProfile.maritalStatus,
      religion: userProfile.religion,
      community: userProfile.community,
      motherTongue: userProfile.motherTongue,
      manglik: userProfile.manglik,
      education: userProfile.education,
      profession: userProfile.profession,
      annualIncome: userProfile.annualIncome,
      familyType: userProfile.familyType,
      familyStatus: userProfile.familyStatus,
      siblings: userProfile.siblings,
      diet: userProfile.diet,
      smoking: userProfile.smoking,
      drinking: userProfile.drinking,
      hobbies: userProfile.hobbies,
      aboutMe: userProfile.aboutMe,
      partnerAgeMin: String(userProfile.partnerAgeMin),
      partnerAgeMax: String(userProfile.partnerAgeMax),
      partnerReligion: userProfile.partnerReligion,
      partnerCity: userProfile.partnerCity,
      partnerEducation: userProfile.partnerEducation,
      liveSelfieCaptured: Boolean(
        userProfile.liveSelfiePhoto || (userProfile.photos && userProfile.photos.length > 0),
      ),
      consentAccepted: userProfile.consentAccepted,
    },
  });

  useEffect(() => {
    reset({
      profileFor: userProfile.profileFor,
      fullName: userProfile.fullName,
      gender: userProfile.gender,
      dob: formatDobDisplay(userProfile.dob),
      height: userProfile.height,
      city: userProfile.city,
      state: userProfile.state || '',
      maritalStatus: userProfile.maritalStatus,
      religion: userProfile.religion,
      community: userProfile.community,
      motherTongue: userProfile.motherTongue,
      manglik: userProfile.manglik,
      education: userProfile.education,
      profession: userProfile.profession,
      annualIncome: userProfile.annualIncome,
      familyType: userProfile.familyType,
      familyStatus: userProfile.familyStatus,
      siblings: userProfile.siblings,
      diet: userProfile.diet,
      smoking: userProfile.smoking,
      drinking: userProfile.drinking,
      hobbies: userProfile.hobbies,
      aboutMe: userProfile.aboutMe,
      partnerAgeMin: String(userProfile.partnerAgeMin),
      partnerAgeMax: String(userProfile.partnerAgeMax),
      partnerReligion: userProfile.partnerReligion,
      partnerCity: userProfile.partnerCity,
      partnerEducation: userProfile.partnerEducation,
      liveSelfieCaptured: Boolean(
        userProfile.liveSelfiePhoto || (userProfile.photos && userProfile.photos.length > 0),
      ),
      consentAccepted: userProfile.consentAccepted,
    });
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
  };

  const handleAddPhoto = async () => {
    const uri = await pickFromLibrary();
    if (!uri) return;
    const currentPhotos = Array.isArray(userProfile.photos) ? userProfile.photos : [];
    const nextPhotos = currentPhotos.includes(uri) ? currentPhotos : [...currentPhotos, uri];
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
      // Fallback to local URI if upload fails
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
  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);
  const consentChecked = useWatch({ control, name: 'consentAccepted' });
  const selectedState = useWatch({ control, name: 'state' });
  const selectedCity = useWatch({ control, name: 'city' });
  const watchedDob = useWatch({ control, name: 'dob' });
  const dobTrimmed = String(watchedDob || '').trim();
  const liveDobError = dobTrimmed.length === 10 ? getDobValidationError(dobTrimmed) : null;
  const liveDobAge = dobTrimmed.length === 10 && !liveDobError ? calculateAge(dobTrimmed) : null;
  const cityOptions =
    selectedState && INDIA_CITIES_BY_STATE[selectedState]
      ? INDIA_CITIES_BY_STATE[selectedState]
      : POPULAR_CITIES;

  return (
    <ScreenContainer keyboardAware useSurfaceBg bottomPadding={34}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Previous step"
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={20} color={colors.purple} />
        </Pressable>

        <SaathText variant="muted" style={{ fontSize: 13.5 }}>
          Step {step + 1} of {TOTAL_STEPS}
        </SaathText>
      </View>

      <ProgressBar percentage={progressPct} height={7} />

      {step > 0 && !userProfile.onboardingCompleted ? (
        <View
          style={{
            marginTop: 10,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: colors.soft,
            alignSelf: 'flex-start',
          }}
        >
          <SaathText variant="caption" color={colors.purple}>
            Draft saved automatically
          </SaathText>
        </View>
      ) : null}

      <Animated.View
        key={step}
        entering={FadeInRight.duration(220)}
        style={{ marginTop: 16, flex: 1 }}
      >
        <SaathText variant="h1" style={{ marginBottom: 4 }}>
          {STEP_TITLES[step]}
        </SaathText>
        <SaathText variant="muted" style={{ marginBottom: 20 }}>
          {step === 0 && 'Tell us who this profile is for and basic details (minimum age 18).'}
          {step === 1 && 'Help families understand your cultural and spiritual background.'}
          {step === 2 && 'Share your education and career journey.'}
          {step === 3 && 'Indian marriages bring families together — share a brief overview.'}
          {step === 4 && 'Your lifestyle, hobbies, and a short personal introduction.'}
          {step === 5 && 'Set your partner preferences for better match percentages.'}
          {step === 6 && 'Add a profile photo and complete your demo verification consent.'}
        </SaathText>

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
                  placeholder={selectedState ? `Select city in ${selectedState}` : 'Select state first (or popular city)'}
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

        {step === 1 ? (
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

        {step === 2 ? (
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

        {step === 3 ? (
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

        {step === 4 ? (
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

        {step === 5 ? (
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

        {step === 6 ? (
          <>
            {/* Photo Verification: Only 2 Options — Live Selfie & Choose from Gallery */}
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
                <SaathText variant="bodySemibold">
                  Photo Verification *
                </SaathText>
                <SaathText
                  variant="caption"
                  color={hasPhotoVerification ? colors.success : colors.rose}
                >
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
                    <Image
                      source={{ uri: userProfile.liveSelfiePhoto }}
                      style={{ width: '100%', height: '100%' }}
                    />
                    {(() => {
                      const f = SELFIE_FILTERS.find(
                        (item) => item.id === userProfile.liveSelfieFilter,
                      );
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
                  label={
                    userProfile.liveSelfiePhoto
                      ? 'Retake Live Selfie'
                      : 'Live Selfie'
                  }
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

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          {step > 0 ? (
            <View style={{ flex: 1 }}>
              <SaathButton label="Previous" variant="ghost" onPress={handleBack} />
            </View>
          ) : null}
          <View style={{ flex: 1.6 }}>
            <SaathButton
              label={
                step === TOTAL_STEPS - 1
                  ? isEditingFromProfile
                    ? 'Save Changes'
                    : 'Create Profile'
                  : 'Next Step'
              }
              leftIcon={
                step === TOTAL_STEPS - 1 && consentChecked ? (
                  <CheckCircle2 size={17} color="#FFFFFF" />
                ) : undefined
              }
              onPress={handleSubmit(handleStepSubmit)}
            />
          </View>
        </View>
      </Animated.View>

      <LiveSelfieModal
        visible={liveSelfieOpen}
        onClose={() => setLiveSelfieOpen(false)}
        onCapture={handleLiveSelfieCaptured}
      />
    </ScreenContainer>
  );
}
