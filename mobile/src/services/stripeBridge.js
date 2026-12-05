import React from 'react';
import { Platform } from 'react-native';
import { ENV } from '@/constants/env';

function getStripeModule() {
  if (Platform.OS === 'web') return null;
  try {
    return require('@stripe/stripe-react-native');
  } catch {
    return null;
  }
}

export function SafeStripeProvider({ children }) {
  const mod = getStripeModule();
  const StripeProvider = mod?.StripeProvider;
  if (!StripeProvider) {
    return <>{children}</>;
  }

  return (
    <StripeProvider
      publishableKey={ENV.STRIPE_PUBLISHABLE_KEY || 'pk_test_demo_only'}
      merchantIdentifier="merchant.com.laventra.matrimonial"
    >
      {children}
    </StripeProvider>
  );
}

export async function presentNativeStripeSheet({
  clientSecret,
  customerId,
  ephemeralKey,
  merchantDisplayName = 'Laventra Matrimonial',
}) {
  const mod = getStripeModule();
  if (!mod?.initPaymentSheet || !mod?.presentPaymentSheet) {
    return { supported: false };
  }

  const initRes = await mod.initPaymentSheet({
    merchantDisplayName,
    paymentIntentClientSecret: clientSecret,
    ...(customerId && ephemeralKey
      ? { customerId, customerEphemeralKeySecret: ephemeralKey }
      : {}),
    allowsDelayedPaymentMethods: false,
  });

  if (initRes?.error) {
    return { supported: true, error: initRes.error.message };
  }

  const presentRes = await mod.presentPaymentSheet();
  if (presentRes?.error) {
    return {
      supported: true,
      canceled: presentRes.error.code === 'Canceled',
      error: presentRes.error.message,
    };
  }

  return { supported: true, paid: true };
}
