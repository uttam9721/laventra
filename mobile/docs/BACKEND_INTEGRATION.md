# Saath – Future Backend Integration Guide

This frontend application is architected so the future **Node.js + Express.js + MongoDB + Redis + Socket.io + JWT + Razorpay + Cloudinary** backend can be connected without rewriting UI components.

## 1. Environment Configuration

1. Copy `.env.example` to `.env`.
2. Set:
   - `EXPO_PUBLIC_USE_MOCK_API=false`
   - `EXPO_PUBLIC_API_BASE_URL=https://your-api-domain.com/api/v1`
   - `EXPO_PUBLIC_SOCKET_URL=https://your-api-domain.com`
   - `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=<cloud_name>`
   - `EXPO_PUBLIC_RAZORPAY_KEY_ID=<rzp_key>`

All runtime flags are read centrally in `src/constants/env.js`.

## 2. Service Layer Mapping

| Frontend Service | Current Demo Behavior | Target Backend Endpoints |
| --- | --- | --- |
| `src/services/api.client.js` | `fetch` wrapper with Bearer JWT injection | All REST calls |
| `src/services/auth.service.js` | Demo OTP `1234` + `expo-secure-store` session | `POST /auth/send-otp`, `POST /auth/verify-otp`, `POST /auth/refresh`, `POST /auth/logout` |
| `src/services/profile.service.js` | Local AsyncStorage save & photo URI | `GET /profiles/me`, `PUT /profiles/me`, `POST /profiles/me/photos` (Cloudinary), `POST /profiles/me/verify` |
| `src/services/match.service.js` | Local filtering & compatibility scoring on `src/data/profiles.js` | `GET /matches/discover`, `GET /matches/search`, `POST /interests`, `PATCH /interests/:id` |
| `src/services/chat.service.js` | Local Zustand threads + simulated replies | Socket.io (`join_thread`, `send_message`, `new_message`) + `GET /chats`, `POST /chats/:threadId/messages` |
| `src/services/subscription.service.js` | Illustrative ₹0 / ₹499 / ₹999 / ₹1,999 plans | `GET /subscriptions/plans`, `POST /subscriptions/create-order` (Razorpay), `POST /subscriptions/verify` |
| `src/services/notification.service.js` | Expo local notifications + mock feed | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/push-token` |

## 3. Recommended Backend Response Envelope

Every `ApiClient.request` call expects the uniform envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Optional status message",
  "error": null,
  "timestamp": "2026-12-05T08:00:00.000Z"
}
```
