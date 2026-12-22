/**
 * Environment-based configuration for Laventra.
 * Reads EXPO_PUBLIC_* variables from mobile/.env.
 */
export const ENV = {
  APP_NAME: 'thelaventra',
  APP_TAGLINE: 'Matches built on trust and shared values.',
  LOGO_BG: '#252331',
  API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:5000/api/v1',
  SOCKET_URL: process.env.EXPO_PUBLIC_SOCKET_URL ?? 'http://127.0.0.1:5000',
  CLOUDINARY_CLOUD_NAME: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? 'laventra-demo',
  STRIPE_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? 'pk_test_demo_only',
  USE_MOCK_API: (process.env.EXPO_PUBLIC_USE_MOCK_API ?? 'false') === 'true',
  API_TIMEOUT_MS: 15000,
  DEMO_OTP: '1234',
};
