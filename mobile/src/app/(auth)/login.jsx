import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, Eye, EyeOff, Heart, Lock } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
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
import { FONT_FAMILIES } from '@/theme/typography';
import { safeGoBack } from '@/utils/navigation';

const SAVED_SIM_NUMBERS_KEY = 'laventra_detected_sim_numbers';
const ACCENT = '#B51E5E';

export default function LoginScreen() {
  const { colors, isDark } = useAppTheme();
  const params = useLocalSearchParams();
  const routeMode = params?.mode === 'register' ? 'register' : 'login';
  const { loginWithEmail, registerWithEmail, sendEmailOtp, forgotPassword, resetPassword } = useApi();
  const applyAuthLoginPayload = useAppStore((s) => s.applyAuthLoginPayload);
  const showToast = useAppStore((s) => s.showToast);

  const [overrideMode, setOverrideMode] = useState(null);
  const mode = overrideMode ?? routeMode; // 'login' | 'register'
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(0);
  const [forgotSheet, setForgotSheet] = useState(null); // null | 'request' | 'reset'
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [simNumbers, setSimNumbers] = useState([]);
  const [legalSheet, setLegalSheet] = useState(null); // null | 'privacy' | 'terms'

  const otpRefs = useRef([]);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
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

  useEffect(() => {
    let active = true;
    const detectDeviceSims = async () => {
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
          }
        }
      }
    };
    detectDeviceSims();
    return () => {
      active = false;
    };
  }, [setValue]);

  useEffect(() => {
    if (!regOtpSent || resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [regOtpSent, resendTimer]);

  const switchMode = (nextMode) => {
    setOverrideMode(nextMode);
    setRegOtpSent(false);
    setOtpDigits(['', '', '', '', '', '']);
    setResendTimer(0);
    reset({ fullName: '', email: '', password: '', phone: '', acceptedPrivacy: false });
  };

  const handleOtpChange = (index, rawText) => {
    const cleaned = String(rawText || '').replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < 6; i += 1) {
        next[i] = cleaned[i] || '';
      }
      setOtpDigits(next);
      const targetIdx = Math.min(cleaned.length, 5);
      otpRefs.current[targetIdx]?.focus?.();
      return;
    }
    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus?.();
    }
  };

  const handleOtpKeyPress = (index, e) => {
    if (e?.nativeEvent?.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus?.();
    }
  };

  const handleRequestResetOtp = async () => {
    const target = resetIdentifier.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      showToast('Enter a valid registered email address');
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPassword({ email: target });
      if (!res?.success) {
        showToast(res?.error?.message || 'Unable to send reset code');
        return;
      }
      setResetIdentifier(target);
      setForgotSheet('reset');
      showToast(res?.message || `Reset code sent to ${target}`);
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Unable to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (resetOtp.trim().length < 6 || resetNewPassword.length < 6) {
      showToast('Enter the 6-digit code and a new password (min 6 chars)');
      return;
    }
    setLoading(true);
    try {
      const res = await resetPassword({
        email: resetIdentifier.trim().toLowerCase(),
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

  const handleResendRegOtp = async () => {
    const emailVal = String(getValues('email') || '').trim().toLowerCase();
    const phoneVal = String(getValues('phone') || '').replace(/\D/g, '').slice(-10);
    if (!emailVal || resendTimer > 0) return;
    setLoading(true);
    try {
      const res = await sendEmailOtp({
        email: emailVal,
        intent: 'register',
        ...(phoneVal ? { phone: phoneVal } : {}),
      });
      setResendTimer(30);
      showToast(res?.message || `Code resent to ${emailVal}`);
    } catch (err) {
      showToast(err?.response?.data?.error?.message || err?.message || 'Unable to resend code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    const otpCode = otpDigits.join('').trim();
    if (otpCode.length < 6) {
      showToast('Enter the 6-digit code sent to your email');
      return;
    }
    const values = getValues();
    setLoading(true);
    try {
      const res = await registerWithEmail({
        fullName: String(values.fullName || '').trim(),
        email: String(values.email || '').trim().toLowerCase(),
        password: values.password,
        phone: String(values.phone || '').replace(/\D/g, '').slice(-10),
        otp: otpCode,
      });

      if (!res?.success || !res?.data?.session) {
        showToast(res?.error?.message || 'Verification failed. Please try again.');
        return;
      }

      const nameParts = String(values.fullName || '').trim().split(/\s+/).filter(Boolean);
      await applyAuthLoginPayload({
        ...res.data,
        profile: {
          ...(res.data.profile || {}),
          firstName: res.data.profile?.firstName || nameParts[0] || '',
          lastName: res.data.profile?.lastName || nameParts.slice(1).join(' ') || '',
        },
      });

      const enteredPhone = String(values.phone || '').replace(/\D/g, '').slice(-10);
      if (enteredPhone.length === 10) {
        const nextSaved = Array.from(
          new Set([enteredPhone, ...simNumbers.map((s) => s.number)]),
        ).slice(0, 3);
        AsyncStorage.setItem(SAVED_SIM_NUMBERS_KEY, JSON.stringify(nextSaved)).catch(() => {});
      }

      showToast('Email verified! Complete your dating profile.');
      router.replace(res.data.session.onboardingCompleted ? '/(tabs)' : '/(onboarding)/register');
    } catch (err) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Verification failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      if (mode === 'register') {
        const cleanEmail = values.email.trim().toLowerCase();
        const cleanPhone = String(values.phone || '').replace(/\D/g, '').slice(-10);
        const otpRes = await sendEmailOtp({
          email: cleanEmail,
          intent: 'register',
          ...(cleanPhone ? { phone: cleanPhone } : {}),
        });
        if (!otpRes?.success) {
          showToast(otpRes?.error?.message || 'Unable to send email code');
          return;
        }
        setOtpDigits(['', '', '', '', '', '']);
        setResendTimer(30);
        setRegOtpSent(true);
        showToast(otpRes?.message || `6-digit code sent to ${cleanEmail}`);
        return;
      }

      const res = await loginWithEmail({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (!res?.success || !res?.data?.session) {
        showToast(res?.error?.message || 'Invalid email or password.');
        return;
      }

      await applyAuthLoginPayload(res.data);
      const completed = Boolean(res.data.session.onboardingCompleted);
      showToast('Welcome back to Laventra!');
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

  const inputBg = isDark ? colors.bg : '#FDF7F9';
  const inputBorder = isDark ? colors.border : '#EEDAE3';
  const fieldStyle = {
    backgroundColor: inputBg,
    borderColor: inputBorder,
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 28,
          }}
        >
          {/* Top Brand Bar matching Figma */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 22,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable
                onPress={() => {
                  if (mode === 'register' && regOtpSent) {
                    setRegOtpSent(false);
                    setOtpDigits(['', '', '', '', '', '']);
                    return;
                  }
                  safeGoBack('/(auth)/welcome');
                }}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={8}
                style={{ paddingVertical: 4, paddingRight: 4 }}
              >
                <ArrowLeft size={20} color={colors.ink} />
              </Pressable>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Heart size={18} color={ACCENT} fill={ACCENT} />
                <SaathText
                  style={{
                    fontFamily: FONT_FAMILIES.serif,
                    fontSize: 20,
                    color: colors.ink,
                  }}
                >
                  Laventra
                </SaathText>
              </View>
            </View>
          </View>

          {/* Heading & Subheading */}
          <View style={{ marginBottom: 22 }}>
            <SaathText
              variant="h1"
              style={{
                fontSize: 28,
                lineHeight: 34,
                marginBottom: 6,
              }}
            >
              {mode === 'register'
                ? regOtpSent
                  ? 'Verify your email'
                  : 'Create account'
                : 'Welcome back'}
            </SaathText>
            <SaathText variant="muted" style={{ fontSize: 14.5, lineHeight: 20 }}>
              {mode === 'register'
                ? regOtpSent
                  ? 'Enter the 6-digit code we sent you'
                  : 'Sign up to find compatible matches'
                : 'Sign in to view your matches, likes & conversations'}
            </SaathText>
          </View>

          {/* Screen 2: Verify your email */}
          {mode === 'register' && regOtpSent ? (
            <View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
                {otpDigits.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    value={digit}
                    onChangeText={(txt) => handleOtpChange(index, txt)}
                    onKeyPress={(e) => handleOtpKeyPress(index, e)}
                    keyboardType="number-pad"
                    maxLength={6}
                    textAlign="center"
                    selectionColor={ACCENT}
                    style={{
                      flex: 1,
                      height: 52,
                      borderRadius: 12,
                      borderWidth: 1.25,
                      borderColor: digit ? ACCENT : inputBorder,
                      backgroundColor: inputBg,
                      fontFamily: FONT_FAMILIES.semibold,
                      fontSize: 20,
                      color: colors.ink,
                    }}
                  />
                ))}
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 22,
                }}
              >
                <Pressable onPress={handleResendRegOtp} disabled={resendTimer > 0 || loading}>
                  <SaathText
                    variant="caption"
                    color={ACCENT}
                    style={{ fontWeight: '700', opacity: resendTimer > 0 ? 0.6 : 1 }}
                  >
                    {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend code'}
                  </SaathText>
                </Pressable>
                <SaathText variant="caption" color={colors.muted}>
                  •
                </SaathText>
                <Pressable
                  onPress={() => {
                    setRegOtpSent(false);
                    setOtpDigits(['', '', '', '', '', '']);
                  }}
                >
                  <SaathText variant="caption" style={{ fontWeight: '600' }}>
                    Edit details
                  </SaathText>
                </Pressable>
              </View>

              <SaathButton
                label="Verify and continue"
                loading={loading}
                onPress={handleVerifyAndRegister}
                style={{ backgroundColor: ACCENT, borderRadius: 12, height: 51 }}
              />
            </View>
          ) : (
            <View>
              {mode === 'register' ? (
                <Controller
                  control={control}
                  name="fullName"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInputField
                      label="Full name"
                      placeholder="Your name"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      inputContainerStyle={fieldStyle}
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
                    label="Email"
                    placeholder="you@example.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    inputContainerStyle={fieldStyle}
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
                      label="Mobile number"
                      placeholder="+91 10-digit number"
                      keyboardType="phone-pad"
                      maxLength={10}
                      value={value}
                      onChangeText={(txt) => onChange(txt.replace(/\D/g, '').slice(0, 10))}
                      onBlur={onBlur}
                      inputContainerStyle={fieldStyle}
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
                    placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                    secureTextEntry={!showPassword}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    inputContainerStyle={fieldStyle}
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
                <View style={{ alignItems: 'flex-end', marginTop: -8, marginBottom: 16 }}>
                  <Pressable
                    onPress={() => {
                      setResetIdentifier(getValues('email') || '');
                      setForgotSheet('request');
                    }}
                  >
                    <SaathText variant="caption" color={ACCENT} style={{ fontWeight: '700' }}>
                      Forgot password?
                    </SaathText>
                  </Pressable>
                </View>
              ) : null}

              {mode === 'register' ? (
                <Controller
                  control={control}
                  name="acceptedPrivacy"
                  render={({ field: { value, onChange } }) => (
                    <View style={{ marginBottom: 18 }}>
                      <Pressable
                        onPress={() => onChange(!value)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: Boolean(value) }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          paddingVertical: 4,
                        }}
                      >
                        <View
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 5,
                            borderWidth: 1.5,
                            borderColor: value ? ACCENT : inputBorder,
                            backgroundColor: value ? ACCENT : inputBg,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {value ? <Check size={12} color="#FFFFFF" /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <SaathText variant="caption" style={{ fontSize: 12.5, lineHeight: 18 }}>
                            I agree to the{' '}
                            <SaathText
                              variant="caption"
                              color={ACCENT}
                              style={{ fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() => setLegalSheet('terms')}
                            >
                              Terms
                            </SaathText>
                            , Refund Policy and{' '}
                            <SaathText
                              variant="caption"
                              color={ACCENT}
                              style={{ fontWeight: '700', textDecorationLine: 'underline' }}
                              onPress={() => setLegalSheet('privacy')}
                            >
                              Privacy Policy
                            </SaathText>
                          </SaathText>
                        </View>
                      </Pressable>
                      {errors.acceptedPrivacy?.message ? (
                        <SaathText variant="caption" color={ACCENT} style={{ marginTop: 4 }}>
                          {errors.acceptedPrivacy.message}
                        </SaathText>
                      ) : null}
                    </View>
                  )}
                />
              ) : null}

              <SaathButton
                label={mode === 'register' ? 'Send email code' : 'Sign in'}
                loading={loading}
                onPress={handleSubmit(onSubmit)}
                style={{ backgroundColor: ACCENT, borderRadius: 12, height: 51 }}
              />
            </View>
          )}

          {/* Bottom Security & Switch Footer */}
          <View style={{ marginTop: 22, alignItems: 'center', gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Lock size={13} color={colors.muted} />
              <SaathText variant="caption" color={colors.muted} style={{ fontSize: 12 }}>
                Your details stay private
              </SaathText>
            </View>

            <Pressable onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              <SaathText variant="caption" style={{ fontSize: 13.5 }}>
                {mode === 'login' ? 'New to Laventra? ' : 'Already have an account? '}
                <SaathText variant="caption" color={ACCENT} style={{ fontWeight: '700' }}>
                  {mode === 'login' ? 'Create account' : 'Sign in'}
                </SaathText>
              </SaathText>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheetModal
        visible={Boolean(forgotSheet)}
        onClose={() => setForgotSheet(null)}
        title="Reset password"
      >
        {forgotSheet === 'request' ? (
          <View style={{ gap: 10 }}>
            <TextInputField
              label="Registered email"
              required
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={resetIdentifier}
              onChangeText={setResetIdentifier}
            />
            <SaathButton
              label="Send reset code"
              loading={loading}
              onPress={handleRequestResetOtp}
              style={{ backgroundColor: ACCENT, borderRadius: 12 }}
            />
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <TextInputField
              label="6-digit reset code"
              required
              placeholder="••••••"
              keyboardType="number-pad"
              maxLength={6}
              value={resetOtp}
              onChangeText={(txt) => setResetOtp(txt.replace(/\D/g, '').slice(0, 6))}
            />
            <TextInputField
              label="New password"
              required
              placeholder="At least 6 characters"
              secureTextEntry
              value={resetNewPassword}
              onChangeText={setResetNewPassword}
            />
            <SaathButton
              label="Update password"
              loading={loading}
              onPress={handleConfirmResetPassword}
              style={{ backgroundColor: ACCENT, borderRadius: 12 }}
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
