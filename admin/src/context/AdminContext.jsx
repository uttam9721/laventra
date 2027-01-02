/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { adminApi, ADMIN_TOKEN_KEY } from '../api/adminApi';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(window.localStorage.getItem(ADMIN_TOKEN_KEY)),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const signIn = useCallback(
    async (email, password) => {
      const res = await adminApi.login(email, password);
      if (res?.requires2FA) {
        return res;
      }
      if (res?.token) {
        window.localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
        setIsAuthenticated(true);
        showToast('Signed in to thelaventra Admin');
      }
      return res;
    },
    [showToast],
  );

  const verify2FA = useCallback(
    async (tempToken, code) => {
      const res = await adminApi.verifyLogin2FA(tempToken, code);
      if (res?.token) {
        window.localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
        setIsAuthenticated(true);
        showToast(
          res.usedRecoveryCode
            ? 'Signed in using a one-time recovery code'
            : 'Signed in to thelaventra Admin',
        );
      }
      return res;
    },
    [showToast],
  );

  const signOut = useCallback(() => {
    try {
      window.localStorage.clear();
    } catch {
      window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    setIsAuthenticated(false);
  }, []);

  const exportCsv = useCallback(
    (filename, rows) => {
      if (!rows?.length) {
        showToast('No rows to export');
        return;
      }
      const headers = Object.keys(rows[0]);
      const csv = [
        headers.join(','),
        ...rows.map((r) =>
          headers.map((h) => `"${String(r[h] ?? '').replaceAll('"', '""')}"`).join(','),
        ),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${filename}`);
    },
    [showToast],
  );

  const value = useMemo(
    () => ({
      isAuthenticated,
      signIn,
      verify2FA,
      signOut,
      searchQuery,
      setSearchQuery,
      toast,
      showToast,
      exportCsv,
    }),
    [isAuthenticated, signIn, verify2FA, signOut, searchQuery, toast, showToast, exportCsv],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
