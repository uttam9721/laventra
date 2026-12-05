import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, ChevronDown, Info } from 'lucide-react-native';
import { SaathButton } from '@/components/common/SaathButton';
import { SaathText } from '@/components/common/SaathText';
import { TextInputField } from '@/components/forms/TextInputField';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import { ENV } from '@/constants/env';
import { COUNTRY_CODES } from '@/constants/options';
import { useApi } from '@/context/ApiContext';
import { phoneLoginSchema } from '@/schemas';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { FONT_FAMILIES } from '@/theme/typography';
import { safeGoBack } from '@/utils/navigation';
export default function LoginScreen() {
    const { colors } = useAppTheme();
    const { sendOtp } = useApi();
    const pendingPhone = useAppStore((s) => s.pendingPhone);
    const pendingDialCode = useAppStore((s) => s.pendingDialCode);
    const setPendingPhone = useAppStore((s) => s.setPendingPhone);
    const showToast = useAppStore((s) => s.showToast);
    const [countrySheetOpen, setCountrySheetOpen] = useState(false);
    const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES.find((c) => c.dialCode === pendingDialCode) ?? COUNTRY_CODES[0]);
    const [loading, setLoading] = useState(false);
    const { control, handleSubmit, setValue, setError, formState: { errors }, } = useForm({
        resolver: zodResolver(phoneLoginSchema),
        defaultValues: {
            dialCode: selectedCountry.dialCode,
            phone: pendingPhone,
        },
    });
    const onSubmit = async (values) => {
        const digits = values.phone.replace(/\D/g, '');
        if (digits.length < selectedCountry.minLength ||
            digits.length > selectedCountry.maxLength) {
            setError('phone', {
                message: `Enter a ${selectedCountry.minLength}-digit mobile number for ${selectedCountry.name}`,
            });
            return;
        }
        setLoading(true);
        try {
            const res = await sendOtp({
                dialCode: selectedCountry.dialCode,
                phone: digits,
            });
            if (!res.success) {
                showToast(res.error?.message ?? 'Could not send OTP');
                return;
            }
            setPendingPhone(selectedCountry.dialCode, digits);
            showToast(res.data?.demoHint ?? 'OTP sent to your mobile number');
            router.push('/(auth)/otp');
        }
        finally {
            setLoading(false);
        }
    };
    return (<ScreenContainer keyboardAware useSurfaceBg>
      <View style={{ marginBottom: 20 }}>
        <Pressable onPress={() => safeGoBack('/(auth)/welcome')} accessibilityRole="button" accessibilityLabel="Go back" style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: colors.soft,
            alignItems: 'center',
            justifyContent: 'center',
        }}>
          <ArrowLeft size={20} color={colors.purple}/>
        </Pressable>
      </View>

      <SaathText variant="h1" style={{ marginBottom: 6 }}>
        Apna mobile number dalein
      </SaathText>
      <SaathText variant="muted" style={{ marginBottom: 22 }}>
        Sign in or create your Laventra profile. Your number remains private until you choose to share it.
      </SaathText>

      <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: colors.soft,
            borderRadius: 14,
            padding: 12,
            marginBottom: 20,
            borderWidth: 1,
            borderColor: colors.border,
        }}>
        <Info size={18} color={colors.purple}/>
        <SaathText variant="caption" color={colors.purple} style={{ flex: 1 }}>
          {ENV.USE_MOCK_API
            ? <>Demo Mode: No SMS is sent. Use OTP <Text style={{ fontFamily: FONT_FAMILIES.bold }}>{ENV.DEMO_OTP}</Text>.</>
            : <>Twilio OTP active via server. If Twilio keys are not set yet, dev fallback OTP is <Text style={{ fontFamily: FONT_FAMILIES.bold }}>{ENV.DEMO_OTP}</Text>.</>}
        </SaathText>
      </View>

      <SaathText variant="label" style={{ marginBottom: 6 }}>
        Country Code
      </SaathText>
      <Pressable onPress={() => setCountrySheetOpen(true)} style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.bg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            height: 48,
            marginBottom: 16,
        }}>
        <SaathText variant="bodyMedium">
          {selectedCountry.name} ({selectedCountry.dialCode})
        </SaathText>
        <ChevronDown size={18} color={colors.muted}/>
      </Pressable>

      <Controller control={control} name="phone" render={({ field: { value, onChange, onBlur } }) => (<TextInputField label={`Mobile Number (${selectedCountry.dialCode})`} required placeholder="9876543210" keyboardType="phone-pad" maxLength={selectedCountry.maxLength} value={value} onChangeText={(txt) => onChange(txt.replace(/\D/g, ''))} onBlur={onBlur} error={errors.phone?.message}/>)}/>

      <View style={{ marginTop: 8 }}>
        <SaathButton label="Send Demo OTP" loading={loading} onPress={handleSubmit(onSubmit)}/>
      </View>

      <BottomSheetModal visible={countrySheetOpen} onClose={() => setCountrySheetOpen(false)} title="Select Country Code">
        <View style={{ gap: 8 }}>
          {COUNTRY_CODES.map((c) => {
            const active = c.code === selectedCountry.code && c.dialCode === selectedCountry.dialCode;
            return (<Pressable key={`${c.code}_${c.dialCode}`} onPress={() => {
                    setSelectedCountry(c);
                    setValue('dialCode', c.dialCode);
                    setCountrySheetOpen(false);
                }} style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: active ? colors.purple : colors.border,
                    backgroundColor: active ? colors.soft : colors.surface,
                }}>
                <SaathText variant="bodyMedium">
                  {c.name} ({c.dialCode})
                </SaathText>
                {active ? <Check size={18} color={colors.rose}/> : null}
              </Pressable>);
        })}
        </View>
      </BottomSheetModal>
    </ScreenContainer>);
}
