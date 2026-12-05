const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests, please try again shortly.',
    },
  },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    error: {
      code: 'OTP_RATE_LIMITED',
      message: 'Too many OTP requests. Please wait 15 minutes before retrying.',
    },
  },
});

module.exports = { apiLimiter, otpLimiter };
