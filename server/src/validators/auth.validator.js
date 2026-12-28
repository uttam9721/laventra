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

const registerEmailSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    fullName: z.string().trim().min(2).max(80).optional(),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number')
      .optional(),
    dialCode: z.string().trim().min(2).max(6).default('+91'),
  })
  .refine((data) => Boolean(data.name || data.fullName), {
    message: 'Name is required',
    path: ['name'],
  });

const loginEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit reset code'),
  newPassword: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

module.exports = {
  sendOtpSchema,
  verifyOtpSchema,
  registerEmailSchema,
  loginEmailSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
