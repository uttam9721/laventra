const crypto = require('crypto');
const twilio = require('twilio');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { ApiError } = require('../middlewares/error.middleware');
const OtpSession = require('../models/OtpSession.model');

let twilioClient = null;

function getTwilioClient() {
  if (!twilioClient && (env.hasTwilioVerify || env.hasTwilioSms)) {
    if (env.TWILIO_API_KEY_SID && env.TWILIO_API_KEY_SECRET) {
      twilioClient = twilio(env.TWILIO_API_KEY_SID, env.TWILIO_API_KEY_SECRET, {
        accountSid: env.TWILIO_ACCOUNT_SID,
      });
    } else {
      twilioClient = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
    }
  }
  return twilioClient;
}

function hashOtp(otp, e164Phone) {
  return crypto
    .createHash('sha256')
    .update(`${otp}:${e164Phone}:${env.JWT_ACCESS_SECRET}`)
    .digest('hex');
}

function generateNumericOtp(length = 4) {
  const min = 10 ** (length - 1);
  const max = 10 ** length - 1;
  return String(crypto.randomInt(min, max + 1));
}

function formatE164(dialCode, phone) {
  const cleanDial = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  const digits = phone.replace(/\D/g, '');
  return `${cleanDial}${digits}`;
}

/**
 * Industry-standard Twilio OTP service:
 * 1. Validates Twilio credentials format cleanly.
 * 2. Uses Twilio Verify v2 (VA...) if configured, else Twilio Programmable SMS (+1...).
 * 3. In development with TWILIO_DEV_FALLBACK=true and no partial misconfigured keys, falls back to DEV_OTP_CODE.
 */
async function sendOtp({ dialCode, phone }) {
  const e164Phone = formatE164(dialCode, phone);
  const expiresAt = new Date(Date.now() + env.OTP_TTL_SECONDS * 1000);

  await OtpSession.deleteMany({ e164Phone });

  if (env.hasTwilioVerify) {
    try {
      const client = getTwilioClient();
      await client.verify.v2
        .services(env.TWILIO_VERIFY_SERVICE_SID)
        .verifications.create({ to: e164Phone, channel: 'sms' });

      await OtpSession.create({
        e164Phone,
        channel: 'twilio_verify',
        expiresAt,
      });

      logger.info('OTP dispatched via Twilio Verify', { to: e164Phone });
      return { channel: 'twilio_verify', expiresInSeconds: env.OTP_TTL_SECONDS };
    } catch (err) {
      logger.error('Twilio Verify dispatch failed', { message: err.message });
      if (!(env.TWILIO_DEV_FALLBACK && env.NODE_ENV !== 'production')) {
        throw new ApiError(
          502,
          'TWILIO_DELIVERY_FAILED',
          `Twilio Verify error: ${err.message}`,
        );
      }
      logger.warn('Falling back to dev OTP after Twilio Verify error', { to: e164Phone });
    }
  }

  if (env.hasTwilioSms) {
    try {
      const otpCode = generateNumericOtp(4);
      const client = getTwilioClient();

      await client.messages.create({
        body: `Your Laventra verification OTP is ${otpCode}. Valid for ${Math.round(env.OTP_TTL_SECONDS / 60)} minutes. Do not share with anyone.`,
        from: env.TWILIO_PHONE_NUMBER,
        to: e164Phone,
      });

      await OtpSession.create({
        e164Phone,
        otpHash: hashOtp(otpCode, e164Phone),
        channel: 'twilio_sms',
        expiresAt,
      });

      logger.info('OTP dispatched via Twilio SMS', { to: e164Phone });
      return { channel: 'twilio_sms', expiresInSeconds: env.OTP_TTL_SECONDS };
    } catch (err) {
      logger.error('Twilio SMS dispatch failed', { message: err.message });
      throw new ApiError(
        502,
        'TWILIO_DELIVERY_FAILED',
        `Twilio SMS error: ${err.message}`,
      );
    }
  }

  if (env.twilioConfigError && !env.TWILIO_DEV_FALLBACK) {
    throw new ApiError(503, 'TWILIO_CONFIG_INVALID', env.twilioConfigError);
  }

  if (!env.TWILIO_DEV_FALLBACK || env.NODE_ENV === 'production') {
    throw new ApiError(
      503,
      'TWILIO_NOT_CONFIGURED',
      'Twilio credentials are not configured on the server.',
    );
  }

  if (env.twilioConfigError) {
    logger.warn('Twilio key format issue — falling back to DEV OTP', {
      issue: env.twilioConfigError,
    });
  } else {
    logger.warn('Twilio keys not set — using local DEV fallback OTP', {
      to: e164Phone,
    });
  }

  const devOtp = env.DEV_OTP_CODE;
  await OtpSession.create({
    e164Phone,
    otpHash: hashOtp(devOtp, e164Phone),
    channel: 'dev_fallback',
    expiresAt,
  });

  return {
    channel: 'dev_fallback',
    expiresInSeconds: env.OTP_TTL_SECONDS,
    demoHint: env.twilioConfigError
      ? `Twilio needs AC.../VA... keys (using Dev OTP ${devOtp} meanwhile)`
      : `Dev OTP is ${devOtp}`,
  };
}

async function verifyOtp({ dialCode, phone, otp }) {
  const e164Phone = formatE164(dialCode, phone);
  const session = await OtpSession.findOne({ e164Phone }).sort({ createdAt: -1 });

  if (!session || session.expiresAt < new Date()) {
    throw new ApiError(400, 'OTP_EXPIRED', 'OTP expired or not requested. Please resend OTP.', 'otp');
  }

  if (session.attempts >= 5) {
    await OtpSession.deleteMany({ e164Phone });
    throw new ApiError(429, 'OTP_MAX_ATTEMPTS', 'Too many wrong attempts. Request a new OTP.', 'otp');
  }

  if (session.channel === 'twilio_verify') {
    const client = getTwilioClient();
    const check = await client.verify.v2
      .services(env.TWILIO_VERIFY_SERVICE_SID)
      .verificationChecks.create({ to: e164Phone, code: otp });

    if (check.status !== 'approved') {
      session.attempts += 1;
      await session.save();
      throw new ApiError(400, 'INVALID_OTP', 'Incorrect OTP code. Please try again.', 'otp');
    }

    await OtpSession.deleteMany({ e164Phone });
    return { e164Phone, verifiedVia: 'twilio_verify' };
  }

  const expectedHash = hashOtp(otp, e164Phone);
  const valid =
    session.otpHash &&
    crypto.timingSafeEqual(Buffer.from(expectedHash), Buffer.from(session.otpHash));

  if (!valid) {
    session.attempts += 1;
    await session.save();
    throw new ApiError(
      400,
      'INVALID_OTP',
      session.channel === 'dev_fallback'
        ? `Invalid OTP. Dev fallback OTP is ${env.DEV_OTP_CODE}.`
        : 'Incorrect OTP code. Please try again.',
      'otp',
    );
  }

  await OtpSession.deleteMany({ e164Phone });
  return { e164Phone, verifiedVia: session.channel };
}

module.exports = { sendOtp, verifyOtp, formatE164 };
