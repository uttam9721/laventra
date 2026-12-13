const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { otpLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  loginEmailSchema,
  refreshTokenSchema,
  registerEmailSchema,
  // sendOtpSchema,
  // verifyOtpSchema,
} = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', validate(registerEmailSchema), authController.registerWithEmail);
router.post('/login', validate(loginEmailSchema), authController.loginWithEmail);

// Twilio OTP routes commented out for now
// router.post('/send-otp', otpLimiter, validate(sendOtpSchema), authController.sendOtp);
// router.post('/verify-otp', otpLimiter, validate(verifyOtpSchema), authController.verifyOtp);

router.post('/refresh', validate(refreshTokenSchema), authController.refreshSession);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);

module.exports = router;
