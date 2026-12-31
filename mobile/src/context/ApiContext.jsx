import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ENV } from '@/constants/env';
import { apiClient } from '@/services/api.client';
import { authService } from '@/services/auth.service';
import { matchService } from '@/services/match.service';
import { notificationService } from '@/services/notification.service';
import { profileService } from '@/services/profile.service';
import { useAppStore } from '@/store/useAppStore';

const ApiContext = createContext({
  api: apiClient.http,
  baseUrl: ENV.API_BASE_URL,
  useMockApi: ENV.USE_MOCK_API,
  serverStatus: 'checking',
  isSyncing: false,
  checkHealth: async () => false,
  refreshData: async () => {},
  sendOtp: async () => null,
  verifyOtp: async () => null,
  registerWithEmail: async () => null,
  loginWithEmail: async () => null,
  forgotPassword: async () => null,
  resetPassword: async () => null,
  saveProfile: async () => null,
  searchMatches: async () => null,
});

export function ApiProvider({ children }) {
  const session = useAppStore((s) => s.session);
  const syncWithServer = useAppStore((s) => s.syncWithServer);
  const onboardingCompleted = useAppStore((s) => s.userProfile.onboardingCompleted);

  const [serverStatus, setServerStatus] = useState(
    ENV.USE_MOCK_API ? 'mock' : 'checking',
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const checkHealth = useCallback(async () => {
    if (ENV.USE_MOCK_API) {
      setServerStatus('mock');
      return true;
    }
    try {
      const res = await apiClient.request('/health');
      const ok = Boolean(res?.success && res.data?.status === 'ok');
      setServerStatus(ok ? 'online' : 'offline');
      return ok;
    } catch {
      setServerStatus('offline');
      return false;
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (ENV.USE_MOCK_API || !session) return;
    setIsSyncing(true);
    try {
      await syncWithServer();
    } finally {
      setIsSyncing(false);
    }
  }, [session, syncWithServer]);

  useEffect(() => {
    if (ENV.USE_MOCK_API) return;
    let active = true;
    apiClient
      .request('/health')
      .then((res) => {
        if (!active) return;
        const ok = Boolean(res?.success && res.data?.status === 'ok');
        setServerStatus(ok ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setServerStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep mobile app chats, interests & profiles synced automatically every 5s
  useEffect(() => {
    if (ENV.USE_MOCK_API || !session) return;
    notificationService.registerAndroidFcmToken().catch(() => {});
    const timer = setInterval(() => {
      syncWithServer();
    }, 5000);
    return () => clearInterval(timer);
  }, [session, syncWithServer]);

  const value = useMemo(
    () => ({
      api: apiClient.http,
      baseUrl: ENV.API_BASE_URL,
      useMockApi: ENV.USE_MOCK_API,
      serverStatus,
      isSyncing,
      checkHealth,
      refreshData,
      sendOtp: (payload) => authService.sendOtp(payload),
      verifyOtp: (payload) => authService.verifyOtp(payload, onboardingCompleted),
      registerWithEmail: (payload) => authService.registerWithEmail(payload),
      loginWithEmail: (payload) => authService.loginWithEmail(payload),
      forgotPassword: (payload) => authService.forgotPassword(payload),
      resetPassword: (payload) => authService.resetPassword(payload),
      saveProfile: (profile) => profileService.saveProfile(profile),
      searchMatches: (filters) => matchService.searchProfilesRemote(filters),
      getNearbyUsers: (params = {}) => {
        const qs = new URLSearchParams(params).toString();
        return apiClient.request(`/matches/nearby${qs ? `?${qs}` : ''}`);
      },
      updateMyLocation: (payload) =>
        apiClient.request('/profiles/me/location', { method: 'POST', body: payload }),
      activateBoost: () => apiClient.request('/boost/activate', { method: 'POST' }),
      getBoostStatus: () => apiClient.request('/boost/status'),
      removeAndroidFcmToken: () => notificationService.removeAndroidFcmToken(),
    }),
    [serverStatus, isSyncing, checkHealth, refreshData, onboardingCompleted],
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi() {
  return useContext(ApiContext);
}
