const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

const isTestEnv = env.NODE_ENV === 'test';

function userOrIpKey(req) {
  if (req.user?._id) return `user:${String(req.user._id)}`;
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function buildLimiter({
  windowMs,
  max,
  code,
  message,
  keyGenerator,
  skipSuccessfulRequests = false,
  skip,
}) {
  return rateLimit({
    windowMs,
    max: isTestEnv ? Math.max(max, 1000) : max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    keyGenerator: keyGenerator || userOrIpKey,
    skip: (req) => {
      if (req.method === 'OPTIONS') return true;
      return typeof skip === 'function' ? skip(req) : false;
    },
    handler: (req, res, _next, options) => {
      const retryAfterSeconds = Math.ceil(options.windowMs / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(options.statusCode).json({
        success: false,
        data: null,
        error: {
          code,
          message,
          retryAfterSeconds,
        },
        timestamp: new Date().toISOString(),
      });
    },
  });
}

// General API rate limit: 300 requests / 15 min per user or IP
const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  code: 'RATE_LIMITED',
  message: 'Too many requests, please try again shortly.',
  skip: (req) => req.path === '/health' || req.path.startsWith('/docs') || req.path.startsWith('/chats'),
});

// Strict Auth brute-force protection: 15 failed attempts / 15 min per IP
const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'AUTH_RATE_LIMITED',
  message: 'Too many sign-in attempts. Please try again in 15 minutes.',
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.ip || req.socket?.remoteAddress || 'unknown',
});

// OTP abuse protection: 5 requests / 15 min per IP
const otpLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  code: 'OTP_RATE_LIMITED',
  message: 'Too many OTP requests. Please wait 15 minutes before retrying.',
  keyGenerator: (req) => req.ip || req.socket?.remoteAddress || 'unknown',
});

// Write/mutation actions (interests, super-like, profile edits): 60 req / min per user
const writeActionLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: 60,
  code: 'WRITE_RATE_LIMITED',
  message: 'You are performing actions too quickly. Please slow down.',
});

// Chat message anti-spam: 30 messages / min per user
const chatMessageLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: 30,
  code: 'CHAT_RATE_LIMITED',
  message: 'Too many messages sent. Please wait a moment before sending more.',
});

// Media upload protection: 15 uploads / 15 min per user
const uploadLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'UPLOAD_RATE_LIMITED',
  message: 'Too many photo uploads. Please wait before uploading again.',
});

// Billing & payment endpoints: 15 req / 15 min per user
const paymentLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'PAYMENT_RATE_LIMITED',
  message: 'Too many billing requests. Please try again shortly.',
});

module.exports = {
  apiLimiter,
  authLimiter,
  otpLimiter,
  writeActionLimiter,
  chatMessageLimiter,
  uploadLimiter,
  paymentLimiter,
};
