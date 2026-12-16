import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { TextInputField } from '@/components/forms/TextInputField';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { useApi } from '@/context/ApiContext';
import { emailLoginSchema, emailRegisterSchema } from '@/schemas';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { safeGoBack } from '@/utils/navigation';

/* Old Twilio Mobile OTP imports & flow commented out for now:
import { Text } from 'react-native';
import { Check, ChevronDown, Info } from 'lucide-react-native';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { ENV } from '@/constants/env';
import { COUNTRY_CODES } from '@/constants/options';
import { phoneLoginSchema } from '@/schemas';
import { FONT_FAMILIES } from '@/theme/typography';
*/

export default function LoginScreen() {
  const { colors } = useAppTheme();
  const { loginWithEmail, registerWithEmail } = useApi();
  const applyAuthLoginPayload = useAppStore((s) => s.applyAuthLoginPayload);
  const showToast = useAppStore((s) => s.showToast);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(mode === 'register' ? emailRegisterSchema : emailLoginSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      phone: '',
    },
  });

  const switchMode = (nextMode) => {
    setMode(nextMode);
    reset({ fullName: '', email: '', password: '', phone: '' });
  };

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await registerWithEmail({
              fullName: values.fullName.trim(),
              email: values.email.trim(),
              password: values.password,
              ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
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
    <ScreenContainer>
      <Pressable
        onPress={() => safeGoBack('/(auth)/welcome')}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={{
          width: 42,
          height: 42,
          borderRadius: 14,
          backgroundColor: colors.soft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 22,
        }}
      >
        <ArrowLeft size={20} color={colors.purple} />
      </Pressable>

      <SaathText variant="h1" style={{ marginBottom: 6 }}>
        {mode === 'register' ? 'Create your account' : 'Welcome back to Laventra'}
      </SaathText>
      <SaathText variant="muted" style={{ marginBottom: 20 }}>
        {mode === 'register'
          ? 'Register with your email and password to start your matrimonial journey.'
          : 'Sign in with your registered email and password.'}
      </SaathText>

      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.soft,
          padding: 4,
          borderRadius: 14,
          marginBottom: 20,
          gap: 6,
        }}
      >
        <Pressable
          onPress={() => switchMode('login')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 11,
            backgroundColor: mode === 'login' ? colors.purple : 'transparent',
            alignItems: 'center',
          }}
        >
          <SaathText
            variant="bodySemibold"
            color={mode === 'login' ? '#FFFFFF' : colors.purple}
          >
            Login
          </SaathText>
        </Pressable>
        <Pressable
          onPress={() => switchMode('register')}
          style={{
            flex: 1,
            paddingVertical: 10,
            borderRadius: 11,
            backgroundColor: mode === 'register' ? colors.purple : 'transparent',
            alignItems: 'center',
          }}
        >
          <SaathText
            variant="bodySemibold"
            color={mode === 'register' ? '#FFFFFF' : colors.purple}
          >
            Register
          </SaathText>
        </Pressable>
      </View>

      {mode === 'register' ? (
        <Controller
          control={control}
          name="fullName"
          render={({ field: { value, onChange, onBlur } }) => (
            <TextInputField
              label="Full Name"
              required
              placeholder="Rahul Sharma"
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

      <Controller
        control={control}
        name="password"
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInputField
            label="Password"
            required
            placeholder="••••••••"
            secureTextEntry
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
          />
        )}
      />

      {mode === 'register' ? (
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
      ) : null}

      <View style={{ marginTop: 8 }}>
        <SaathButton
          label={mode === 'register' ? 'Create Account' : 'Sign In'}
          loading={loading}
          onPress={handleSubmit(onSubmit)}
        />
      </View>
    </ScreenContainer>
  );
}
