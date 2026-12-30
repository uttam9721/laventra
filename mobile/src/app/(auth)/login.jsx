import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathLogo } from '@/components/common/SaathLogo';
import { SaathText } from '@/components/common/SaathText';
import { TextInputField } from '@/components/forms/TextInputField';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import {
  LEGAL_EFFECTIVE_DATE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_SERVICE_SECTIONS,
} from '@/constants/legal';
import { useApi } from '@/context/ApiContext';
import { emailLoginSchema, emailRegisterSchema } from '@/schemas';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { safeGoBack } from '@/utils/navigation';

const SAVED_SIM_NUMBERS_KEY = 'laventra_detected_sim_numbers';

export default function LoginScreen() {
  const { colors, isDark } = useAppTheme();
  const params = useLocalSearchParams();
  const routeMode = params?.mode === 'register' ? 'register' : 'login';
  const { loginWithEmail, registerWithEmail, sendOtp, verifyOtp, forgotPassword, resetPassword } = useApi();
  const applyAuthLoginPayload = useAppStore((s) => s.applyAuthLoginPayload);
  const showToast = useAppStore((s) => s.showToast);

  const [overrideMode, setOverrideMode] = useState(null);
  const mode = overrideMode ?? routeMode; // 'login' | 'register'
  const [loginTab, setLoginTab] = useState('password'); // 'password' | 'otp'
  const [otpPhone, setOtpPhone] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtp, setRegOtp] = useState('');
  const [forgotSheet, setForgotSheet] = useState(null); // null | 'request' | 'reset'
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [simNumbers, setSimNumbers] = useState([]);
  const [useOtherNumber, setUseOtherNumber] = useState(false);
  const [detectingSim, setDetectingSim] = useState(false);
  const [legalSheet, setLegalSheet] = useState(null); // null | 'privacy' | 'terms'

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(mode === 'register' ? emailRegisterSchema : emailLoginSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      phone: '',
      acceptedPrivacy: false,
    },
  });

  const currentPhone = useWatch({ control, name: 'phone' });

  useEffect(() => {
    let active = true;
    const detectDeviceSims = async () => {
      setDetectingSim(true);
      const found = [];
      try {
        if (Platform.OS === 'android') {
          const perm =
            PermissionsAndroid.PERMISSIONS.READ_PHONE_NUMBERS ||
            PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE;
          if (perm) {
            await PermissionsAndroid.request(perm).catch(() => null);
          }
          const simBridge =
            NativeModules.SimCardsManager ||
            NativeModules.RNSimInfo ||
            NativeModules.DeviceInfo;
          if (simBridge?.getSimCardsNative) {
            const cards = await simBridge.getSimCardsNative().catch(() => []);
            if (Array.isArray(cards)) {
              cards.forEach((c, idx) => {
                const digits = String(c?.phoneNumber || '').replace(/\D/g, '').slice(-10);
                if (digits.length === 10) {
                  found.push({
                    label: c?.carrierName || `SIM ${idx + 1}`,
                    number: digits,
                    source: 'sim',
                  });
                }
              });
            }
          }
        }
        const rawSaved = await AsyncStorage.getItem(SAVED_SIM_NUMBERS_KEY);
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved);
          if (Array.isArray(parsed)) {
            parsed.forEach((num, idx) => {
              const digits = String(num || '').replace(/\D/g, '').slice(-10);
              if (digits.length === 10 && !found.some((f) => f.number === digits)) {
                found.push({
                  label: `Device SIM / Saved ${idx + 1}`,
                  number: digits,
                  source: 'device',
                });
              }
            });
          }
        }
      } catch {
        // Ignore detection errors on Expo Go / restricted OS
      } finally {
        if (active) {
          setSimNumbers(found);
          if (found.length > 0) {
            setValue('phone', found[0].number, { shouldValidate: false });
            setUseOtherNumber(false);
          } else {
            setUseOtherNumber(true);
          }
          setDetectingSim(false);
        }
      }
    };
    detectDeviceSims();
    return () => {
      active = false;
    };
  }, [setValue]);

  const switchMode = (nextMode) => {
    setOverrideMode(nextMode);
    setRegOtpSent(false);
    setRegOtp('');
    setLoginOtpSent(false);
    setLoginOtp('');
    reset({ fullName: '', email: '', password: '', phone: '', acceptedPrivacy: false });
  };

  const handleSendLoginOtp = async () => {
    const cleanPhone = otpPhone.replace(/\D/g, '').slice(-10);
    if (!/^\d{10}$/.test(cleanPhone)) {
      showToast('Enter a valid 10-digit registered mobile number');
      return;
    }
    setLoading(true);
    try {
      const res = await sendOtp({ dialCode: '+91', phone: cleanPhone, intent: 'login' });
      if (!res?.success) {
        showToast(res?.error?.message || 'Unable to send OTP');
        return;
      }
      setLoginOtpSent(true);
      showToast(res?.data?.demoHint ? `OTP sent (${res.data.demoHint})` : 'OTP sent to your mobile');
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLoginOtp = async () => {
    const cleanPhone = otpPhone.replace(/\D/g, '').slice(-10);
    if (loginOtp.trim().length < 4) {
      showToast('Enter the 4-6 digit OTP');
      return;
    }
    setLoading(true);
    try {
      const res = await verifyOtp({ dialCode: '+91', phone: cleanPhone, otp: loginOtp.trim(), intent: 'login' });
      if (!res?.success || !res?.data?.session) {
        showToast(res?.error?.message || 'Invalid OTP');
        return;
      }
      await applyAuthLoginPayload(res.data);
      const completed = Boolean(res.data.hasCompletedProfile || res.data.session.onboardingCompleted);
      showToast('Welcome back to Laventra!');
      router.replace(completed ? '/(tabs)' : '/(onboarding)/register');
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async () => {
    const target = resetIdentifier.trim();
    if (!target) {
      showToast('Enter your registered mobile number or email');
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPassword({ identifier: target });
      if (!res?.success) {
        showToast(res?.error?.message || 'Unable to send reset OTP');
        return;
      }
      setForgotSheet('reset');
      const hint = res?.data?.demoHint || res?.data?.devCode;
      showToast(hint ? `Reset OTP sent (${hint})` : res?.message || 'Reset OTP sent');
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Unable to send reset OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (resetOtp.trim().length < 4 || resetNewPassword.length < 6) {
      showToast('Enter OTP and a new password (min 6 chars)');
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({
        identifier: resetIdentifier.trim(),
        otp: resetOtp.trim(),
        newPassword: resetNewPassword,
      });
      if (!res?.success) {
        showToast(res?.error?.message || 'Unable to reset password');
        return;
      }
      setForgotSheet(null);
      setResetOtp('');
      setResetNewPassword('');
      showToast(res?.message || 'Password updated! Sign in now.');
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      if (mode === 'register') {
        const cleanPhone = String(values.phone || '').replace(/\D/g, '').slice(-10);
        if (!regOtpSent) {
          const otpRes = await sendOtp({
            dialCode: '+91',
            phone: cleanPhone,
            intent: 'register',
            email: values.email.trim(),
          });
          if (!otpRes?.success) {
            showToast(otpRes?.error?.message || 'Unable to send verification OTP');
            return;
          }
          setRegOtpSent(true);
          showToast(otpRes?.data?.demoHint ? `OTP sent (${otpRes.data.demoHint})` : 'OTP sent to your mobile');
          return;
        }
        if (regOtp.trim().length < 4) {
          showToast('Enter the 4-6 digit OTP sent to your mobile');
          return;
        }
      }

      const res =
        mode === 'register'
          ? await registerWithEmail({
              fullName: values.fullName.trim(),
              email: values.email.trim(),
              password: values.password,
              phone: String(values.phone || '').replace(/\D/g, '').slice(-10),
              otp: regOtp.trim(),
            })
          : await loginWithEmail({
              email: values.email.trim(),
              password: values.password,
            });

      if (!res?.success || !res?.data?.session) {
        const msg =
          res?.error?.message ||
          (mode === 'register'
            ? 'Registration failed. Email may already exist.'
            : 'Invalid email or password.');
        showToast(msg);
        return;
      }

      await applyAuthLoginPayload(res.data);
      const enteredPhone = String(values.phone || '').replace(/\D/g, '').slice(-10);
      if (enteredPhone.length === 10) {
        const nextSaved = Array.from(
          new Set([enteredPhone, ...simNumbers.map((s) => s.number)]),
        ).slice(0, 3);
        AsyncStorage.setItem(SAVED_SIM_NUMBERS_KEY, JSON.stringify(nextSaved)).catch(() => {});
      }
      const completed = Boolean(res.data.session.onboardingCompleted);
      showToast(
        mode === 'register'
          ? 'Account created! Complete your profile.'
          : 'Welcome back to Laventra!',
      );
      router.replace(completed ? '/(tabs)' : '/(onboarding)/register');
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Authentication failed. Please try again.';
      showToast(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 28 }}
        >
          {/* Shaadi.com-style Branded Hero Banner */}
          <LinearGradient
            colors={colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              paddingTop: Platform.OS === 'ios' ? 56 : 42,
              paddingHorizontal: 20,
              paddingBottom: 42,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: -46,
                top: -32,
                width: 170,
                height: 170,
                borderRadius: 85,
                borderWidth: 22,
                borderColor: 'rgba(232, 163, 23, 0.25)',
              }}
            />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 18,
              }}
            >
              <Pressable
                onPress={() => safeGoBack('/(auth)/welcome')}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowLeft size={20} color="#FFFFFF" />
              </Pressable>

              <SaathLogo inverted size="md" />

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 99,
                }}
              >
                <ShieldCheck size={13} color="#F5B82E" />
                <SaathText variant="caption" color="#FFFFFF" style={{ fontSize: 11.5, fontWeight: '600' }}>
                  100% Verified
                </SaathText>
              </View>
            </View>

            <SaathText variant="h1" color="#FFFFFF" style={{ fontSize: 25, lineHeight: 31, marginBottom: 6 }}>
              {mode === 'register'
                ? 'Find your trusted life partner'
                : 'Welcome back to Laventra'}
            </SaathText>
            <SaathText variant="body" color="rgba(255,255,255,0.86)" style={{ fontSize: 13.5, lineHeight: 19 }}>
              {mode === 'register'
                ? 'Create your free matrimonial profile in under 2 minutes.'
                : 'Sign in to view your personalized matches, interests & chats.'}
            </SaathText>
          </LinearGradient>

          {/* Elevated Overlapping Sheet Card */}
          <View
            style={{
              flex: 1,
              marginTop: -24,
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: 20,
              paddingTop: 24,
            }}
          >
            {mode === 'login' ? (
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: isDark ? colors.bg : colors.soft,
                  borderRadius: 12,
                  padding: 4,
                  marginBottom: 14,
                  gap: 4,
                }}
              >
                {[
                  { id: 'password', label: 'Email & Password' },
                  { id: 'otp', label: 'Mobile OTP' },
                ].map((tab) => {
                  const active = loginTab === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      onPress={() => setLoginTab(tab.id)}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 9,
                        alignItems: 'center',
                        backgroundColor: active ? colors.surface : 'transparent',
                      }}
                    >
                      <SaathText
                        variant="caption"
                        color={active ? colors.text : colors.muted}
                        style={{ fontWeight: active ? '700' : '600', fontSize: 12.5 }}
                      >
                        {tab.label}
                      </SaathText>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {mode === 'login' && loginTab === 'otp' ? (
              <View>
                <TextInputField
                  label="Registered Mobile Number"
                  required
                  placeholder="9876543210"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={otpPhone}
                  onChangeText={(txt) => setOtpPhone(txt.replace(/\D/g, '').slice(0, 10))}
                  editable={!loginOtpSent}
                />
                {loginOtpSent ? (
                  <View>
                    <TextInputField
                      label="Enter OTP (4-6 digits)"
                      required
                      placeholder="1234"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={loginOtp}
                      onChangeText={(txt) => setLoginOtp(txt.replace(/\D/g, '').slice(0, 6))}
                    />
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                      <Pressable onPress={handleSendLoginOtp}>
                        <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700' }}>
                          Resend OTP
                        </SaathText>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setLoginOtpSent(false);
                          setLoginOtp('');
                        }}
                      >
                        <SaathText variant="caption" color={colors.muted} style={{ fontWeight: '600' }}>
                          Change number
                        </SaathText>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
                <SaathButton
                  label={loginOtpSent ? 'Verify & Sign In' : 'Send Login OTP'}
                  loading={loading}
                  onPress={loginOtpSent ? handleVerifyLoginOtp : handleSendLoginOtp}
                />
              </View>
            ) : (
              <>
                {mode === 'register' ? (
                  <Controller
                    control={control}
                    name="fullName"
                    render={({ field: { value, onChange, onBlur } }) => (
                      <TextInputField
                        label="Full Name"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.fullName?.message}
                      />
                    )}
                  />
                ) : null}

                <Controller
                  control={control}
                  name="email"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInputField
                      label="Email Address"
                      required
                      placeholder="you@example.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.email?.message}
                    />
                  )}
                />

                {mode === 'register' ? (
                  <Controller
                    control={control}
                    name="phone"
                    render={({ field: { value, onChange, onBlur } }) => (
                      <TextInputField
                        label="Mobile Number (+91)"
                        required
                        placeholder="10-digit mobile number"
                        keyboardType="phone-pad"
                        maxLength={10}
                        value={value}
                        onChangeText={(txt) => onChange(txt.replace(/\D/g, '').slice(0, 10))}
                        onBlur={onBlur}
                        editable={!regOtpSent}
                        error={errors.phone?.message}
                      />
                    )}
                  />
                ) : null}

                <Controller
                  control={control}
                  name="password"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInputField
                      label="Password"
                      required
                      placeholder="••••••••"
                      secureTextEntry={!showPassword}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.password?.message}
                      rightSlot={
                        <Pressable
                          onPress={() => setShowPassword((prev) => !prev)}
                          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                          style={{ padding: 4 }}
                        >
                          {showPassword ? (
                            <EyeOff size={18} color={colors.muted} />
                          ) : (
                            <Eye size={18} color={colors.muted} />
                          )}
                        </Pressable>
                      }
                    />
                  )}
                />

                {mode === 'login' ? (
                  <View style={{ alignItems: 'flex-end', marginTop: -6, marginBottom: 12 }}>
                    <Pressable
                      onPress={() => {
                        setResetIdentifier(otpPhone || '');
                        setForgotSheet('request');
                      }}
                    >
                      <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700' }}>
                        Forgot password?
                      </SaathText>
                    </Pressable>
                  </View>
                ) : null}

                {mode === 'register' && regOtpSent ? (
                  <View>
                    <TextInputField
                      label="Mobile Verification OTP"
                      required
                      placeholder="Enter 4-6 digit OTP"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={regOtp}
                      onChangeText={(txt) => setRegOtp(txt.replace(/\D/g, '').slice(0, 6))}
                    />
                    <Pressable
                      onPress={() => {
                        setRegOtpSent(false);
                        setRegOtp('');
                      }}
                      style={{ alignSelf: 'flex-end', marginTop: -8, marginBottom: 10 }}
                    >
                      <SaathText variant="caption" color={colors.muted} style={{ fontWeight: '600' }}>
                        Edit details
                      </SaathText>
                    </Pressable>
                  </View>
                ) : null}

            {/* SIM Detect & Use Other Number card commented out for now:
            <View style={{ marginBottom: 14 }}>
              <View
                style={{
                  backgroundColor: isDark ? colors.bg : colors.soft,
                  borderRadius: 16,
                  padding: 13,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Smartphone size={16} color={colors.rose} />
                  <SaathText variant="bodySemibold" style={{ fontSize: 13.5 }}>
                    {detectingSim
                      ? 'Detecting phone SIM number...'
                      : simNumbers.length > 0
                        ? 'Detected SIM / Device Number'
                        : 'Mobile Number'}
                  </SaathText>
                </View>

                {simNumbers.length > 0 ? (
                  <View style={{ gap: 8, marginBottom: 8 }}>
                    {simNumbers.map((item) => {
                      const selected = !useOtherNumber && currentPhone === item.number;
                      return (
                        <Pressable
                          key={item.number}
                          onPress={() => {
                            setUseOtherNumber(false);
                            setValue('phone', item.number, { shouldValidate: true });
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingHorizontal: 12,
                            paddingVertical: 10,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: selected ? colors.rose : colors.border,
                            backgroundColor: colors.surface,
                          }}
                        >
                          <View>
                            <SaathText variant="bodySemibold" style={{ fontSize: 14 }}>
                              +91 {item.number}
                            </SaathText>
                            <SaathText variant="caption">{item.label}</SaathText>
                          </View>
                          {selected ? <Check size={16} color={colors.rose} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <SaathText variant="caption" style={{ marginBottom: 8 }}>
                    Expo Go cannot read raw SIM digits directly — enter your number below (remembered for one-tap reuse).
                  </SaathText>
                )}

                <Pressable
                  onPress={() => {
                    setUseOtherNumber(true);
                    setValue('phone', '', { shouldValidate: false });
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingVertical: 4,
                  }}
                >
                  <Phone size={14} color={colors.purple} />
                  <SaathText variant="caption" color={colors.purple} style={{ fontWeight: '700' }}>
                    {useOtherNumber ? 'Entering Other Number' : 'Use Other Number'}
                  </SaathText>
                </Pressable>
              </View>
            </View>
            */}

            {mode === 'register' ? (
              <View style={{ marginBottom: 14 }}>
                <Controller
                  control={control}
                  name="phone"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInputField
                      label="Mobile Number (Optional)"
                      placeholder="9876543210"
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={value}
                      onChangeText={(txt) => onChange(txt.replace(/\D/g, ''))}
                      onBlur={onBlur}
                      error={errors.phone?.message}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="acceptedPrivacy"
                  render={({ field: { value, onChange } }) => (
                    <View style={{ marginTop: 4 }}>
                      <Pressable
                        onPress={() => onChange(!value)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: Boolean(value) }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 10,
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: errors.acceptedPrivacy
                            ? colors.rose
                            : value
                              ? colors.purple
                              : colors.border,
                          backgroundColor: value ? colors.soft : colors.bg,
                        }}
                      >
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            borderWidth: 1.5,
                            borderColor: value ? colors.rose : colors.muted,
                            backgroundColor: value ? colors.rose : 'transparent',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginTop: 1,
                          }}
                        >
                          {value ? <Check size={13} color="#FFFFFF" /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <SaathText variant="caption" style={{ fontSize: 13, lineHeight: 19 }}>
                            I agree to the{' '}
                            <SaathText
                              variant="caption"
                              color={colors.rose}
                              style={{ fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() => setLegalSheet('privacy')}
                            >
                              Privacy Policy
                            </SaathText>{' '}
                            and{' '}
                            <SaathText
                              variant="caption"
                              color={colors.rose}
                              style={{ fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() => setLegalSheet('terms')}
                            >
                              Terms of Service
                            </SaathText>
                            .
                          </SaathText>
                        </View>
                      </Pressable>
                      {errors.acceptedPrivacy?.message ? (
                        <SaathText variant="caption" color={colors.rose} style={{ marginTop: 4 }}>
                          {errors.acceptedPrivacy.message}
                        </SaathText>
                      ) : null}
                    </View>
                  )}
                />
              </View>
            ) : null}

              </>
            )}

            {mode === 'register' || loginTab === 'password' ? (
              <View style={{ marginTop: 6 }}>
                <SaathButton
                  label={
                    mode === 'register'
                      ? regOtpSent
                        ? 'Verify OTP & Register'
                        : 'Send OTP & Register'
                      : 'Sign In'
                  }
                  loading={loading}
                  onPress={handleSubmit(onSubmit)}
                />
              </View>
            ) : null}

            {/* Shaadi-style Trust Strip + Mode Switch Footer */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                marginTop: 16,
                paddingVertical: 10,
                borderRadius: 12,
                backgroundColor: isDark ? colors.bg : colors.soft,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Lock size={13} color={colors.purple} />
                <SaathText variant="caption" style={{ fontSize: 11.5 }}>
                  Privacy Protected
                </SaathText>
              </View>
              <View style={{ width: 1, height: 12, backgroundColor: colors.border }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Sparkles size={13} color={colors.rose} />
                <SaathText variant="caption" style={{ fontSize: 11.5 }}>
                  Family-First Matches
                </SaathText>
              </View>
            </View>

            <View style={{ alignItems: 'center', marginTop: 16 }}>
              <Pressable onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                <SaathText variant="caption" style={{ fontSize: 13.5 }}>
                  {mode === 'login' ? 'New to Laventra? ' : 'Already a member? '}
                  <SaathText variant="caption" color={colors.rose} style={{ fontWeight: '700' }}>
                    {mode === 'login' ? 'Register Free' : 'Sign In'}
                  </SaathText>
                </SaathText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheetModal
        visible={Boolean(forgotSheet)}
        onClose={() => setForgotSheet(null)}
        title="Reset Password"
      >
        {forgotSheet === 'request' ? (
          <View style={{ gap: 10 }}>
            <TextInputField
              label="Registered Mobile Number or Email"
              required
              placeholder="9876543210 or you@example.com"
              value={resetIdentifier}
              onChangeText={setResetIdentifier}
            />
            <SaathButton
              label="Send Reset OTP"
              loading={loading}
              onPress={handleRequestResetOtp}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <TextInputField
              label="Reset OTP (4-6 digits)"
              required
              placeholder="1234"
              keyboardType="number-pad"
              maxLength={6}
              value={resetOtp}
              onChangeText={(txt) => setResetOtp(txt.replace(/\D/g, '').slice(0, 6))}
            />
            <TextInputField
              label="New Password"
              required
              placeholder="At least 6 characters"
              secureTextEntry
              value={resetNewPassword}
              onChangeText={setResetNewPassword}
            />
            <SaathButton
              label="Update Password"
              loading={loading}
              onPress={handleConfirmResetPassword}
            />
          </View>
        )}
      </BottomSheetModal>

      <BottomSheetModal
        visible={Boolean(legalSheet)}
        onClose={() => setLegalSheet(null)}
        title={legalSheet === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
      >
        <SaathText variant="caption" color={colors.muted} style={{ marginBottom: 12 }}>
          Effective Date: {LEGAL_EFFECTIVE_DATE}
        </SaathText>
        <View style={{ gap: 14 }}>
          {(legalSheet === 'terms' ? TERMS_OF_SERVICE_SECTIONS : PRIVACY_POLICY_SECTIONS).map(
            (sec) => (
              <View key={sec.title}>
                <SaathText variant="bodySemibold" style={{ marginBottom: 4 }}>
                  {sec.title}
                </SaathText>
                <SaathText variant="muted" style={{ fontSize: 13.5, lineHeight: 20 }}>
                  {sec.body}
                </SaathText>
              </View>
            ),
          )}
        </View>
      </BottomSheetModal>
    </SafeAreaView>
  );
}
