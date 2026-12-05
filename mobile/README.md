# Saath – Indian Matrimonial Mobile Application

> **"Rishta wahi, jo dil se jude."**

Saath is a native Android & iOS matrimonial mobile application built with **Expo**, **React Native (JavaScript / JSX)**, **Expo Router**, **NativeWind**, **Zustand**, **React Hook Form**, and **Zod**.

> **Demo Mode Notice:** This repository contains the complete interactive frontend application using local mock data and device persistence (`AsyncStorage` + `expo-secure-store`). Demo OTP is `1234`. No real SMS, Aadhaar/PAN document upload, Socket.io server, or Razorpay payments are active yet.

---

## Tech Stack

- **Framework:** Expo (SDK 58) + React Native
- **Language:** JavaScript / JSX (`jsconfig.json` with `@/*` path alias)
- **Navigation:** Expo Router (`src/app/`) with custom 5-tab bottom bar + stack navigation
- **Styling:** NativeWind + custom Light & Dark theme palette (`Young Serif` + `Hind` fonts)
- **State & Persistence:** Zustand + `AsyncStorage` + `expo-secure-store`
- **Forms & Validation:** React Hook Form + Zod
- **Media & Native APIs:** `expo-image-picker`, `expo-notifications`, `expo-linear-gradient`, `react-native-reanimated`, `lucide-react-native`

---

## How to Start & Run on Your Phone (Android & iOS)

### 1. Install Expo Go on your phone
- **Android:** Install **Expo Go** from the Google Play Store.
- **iPhone (iOS):** Install **Expo Go** from the Apple App Store.

### 2. Connect phone & PC to the same Wi-Fi
Make sure your computer and your phone are on the **same Wi-Fi network** (or use `--tunnel` if on different networks / behind a firewall).

### 3. Install dependencies & start the Expo dev server
```bash
npm install
npx expo start
```

If your phone cannot connect over local Wi-Fi, start with tunnel mode:
```bash
npx expo start --tunnel
```

### 4. Open on your phone
- **Android:** Open the **Expo Go** app and tap **Scan QR code**, then scan the QR code printed in your terminal.
- **iPhone:** Open the default **Camera** app, point it at the QR code in your terminal, and tap the **Open in Expo Go** banner.

### 5. Demo Login Credentials
1. Tap **Shuru Karein** on the Welcome screen.
2. Enter any 10-digit mobile number (e.g. `9876543210`).
3. Enter Demo OTP **`1234`** (or tap **Autofill Demo OTP**).
4. Complete the 7-step registration wizard (drafts auto-save as you go!).

---

## Other Useful Commands

```bash
npm start              # Start Expo dev server
npm run android        # Open directly on connected Android device/emulator
npm run ios            # Open directly on iOS simulator (macOS)
npx expo lint          # Lint codebase
npx expo-doctor        # Check Expo SDK & dependency health
```

---

## Project Structure

```text
src/
  app/
    _layout.jsx             # Root stack, fonts, theme, notifications, toast
    index.jsx               # Session & onboarding redirect gate
    (auth)/                 # Welcome, Mobile Login, Demo OTP
    (onboarding)/           # 7-step registration wizard + completion screen
    (tabs)/                 # Home, Search, Shortlist, Inbox, Profile
    profile/[id].jsx        # Candidate profile gallery, compatibility, block/report
    chat/[id].jsx           # Local demo chat thread
    interests/index.jsx     # Received, Sent, Accepted, Declined interests
    membership/index.jsx    # Free / Silver / Gold / Premium demo plans
    notifications/index.jsx # Notification center
    settings/index.jsx      # Privacy, theme, notifications, logout, delete demo data
  components/               # Reusable UI components, forms, cards, modals, tab bar
  services/                 # Clean API-ready service layer (auth, profile, match, chat, etc.)
  store/                    # Zustand store with AsyncStorage + SecureStore persistence
  schemas/                  # Zod validation schemas
  data/                     # 12 Indian demo profiles, plans, mock chats & notifications
  theme/                    # Light & Dark palettes + typography
  utils/                    # Age, match scoring, completion %, storage helpers
```

See [docs/BACKEND_INTEGRATION.md](./docs/BACKEND_INTEGRATION.md) for connecting the future Node.js + Express + MongoDB + Socket.io backend.
