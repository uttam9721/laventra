import express from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { authLimiter, otpLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  forgotPasswordSchema,
  loginEmailSchema,
  refreshTokenSchema,
  registerEmailSchema,
  resetPasswordSchema,
  sendEmailOtpSchema,
  verifyEmailOtpSchema,
} from '../validators/auth.validator.js';

const router = express.Router();

router.post('/register', authLimiter, validate(registerEmailSchema), authController.registerUser);
router.post('/login', authLimiter, validate(loginEmailSchema), authController.loginUser);
router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authController.resetPassword);

router.post('/send-email-otp', otpLimiter, validate(sendEmailOtpSchema), authController.sendEmailOtp);
router.post('/verify-email-otp', authLimiter, validate(verifyEmailOtpSchema), authController.verifyEmailOtp);

router.post('/refresh', authLimiter, validate(refreshTokenSchema), authController.refreshSession);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);

export default router;