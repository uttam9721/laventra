import '../../global.css';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack, useRouter } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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
import { ApiProvider } from '@/context/ApiContext';
import { notificationService } from '@/services/notification.service';
import { useAppStore } from '@/store/useAppStore';
import { ThemeProvider, useAppTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

function BrandedLoadingScreen() {
  const scale = useSharedValue(0.68);
  const pulse = useSharedValue(1);

  useEffect(() => {
    scale.set(withSpring(1, { damping: 11, stiffness: 110 }));
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1.06, { duration: 750 }),
          withTiming(1, { duration: 750 }),
        ),
        -1,
        true,
      ),
    );
  }, [scale, pulse]);

  const logoAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value * pulse.value }],
  }));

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
      <Animated.View
        entering={FadeIn.duration(400)}
        style={[
          logoAnimStyle,
          {
            padding: 10,
            borderRadius: 38,
            backgroundColor: 'rgba(255, 111, 165, 0.1)',
            marginBottom: 18,
          },
        ]}
      >
        <Image
          source={LAVENTRA_LOGO_SOURCE}
          resizeMode="contain"
          style={{ width: 136, height: 136, borderRadius: 32 }}
        />
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(180).duration(450)} style={{ alignItems: 'center' }}>
        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 32,
            fontWeight: '600',
            letterSpacing: 0.8,
            marginBottom: 6,
          }}
        >
          thelaventra
        </Text>
        <Text
          style={{
            color: 'rgba(246, 235, 243, 0.78)',
            fontSize: 14.5,
            marginBottom: 28,
          }}
        >
          {ENV.APP_TAGLINE}
        </Text>
        <ActivityIndicator size="small" color="#FF6FA5" />
      </Animated.View>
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
  const router = useRouter();
  const hydrate = useAppStore((s) => s.hydrate);
  const isHydrated = useAppStore((s) => s.isHydrated);
  const [introDone, setIntroDone] = useState(false);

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
    const unsubNotifs = notificationService.subscribeNotificationResponses((route) => {
      if (route) router.push(route);
    });
    return () => unsubNotifs?.();
  }, [hydrate, router]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    ScreenCapture.preventScreenCaptureAsync().catch(() => {});

    const subscription = ScreenCapture.addScreenshotListener(() => {
      useAppStore.getState().showToast(
        'Screenshots are restricted for member privacy.',
        'info',
      );
    });

    return () => {
      subscription.remove();
      ScreenCapture.allowScreenCaptureAsync().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIntroDone(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if ((!fontsLoaded && !fontError) || !isHydrated || !introDone) {
    return <BrandedLoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ApiProvider>
            <RootNavigator />
          </ApiProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
