/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        saath: {
          bg: '#F3EBF1',
          surface: '#FFFFFF',
          ink: '#2A1530',
          muted: '#7A6A80',
          purple: '#4A1D5C',
          rose: '#C2185B',
          gold: '#E8A317',
          border: '#EADFE6',
          soft: '#F6EDF3',
          darkBg: '#120A16',
          darkSurface: '#1E1224',
          darkInk: '#F6EBF3',
          darkMuted: '#B6A3BD',
          darkPurple: '#D9A8EE',
          darkRose: '#FF6FA5',
          darkGold: '#F2B53A',
          darkBorder: '#37233F',
          darkSoft: '#2B1A33',
        },
      },
      fontFamily: {
        serif: ['YoungSerif_400Regular'],
        sans: ['Hind_400Regular'],
        medium: ['Hind_500Medium'],
        semibold: ['Hind_600SemiBold'],
        bold: ['Hind_700Bold'],
      },
    },
  },
  plugins: [],
};
