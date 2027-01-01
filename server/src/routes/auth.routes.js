const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { authLimiter, otpLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  forgotPasswordSchema,
  loginEmailSchema,
  refreshTokenSchema,
  registerEmailSchema,
  resetPasswordSchema,
  sendEmailOtpSchema,
  sendOtpSchema,
  verifyEmailOtpSchema,
  verifyOtpSchema,
} = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', authLimiter, validate(registerEmailSchema), authController.registerUser);
router.post('/login', authLimiter, validate(loginEmailSchema), authController.loginUser);
router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

router.post('/send-email-otp', otpLimiter, validate(sendEmailOtpSchema), authController.sendEmailOtp);
router.post('/verify-email-otp', authLimiter, validate(verifyEmailOtpSchema), authController.verifyEmailOtp);

router.post('/send-otp', otpLimiter, validate(sendOtpSchema), authController.sendOtp);
router.post('/verify-otp', otpLimiter, validate(verifyOtpSchema), authController.verifyOtp);

router.post('/refresh', authLimiter, validate(refreshTokenSchema), authController.refreshSession);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);
// User administration requires a separate, explicit admin authorization layer.

module.exports = router;
