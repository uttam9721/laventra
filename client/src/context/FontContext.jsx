/* eslint react-refresh/only-export-components: off */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const FONT_KEY = 'laventra_font_family';
const FONT_FAMILIES = ['classic', 'modern', 'editorial'];
const FontContext = createContext(null);

export function FontProvider({ children }) {
  const [fontFamily, setFontFamilyState] = useState(() => {
    try {
      const saved = localStorage.getItem(FONT_KEY);
      return FONT_FAMILIES.includes(saved) ? saved : 'classic';
    } catch {
      return 'classic';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.font = fontFamily;
    try {
      localStorage.setItem(FONT_KEY, fontFamily);
    } catch {
      // Keep the selected font for this session when storage is unavailable.
    }
  }, [fontFamily]);

  const setFontFamily = useCallback((value) => {
    if (FONT_FAMILIES.includes(value)) setFontFamilyState(value);
  }, []);

  return <FontContext.Provider value={{ fontFamily, setFontFamily }}>{children}</FontContext.Provider>;
}

export function useFontFamily() {
  const context = useContext(FontContext);
  if (!context) throw new Error('useFontFamily must be used within FontProvider');
  return context;
}
