import { fileURLToPath as __fileURLToPath } from 'url';
const __filename = __fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const trimmedStr = z.string().trim().optional().default('');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().trim().min(1, 'MONGODB_URI is required'),
  CORS_ORIGIN: z.string().trim().default('*'),
  JWT_ACCESS_SECRET: z.string().trim().min(16, 'JWT_ACCESS_SECRET must be at least 16 chars'),
  JWT_REFRESH_SECRET: z.string().trim().min(16, 'JWT_REFRESH_SECRET must be at least 16 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().default('7d'),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().default('30d'),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  CASHFREE_APP_ID: trimmedStr,
  CASHFREE_SECRET_KEY: trimmedStr,
  CASHFREE_WEBHOOK_SECRET: trimmedStr,
  CASHFREE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  CASHFREE_TEST_FALLBACK: z
    .string()
    .trim()
    .optional()
    .default(process.env.NODE_ENV === 'production' ? 'false' : 'true')
    .transform((v) => v !== 'false'),
  FIREBASE_PROJECT_ID: trimmedStr,
  FIREBASE_CLIENT_EMAIL: trimmedStr,
  FIREBASE_PRIVATE_KEY: trimmedStr,
  FIREBASE_SERVICE_ACCOUNT_PATH: trimmedStr,
  RESEND_API_KEY: trimmedStr,
  EMAIL_FROM: trimmedStr,
  COMPANY_NAME: z.string().trim().optional().default('TheLaventra'),
  COMPANY_EMAIL: trimmedStr,
  COMPANY_LOGO_URL: trimmedStr,
  APP_TIMEZONE: z.string().trim().default('Asia/Kolkata'),
}).superRefine((values, ctx) => {
  if (values.NODE_ENV !== 'production') return;
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    const secret = values[key];
    if (secret.length < 16 || /replace-with|change-me|your-secret/i.test(secret)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: 'Use a unique secret of at least 16 characters in production.' });
    }
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid server environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

if (env.NODE_ENV === 'production' && env.CORS_ORIGIN === '*') {
  console.warn('[env] Warning: CORS_ORIGIN is set to "*" in production. Consider setting explicit origins.');
}

env.hasCashfree = Boolean(env.CASHFREE_APP_ID && env.CASHFREE_SECRET_KEY);
env.hasFirebase = Boolean(
  env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY),
);

export { env };