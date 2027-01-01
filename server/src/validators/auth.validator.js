const { z } = require('zod');

const sendEmailOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8,12}$/, 'Enter a valid mobile number')
    .optional(),
  dialCode: z.string().trim().min(2).max(6).default('+91'),
  intent: z.enum(['register', 'login', 'reset']).default('login'),
});

const verifyEmailOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'Enter the 4-6 digit OTP'),
  intent: z.enum(['register', 'login']).default('login'),
});

const sendOtpSchema = z.object({
  dialCode: z.string().trim().min(2).max(6).default('+91'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{8,12}$/, 'Enter a valid 8-12 digit mobile number'),
  intent: z.enum(['register', 'login', 'reset']).optional(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').optional(),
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
  intent: z.enum(['register', 'login']).optional(),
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
    otp: z
      .string()
      .trim()
      .regex(/^\d{4,6}$/, 'Enter the 4-6 digit OTP')
      .optional(),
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

const forgotPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address').optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\d{8,12}$/, 'Enter a valid mobile number')
      .optional(),
    dialCode: z.string().trim().min(2).max(6).default('+91'),
    identifier: z.string().trim().min(3).max(120).optional(),
  })
  .refine((data) => Boolean(data.email || data.phone || data.identifier), {
    message: 'Registered mobile number or email is required',
  });

const resetPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address').optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\d{8,12}$/, 'Enter a valid mobile number')
      .optional(),
    dialCode: z.string().trim().min(2).max(6).default('+91'),
    identifier: z.string().trim().min(3).max(120).optional(),
    otp: z
      .string()
      .trim()
      .regex(/^\d{4,6}$/, 'Enter the 4-6 digit reset OTP'),
    newPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(100),
  })
  .refine((data) => Boolean(data.email || data.phone || data.identifier), {
    message: 'Registered mobile number or email is required',
  });

module.exports = {
  sendEmailOtpSchema,
  verifyEmailOtpSchema,
  sendOtpSchema,
  verifyOtpSchema,
  registerEmailSchema,
  loginEmailSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
