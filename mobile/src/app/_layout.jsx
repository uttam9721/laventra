import '../../global.css';
import React, { useEffect } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, YoungSerif_400Regular } from '@expo-google-fonts/young-serif';
import {
  Hind_400Regular,
  Hind_500Medium,
  Hind_600SemiBold,
  Hind_700Bold,
} from '@expo-google-fonts/hind';
import { LAVENTRA_LOGO_SOURCE } from '@/components/common/SaathLogo';
import { ToastBanner } from '@/components/common/ToastBanner';
import { ENV } from '@/constants/env';
import { notificationService } from '@/services/notification.service';
import { useAppStore } from '@/store/useAppStore';
import { ThemeProvider, useAppTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

function BrandedLoadingScreen() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: ENV.LOGO_BG,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
      }}
    >
      <StatusBar style="light" />
      <Image
        source={LAVENTRA_LOGO_SOURCE}
        resizeMode="contain"
        style={{ width: 132, height: 132, borderRadius: 32, marginBottom: 14 }}
      />
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: 30,
          fontWeight: '600',
          letterSpacing: 0.6,
          marginBottom: 6,
        }}
      >
        Laventra
      </Text>
      <Text
        style={{
          color: 'rgba(246, 235, 243, 0.72)',
          fontSize: 14,
          marginBottom: 26,
        }}
      >
        {ENV.APP_TAGLINE}
      </Text>
      <ActivityIndicator size="small" color="#FF6FA5" />
    </View>
  );
}

function RootNavigator() {
  const { colors, isDark } = useAppTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="interests/index" />
        <Stack.Screen name="membership/index" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="settings/index" />
      </Stack>
      <ToastBanner />
    </>
  );
}

export default function RootLayout() {
  const hydrate = useAppStore((s) => s.hydrate);
  const isHydrated = useAppStore((s) => s.isHydrated);

  const [fontsLoaded, fontError] = useFonts({
    YoungSerif_400Regular,
    Hind_400Regular,
    Hind_500Medium,
    Hind_600SemiBold,
    Hind_700Bold,
  });

  useEffect(() => {
    notificationService.configureForegroundHandler();
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if ((fontsLoaded || fontError) && isHydrated) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, isHydrated]);

  if ((!fontsLoaded && !fontError) || !isHydrated) {
    return <BrandedLoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
