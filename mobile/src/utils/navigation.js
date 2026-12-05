import { router } from 'expo-router';

/**
 * Safely navigates back if a previous screen exists in the active stack;
 * otherwise replaces with a deterministic fallback route to prevent
 * unhandled GO_BACK errors on deep links or post-replace screens.
 */
export function safeGoBack(fallback = '/(tabs)') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}

