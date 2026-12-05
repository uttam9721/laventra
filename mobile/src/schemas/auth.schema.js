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
        .regex(/^\d{4}$/, 'Enter the 4-digit OTP (Demo OTP: 1234)'),
});
