const { z } = require('zod');

const sendOtpSchema = z.object({
  dialCode: z.string().trim().min(2).max(6).default('+91'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8,12}$/, 'Enter a valid 8-12 digit mobile number'),
});

const verifyOtpSchema = z.object({
  dialCode: z.string().trim().min(2).max(6).default('+91'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8,12}$/, 'Enter a valid mobile number'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'Enter the 4-6 digit OTP'),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

module.exports = { sendOtpSchema, verifyOtpSchema, refreshTokenSchema };
