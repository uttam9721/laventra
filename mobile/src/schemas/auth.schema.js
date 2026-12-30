import { z } from 'zod';
export const phoneLoginSchema = z.object({
    dialCode: z.string().min(2, 'Select a country code'),
    phone: z
        .string()
        .trim()
        .regex(/^\d+$/, 'Enter digits only')
        .min(8, 'Enter a valid mobile number')
        .max(11, 'Mobile number is too long'),
});
export const otpVerifySchema = z.object({
    otp: z
        .string()
        .trim()
        .regex(/^\d{4,6}$/, 'Enter the 6-digit OTP'),
});
export const emailLoginSchema = z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z.string().trim().optional(),
});
export const emailRegisterSchema = z.object({
    fullName: z.string().trim().min(2, 'Enter your full name'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z
        .string()
        .trim()
        .regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'),
    acceptedPrivacy: z
        .boolean()
        .refine((v) => v === true, 'Please accept the Privacy Policy & Terms to register'),
});
