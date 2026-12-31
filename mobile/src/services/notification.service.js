import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { ENV } from '@/constants/env';
import { apiClient } from './api.client';

const MOBILE_FCM_KEY = 'laventra_android_fcm_token';

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.appOwnership === 'expo' ||
  Boolean(Constants.expoGoConfig);

function getNotificationsModule() {
  if (Platform.OS === 'web' || isExpoGo) {
    return null;
  }
  try {
    return require('expo-notifications');
  } catch {
    return null;
  }
}

export const notificationService = {
  configureForegroundHandler() {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: false,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    } catch {
      // Ignore
    }
  },

  async requestPermissionIfNeeded() {
    const Notifications = getNotificationsModule();
    if (!Notifications) return false;
    try {
      const existing = await Notifications.getPermissionsAsync();
      if (existing.granted) return true;
      const asked = await Notifications.requestPermissionsAsync();
      return asked.granted;
    } catch {
      return false;
    }
  },

  async scheduleDemoLocalNotification(title, body) {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;
    try {
      const granted = await this.requestPermissionIfNeeded();
      if (!granted) return;
      await Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: null,
      });
    } catch {
      // Ignore
    }
  },

  async fetchNotifications(localItems) {
    if (!ENV.USE_MOCK_API) {
      return apiClient.request('/notifications');
    }
    return {
      success: true,
      data: localItems,
      timestamp: new Date().toISOString(),
    };
  },

  async markReadRemote(id) {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request(`/notifications/${id}/read`, { method: 'PATCH' });
  },

  async markAllReadRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/notifications/read-all', { method: 'PATCH' });
  },

  async ensureAndroidChannels() {
    const Notifications = getNotificationsModule();
    if (!Notifications || Platform.OS !== 'android') return;
    try {
      await Promise.all([
        Notifications.setNotificationChannelAsync('laventra_social', {
          name: 'Likes & Interests',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
        }),
        Notifications.setNotificationChannelAsync('laventra_chat', {
          name: 'Chat Messages',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
        }),
        Notifications.setNotificationChannelAsync('laventra_subscription', {
          name: 'Subscription Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          sound: 'default',
        }),
      ]);
    } catch {
      // Ignore channel setup errors
    }
  },

  async registerAndroidFcmToken() {
    if (ENV.USE_MOCK_API || Platform.OS !== 'android') return null;
    const Notifications = getNotificationsModule();
    if (!Notifications) return null;
    try {
      await this.ensureAndroidChannels();
      const granted = await this.requestPermissionIfNeeded();
      if (!granted) return null;
      const deviceToken = await Notifications.getDevicePushTokenAsync();
      const token = String(deviceToken?.data || '').trim();
      if (!token) return null;
      await SecureStore.setItemAsync(MOBILE_FCM_KEY, token).catch(() => {});
      await apiClient.request('/notifications/fcm-token', {
        method: 'POST',
        body: { token, platform: 'android' },
      });
      return token;
    } catch {
      return null;
    }
  },

  async removeAndroidFcmToken() {
    if (ENV.USE_MOCK_API) return;
    try {
      const token = await SecureStore.getItemAsync(MOBILE_FCM_KEY).catch(() => null);
      if (token) {
        await apiClient.request('/notifications/fcm-token', {
          method: 'DELETE',
          body: { token },
        }).catch(() => {});
        await SecureStore.deleteItemAsync(MOBILE_FCM_KEY).catch(() => {});
      }
    } catch {
      // Ignore cleanup errors on logout
    }
  },

  subscribeNotificationResponses(onNavigate) {
    const Notifications = getNotificationsModule();
    if (!Notifications || typeof onNavigate !== 'function') return () => {};

    const routeFromData = (data = {}) => {
      switch (data.type) {
        case 'SUPER_LIKE':
          return data.senderProfileId ? `/profile/${data.senderProfileId}` : '/(tabs)/matches';
        case 'SEND_INTEREST':
          return data.senderProfileId ? `/profile/${data.senderProfileId}` : '/interests';
        case 'NEW_MESSAGE':
          return data.senderProfileId ? `/chat/${data.senderProfileId}` : '/(tabs)/chat';
        case 'SUBSCRIPTION_EXPIRY_REMINDER':
          return '/membership';
        default:
          return '/notifications';
      }
    };

    // Handle terminated / cold-start notification tap
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        const data = response?.notification?.request?.content?.data;
        if (data) onNavigate(routeFromData(data));
      })
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data || {};
      onNavigate(routeFromData(data));
    });

    const tokenSub = Notifications.addPushTokenListener?.(() => {
      this.registerAndroidFcmToken();
    });

    return () => {
      sub?.remove?.();
      tokenSub?.remove?.();
    };
  },

  async clearAllRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/notifications', { method: 'DELETE' });
  },
};
