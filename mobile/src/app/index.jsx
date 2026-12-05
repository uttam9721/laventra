import React from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';
export default function IndexGate() {
    const session = useAppStore((s) => s.session);
    const onboardingCompleted = useAppStore((s) => s.userProfile.onboardingCompleted);
    if (session && onboardingCompleted) {
        return <Redirect href="/(tabs)"/>;
    }
    if (session && !onboardingCompleted) {
        return <Redirect href="/(onboarding)/register"/>;
    }
    return <Redirect href="/(auth)/welcome"/>;
}
