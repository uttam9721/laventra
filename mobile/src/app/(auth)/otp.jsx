import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, RefreshCw, Sparkles } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ENV } from '@/constants/env';
import { otpVerifySchema } from '@/schemas';
import { authService } from '@/services/auth.service';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { safeGoBack } from '@/utils/navigation';
export default function OtpScreen() {
    const { colors } = useAppTheme();
    const pendingPhone = useAppStore((s) => s.pendingPhone);
    const pendingDialCode = useAppStore((s) => s.pendingDialCode);
    const onboardingCompleted = useAppStore((s) => s.userProfile.onboardingCompleted);
    const applyAuthLoginPayload = useAppStore((s) => s.applyAuthLoginPayload);
    const showToast = useAppStore((s) => s.showToast);
    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);
    const [countdown, setCountdown] = useState(30);
    const { control, handleSubmit, setValue, setError, formState: { errors }, } = useForm({
        resolver: zodResolver(otpVerifySchema),
        defaultValues: { otp: '' },
    });
    useEffect(() => {
        if (countdown <= 0)
            return;
        const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
        return () => clearTimeout(t);
    }, [countdown]);
    const handleResend = async () => {
        if (countdown > 0 || resending)
            return;
        setResending(true);
        try {
            await authService.sendOtp({
                dialCode: pendingDialCode,
                phone: pendingPhone || '9876543210',
            });
            setCountdown(30);
            showToast(`Demo OTP resent: ${ENV.DEMO_OTP}`);
        }
        finally {
            setResending(false);
        }
    };
    const onSubmit = async (values) => {
        setVerifying(true);
        try {
            const res = await authService.verifyOtp({
                dialCode: pendingDialCode,
                phone: pendingPhone || '9876543210',
                otp: values.otp,
            }, onboardingCompleted);
            if (!res.success) {
                setError('otp', {
                    message: res.error?.message ?? `Incorrect OTP. Demo OTP is ${ENV.DEMO_OTP}.`,
                });
                return;
            }
            await applyAuthLoginPayload(res.data);
            showToast('Login successful!');
            if (res.data.hasCompletedProfile) {
                router.replace('/(tabs)');
            }
            else {
                router.replace('/(onboarding)/register');
            }
        }
        finally {
            setVerifying(false);
        }
    };
    return (<ScreenContainer keyboardAware useSurfaceBg>
      <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 22,
        }}>
        <Pressable onPress={() => safeGoBack('/(auth)/login')} accessibilityRole="button" accessibilityLabel="Change number" style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
        }}>
          <ArrowLeft size={20} color={colors.purple}/>
        </Pressable>

        <Pressable onPress={() => safeGoBack('/(auth)/login')}>
          <SaathText variant="bodySemibold" color={colors.rose}>
            Change Number
          </SaathText>
        </Pressable>
      </View>

      <SaathText variant="h1" style={{ marginBottom: 6 }}>
        OTP daalein
      </SaathText>
      <SaathText variant="muted" style={{ marginBottom: 18 }}>
        Sent to {pendingDialCode} {pendingPhone || '9876543210'}. This is a frontend demo — enter{' '}
        <SaathText variant="bodySemibold" color={colors.rose}>
          {ENV.DEMO_OTP}
        </SaathText>{' '}
        to continue.
      </SaathText>

      <Pressable onPress={() => setValue('otp', ENV.DEMO_OTP, { shouldValidate: true })} style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            alignSelf: 'flex-start',
            backgroundColor: colors.soft,
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 99,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border,
        }}>
        <Sparkles size={14} color={colors.rose}/>
        <SaathText variant="caption" color={colors.purple}>
          Tap to autofill Demo OTP ({ENV.DEMO_OTP})
        </SaathText>
      </Pressable>

      <Controller control={control} name="otp" render={({ field: { value, onChange } }) => (<View style={{ marginBottom: 16 }}>
            <TextInput value={value} onChangeText={(txt) => onChange(txt.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="• • • •" placeholderTextColor={colors.muted} style={{
                backgroundColor: colors.bg,
                borderWidth: 1.5,
                borderColor: errors.otp ? colors.rose : colors.border,
                borderRadius: 16,
                height: 62,
                textAlign: 'center',
                fontFamily: FONT_FAMILIES.bold,
                fontSize: 28,
                letterSpacing: 16,
                color: colors.ink,
            }}/>
            {errors.otp?.message ? (<SaathText variant="caption" color={colors.rose} style={{ marginTop: 6 }}>
                {errors.otp.message}
              </SaathText>) : null}
          </View>)}/>

      <SaathButton label="Verify & Continue" loading={verifying} onPress={handleSubmit(onSubmit)}/>

      <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 22,
            gap: 6,
        }}>
        <RefreshCw size={14} color={countdown > 0 ? colors.muted : colors.rose}/>
        <Pressable onPress={handleResend} disabled={countdown > 0 || resending}>
          <SaathText variant="bodySemibold" color={countdown > 0 ? colors.muted : colors.rose} style={{ fontSize: 14 }}>
            {countdown > 0
            ? `Resend Demo OTP in ${countdown}s`
            : 'Resend Demo OTP'}
          </SaathText>
        </Pressable>
      </View>
    </ScreenContainer>);
}
