// Rate limiting temporarily commented out per user request
// const rateLimit = require('express-rate-limit');
// const { env } = require('../config/env');
//
// const isTestEnv = env.NODE_ENV === 'test';
//
// function userOrIpKey(req) {
//   if (req.user?._id) return `user:${String(req.user._id)}`;
//   return req.ip || req.socket?.remoteAddress || 'unknown';
// }
//
// function buildLimiter({
//   windowMs,
//   max,
//   code,
//   message,
//   keyGenerator,
//   skipSuccessfulRequests = false,
//   skip,
// }) {
//   return rateLimit({
//     windowMs,
//     max: isTestEnv ? Math.max(max, 1000) : max,
//     standardHeaders: 'draft-7',
//     legacyHeaders: false,
//     skipSuccessfulRequests,
//     keyGenerator: keyGenerator || userOrIpKey,
//     skip: (req) => {
//       if (req.method === 'OPTIONS') return true;
//       return typeof skip === 'function' ? skip(req) : false;
//     },
//     handler: (req, res, _next, options) => {
//       const retryAfterSeconds = Math.ceil(options.windowMs / 1000);
//       res.setHeader('Retry-After', String(retryAfterSeconds));
//       res.status(options.statusCode).json({
//         success: false,
//         data: null,
//         error: {
//           code,
//           message,
//           retryAfterSeconds,
//         },
//         timestamp: new Date().toISOString(),
//       });
//     },
//   });
// }

const noopLimiter = (_req, _res, next) => next();

const apiLimiter = noopLimiter;
const authLimiter = noopLimiter;
const otpLimiter = noopLimiter;
const writeActionLimiter = noopLimiter;
const chatMessageLimiter = noopLimiter;
const uploadLimiter = noopLimiter;
const paymentLimiter = noopLimiter;

// const apiLimiter = (_req, _res, next) => next();
// const authLimiter = buildLimiter({
//   windowMs: 15 * 60 * 1000,
//   max: 15,
//   code: 'AUTH_RATE_LIMITED',
//   message: 'Too many sign-in attempts. Please try again in 15 minutes.',
//   skipSuccessfulRequests: true,
//   keyGenerator: (req) => req.ip || req.socket?.remoteAddress || 'unknown',
// });
// const otpLimiter = buildLimiter({
//   windowMs: 15 * 60 * 1000,
//   max: 5,
//   code: 'OTP_RATE_LIMITED',
//   message: 'Too many OTP requests. Please wait 15 minutes before retrying.',
//   keyGenerator: (req) => req.ip || req.socket?.remoteAddress || 'unknown',
// });
// const writeActionLimiter = buildLimiter({
//   windowMs: 60 * 1000,
//   max: 60,
//   code: 'WRITE_RATE_LIMITED',
//   message: 'You are performing actions too quickly. Please slow down.',
// });
// const chatMessageLimiter = buildLimiter({
//   windowMs: 60 * 1000,
//   max: 30,
//   code: 'CHAT_RATE_LIMITED',
//   message: 'Too many messages sent. Please wait a moment before sending more.',
// });
// const uploadLimiter = buildLimiter({
//   windowMs: 15 * 60 * 1000,
//   max: 15,
//   code: 'UPLOAD_RATE_LIMITED',
//   message: 'Too many photo uploads. Please wait before uploading again.',
// });
// const paymentLimiter = buildLimiter({
//   windowMs: 15 * 60 * 1000,
//   max: 15,
//   code: 'PAYMENT_RATE_LIMITED',
//   message: 'Too many billing requests. Please try again shortly.',
// });

module.exports = {
  apiLimiter,
  authLimiter,
  otpLimiter,
  writeActionLimiter,
  chatMessageLimiter,
  uploadLimiter,
  paymentLimiter,
};
