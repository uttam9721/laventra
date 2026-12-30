# Laventra Server API

Node.js + Express + MongoDB + Twilio OTP + Cashfree PG + Socket.io + JWT backend for the Laventra matrimonial mobile app.

## Endpoints (`/api/v1`)

- `GET /health` — Server & MongoDB health check
- `POST /auth/send-otp` — Dispatches OTP via Twilio Verify / Twilio SMS (or local dev fallback `1234` when Twilio env vars are unset)
- `POST /auth/verify-otp` — Verifies OTP, creates/updates user & profile, returns JWT access + refresh tokens
- `POST /auth/refresh` — Rotates access & refresh tokens
- `POST /auth/logout` — Revokes refresh token
- `GET /auth/me` — Authenticated user, settings, and profile
- `GET /profiles/me`, `PUT /profiles/me`, `POST /profiles/me/photos`, `POST /profiles/me/verify`, `PATCH /profiles/me/settings`, `DELETE /profiles/me`
- `GET /matches/discover`, `GET /matches/search`, `GET /matches/:id`, `GET /matches/shortlist`, `POST /matches/shortlist/:id`, `POST /matches/skip/:id`, `DELETE /matches/skip`, `POST /matches/block/:id`, `POST /matches/report/:id`
- `GET /interests`, `POST /interests`, `PATCH /interests/:id`
- `GET /chats`, `PATCH /chats/:profileId/read`, `POST /chats/:profileId/messages` (persists to MongoDB + emits Socket.io `chat:message`)
- `GET /subscriptions/plans`, `POST /subscriptions/select`
- `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `DELETE /notifications`
