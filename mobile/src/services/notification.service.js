import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { ENV } from '@/constants/env';
import { apiClient } from './api.client';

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

  async clearAllRemote() {
    if (ENV.USE_MOCK_API) return null;
    return apiClient.request('/notifications', { method: 'DELETE' });
  },
};
