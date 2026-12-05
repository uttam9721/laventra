import React, { createContext, useContext, useEffect } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import { useColorScheme as useNativeWindColorScheme } from 'nativewind';
import * as SystemUI from 'expo-system-ui';
import { DARK_PALETTE, LIGHT_PALETTE } from './colors';
import { useAppStore } from '@/store/useAppStore';

const ThemeContext = createContext({
  colors: LIGHT_PALETTE,
  isDark: false,
});

export function ThemeProvider({ children }) {
  const themePreference = useAppStore((s) => s.themePreference);
  const systemScheme = useSystemColorScheme();
  const { setColorScheme } = useNativeWindColorScheme();

  const resolvedDark =
    themePreference === 'dark' ||
    (themePreference === 'system' && systemScheme === 'dark');

  const colors = resolvedDark ? DARK_PALETTE : LIGHT_PALETTE;

  useEffect(() => {
    try {
      setColorScheme(themePreference);
    } catch {
      // Ignore if color scheme setter is unavailable
    }
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});
  }, [themePreference, colors.bg, setColorScheme]);

  return (
    <ThemeContext.Provider value={{ colors, isDark: resolvedDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
