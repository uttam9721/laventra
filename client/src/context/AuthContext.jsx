/* eslint react-refresh/only-export-components: off */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi, profilesApi } from '../api';
import {
  getAccessToken,
  setTokens,
  clearTokens,
} from '../api/client';
import { disconnectSocket } from '../api/socket';
import { detectCurrentLocation, getCachedLocation } from '../utils/location';

export function isProfileComplete(user) {
  if (!user) return false;
  if (user.onboardingCompleted === false || user.isNewUser === true) return false;
  if (user.onboardingCompleted === true || user.isProfileComplete === true || user.profileCompleted === true) return true;
  const hasName = Boolean(
    user.name && user.name !== 'Member' && user.name !== user.phone
  );
  const hasCore = Boolean(user.city && (user.profession || user.education));
  return hasName && hasCore;
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [accessToken, setAccessToken] = useState(() => getAccessToken());

  const isAuthenticated = Boolean(accessToken);

  useEffect(() => {
    const handleCleared = () => {
      setAccessToken(null);
      queryClient.clear();
    };
    window.addEventListener('laventra:auth-cleared', handleCleared);
    return () => window.removeEventListener('laventra:auth-cleared', handleCleared);
  }, [queryClient]);

  const sendOtp = useCallback(async (phone, dialCode = '+91', extra = {}) => {
    return authApi.sendOtp(phone, dialCode, extra);
  }, []);

  const sendEmailOtp = useCallback(async (email, intent = 'login', extra = {}) => {
    return authApi.sendEmailOtp(email, intent, extra);
  }, []);

  const applyAuthResponse = useCallback(
    (res, fallbackLabel = 'Member') => {
      const d = res?.data || res || {};
      const token =
        res?.accessToken ||
        res?.token ||
        res?.jwt ||
        res?.tokens?.accessToken ||
        d?.accessToken ||
        d?.token ||
        d?.jwt ||
        d?.tokens?.accessToken ||
        d?.session?.accessToken;
      const refresh =
        res?.refreshToken ||
        res?.tokens?.refreshToken ||
        d?.refreshToken ||
        d?.tokens?.refreshToken ||
        d?.session?.refreshToken;

      if (!token) {
        throw new Error('Authentication token missing in server response.');
      }

      disconnectSocket();
      setTokens(token, refresh);
      setAccessToken(token);

      const cachedLoc = getCachedLocation();
      const userObj = d?.user || res?.user || {};
      const profileObj = d?.profile || res?.profile || {};
      const normalizedUser = {
        ...userObj,
        ...profileObj,
        city: profileObj?.city || userObj?.city || cachedLoc?.city || '',
        state: profileObj?.state || userObj?.state || cachedLoc?.state || '',
        name:
          profileObj?.name ||
          profileObj?.fullName ||
          userObj?.name ||
          userObj?.fullName ||
          userObj?.email ||
          userObj?.phone ||
          fallbackLabel,
        email: d?.session?.email || userObj?.email || profileObj?.email || '',
        phone: d?.session?.phone || userObj?.phone || profileObj?.phone || '',
        verificationStatus: profileObj?.verificationStatus || 'unverified',
        verified: profileObj?.verificationStatus === 'verified',
        plan: d?.settings?.subscriptionTier || d?.subscription?.tier || userObj?.plan || profileObj?.plan || 'Free',
      };
      queryClient.setQueryData(['user'], normalizedUser);
      queryClient.invalidateQueries();

      // Detect and save current browser/GPS location by default on login
      void (async () => {
        try {
          const detected = await detectCurrentLocation();
          if (!detected?.city) return;
          const patch = {
            city: detected.city,
            ...(detected.state ? { state: detected.state } : {}),
          };
          queryClient.setQueryData(['user'], (prev) =>
            prev ? { ...prev, ...patch } : prev
          );
          await profilesApi.updateMe(patch);
          queryClient.invalidateQueries({ queryKey: ['user'] });
          queryClient.invalidateQueries({ queryKey: ['profiles'] });
          queryClient.invalidateQueries({ queryKey: ['matches'] });
        } catch {
          // Non-blocking: ignore location permission or network failures
        }
      })();

      return { ...res, normalizedUser };
    },
    [queryClient]
  );

  const registerWithEmail = useCallback(
    async (payload) => {
      const res = await authApi.register(payload);
      return applyAuthResponse(res, payload?.fullName || payload?.email || 'Member');
    },
    [applyAuthResponse]
  );

  const loginWithEmail = useCallback(
    async (email, password) => {
      const res = await authApi.login(email, password);
      return applyAuthResponse(res, email || 'Member');
    },
    [applyAuthResponse]
  );

  const verifyOtp = useCallback(
    async (phone, otp, dialCode = '+91', extra = {}) => {
      const res = await authApi.verifyOtp(phone, otp, dialCode, extra);
      return applyAuthResponse(res, phone || 'Member');
    },
    [applyAuthResponse]
  );

  const verifyEmailOtp = useCallback(
    async (email, otp, intent = 'login') => {
      const res = await authApi.verifyEmailOtp(email, otp, intent);
      if (intent === 'login') {
        return applyAuthResponse(res, email || 'Member');
      }
      return res;
    },
    [applyAuthResponse]
  );

  const logout = useCallback(async ({ skipApi = false } = {}) => {
    try {
      if (!skipApi && getAccessToken()) {
        await authApi.logout();
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      disconnectSocket();
      clearTokens();
      try {
        localStorage.removeItem('laventra_registration_draft');
      } catch {
        // ignore
      }
      setAccessToken(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        isAuthenticated,
        sendOtp,
        sendEmailOtp,
        registerWithEmail,
        loginWithEmail,
        verifyOtp,
        verifyEmailOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
