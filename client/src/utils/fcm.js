import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, getToken, onMessage, deleteToken, isSupported } from 'firebase/messaging';
import { notificationsApi } from '../api';

const FCM_STORAGE_KEY = 'laventra_web_fcm_token';

function getFirebaseWebConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  };
}

export function isWebFcmConfigured() {
  const cfg = getFirebaseWebConfig();
  return Boolean(
    cfg.apiKey &&
      cfg.projectId &&
      cfg.messagingSenderId &&
      cfg.appId &&
      import.meta.env.VITE_FIREBASE_VAPID_KEY,
  );
}

export function resolveNotificationRoute(data = {}) {
  if (data.route) return data.route;
  switch (data.type) {
    case 'SUPER_LIKE':
      return data.senderProfileId ? `/app/matches?profileId=${data.senderProfileId}` : '/app/matches';
    case 'SEND_INTEREST':
      return data.senderProfileId ? `/app/interests?profileId=${data.senderProfileId}` : '/app/interests';
    case 'NEW_MESSAGE':
      return data.senderProfileId ? `/app/chat?profileId=${data.senderProfileId}` : '/app/chat';
    case 'SUBSCRIPTION_EXPIRY_REMINDER':
      return '/app/plans';
    default:
      return '/app/notifications';
  }
}

let cachedMessaging = null;

async function getFirebaseMessagingInstance() {
  if (cachedMessaging) return cachedMessaging;
  if (typeof window === 'undefined' || !isWebFcmConfigured()) return null;
  const supported = await isSupported().catch(() => false);
  if (!supported) return null;

  const cfg = getFirebaseWebConfig();
  const app = getApps().length ? getApps()[0] : initializeApp(cfg);
  cachedMessaging = getMessaging(app);
  return cachedMessaging;
}

export async function initWebFcmAndRegister() {
  try {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      return null;
    }
    if (!isWebFcmConfigured()) return null;

    if (Notification.permission === 'denied') return null;
    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    if (permission !== 'granted') return null;

    const messaging = await getFirebaseMessagingInstance();
    if (!messaging) return null;

    const cfg = getFirebaseWebConfig();
    const swParams = new URLSearchParams({
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket,
      messagingSenderId: cfg.messagingSenderId,
      appId: cfg.appId,
    });

    const swRegistration = await navigator.serviceWorker.register(
      `/firebase-messaging-sw.js?${swParams.toString()}`,
    );

    const token = await getToken(messaging, {
      vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: swRegistration,
    });

    if (token) {
      localStorage.setItem(FCM_STORAGE_KEY, token);
      await notificationsApi.registerFcmToken({
        token,
        platform: 'web',
        deviceId: navigator.userAgent.slice(0, 100),
      });
    }
    return token || null;
  } catch {
    return null;
  }
}

export async function unregisterWebFcmOnLogout() {
  try {
    const token = localStorage.getItem(FCM_STORAGE_KEY);
    if (token) {
      await notificationsApi.removeFcmToken({ token }).catch(() => {});
      localStorage.removeItem(FCM_STORAGE_KEY);
    }
    const messaging = await getFirebaseMessagingInstance();
    if (messaging) {
      await deleteToken(messaging).catch(() => {});
    }
  } catch {
    // Ignore cleanup errors during logout
  }
}

export async function listenForegroundFcm(onPayload) {
  const messaging = await getFirebaseMessagingInstance();
  if (!messaging) return () => {};
  return onMessage(messaging, (payload) => {
    if (typeof onPayload === 'function') {
      onPayload(payload);
    }
  });
}
