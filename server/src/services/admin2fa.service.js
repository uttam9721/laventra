const crypto = require('crypto');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { env } = require('../config/env');
const { ApiError } = require('../middlewares/error.middleware');
const User = require('../models/User.model');

function getEncryptionKey() {
  const material = process.env.ADMIN_2FA_ENCRYPTION_KEY || env.JWT_ACCESS_SECRET;
  return crypto.createHash('sha256').update(String(material)).digest();
}

function encryptSecret(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload) {
  if (!payload || typeof payload !== 'string') return '';
  const parts = payload.split(':');
  if (parts.length !== 3) return '';
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function normalizeRecoveryCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function hashRecoveryCode(code) {
  const normalized = normalizeRecoveryCode(code);
  return crypto
    .createHash('sha256')
    .update(`${normalized}:${env.JWT_ACCESS_SECRET}`)
    .digest('hex');
}

function generateRecoveryCodes(count = 8) {
  const codes = [];
  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

async function setupAdmin2FA(adminId) {
  const admin = await User.findOne({ _id: adminId, role: 'admin' });
  if (!admin) {
    throw new ApiError(404, 'ADMIN_NOT_FOUND', 'Admin account not found');
  }

  const secret = speakeasy.generateSecret({
    name: `TheLaventra Admin (${admin.email})`,
    issuer: 'TheLaventra Admin',
    length: 20,
  });

  await User.findByIdAndUpdate(admin._id, {
    $set: { twoFactorTempSecret: encryptSecret(secret.base32) },
  });

  const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

  return {
    qrCodeDataUrl,
    manualKey: secret.base32,
  };
}

function verifyTotpDelta(encryptedSecret, rawToken) {
  const plainSecret = decryptSecret(encryptedSecret);
  if (!plainSecret) return null;
  const cleanToken = String(rawToken || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanToken)) return null;

  return speakeasy.totp.verifyDelta({
    secret: plainSecret,
    encoding: 'base32',
    token: cleanToken,
    window: 1,
  });
}

async function verifyAndEnableAdmin2FA(adminId, rawOtp) {
  const admin = await User.findOne({ _id: adminId, role: 'admin' }).select(
    '+twoFactorTempSecret +twoFactorLastStep',
  );
  if (!admin || !admin.twoFactorTempSecret) {
    throw new ApiError(400, 'SETUP_NOT_INITIATED', 'Please generate a 2FA QR code first.');
  }

  const delta = verifyTotpDelta(admin.twoFactorTempSecret, rawOtp);
  if (!delta) {
    throw new ApiError(400, 'INVALID_OTP', 'Invalid 6-digit authenticator code. Please try again.');
  }

  const step = Math.floor(Date.now() / 30000) + Number(delta.delta || 0);
  const recoveryCodes = generateRecoveryCodes(8);
  const hashedCodes = recoveryCodes.map(hashRecoveryCode);
  const now = new Date();

  await User.findByIdAndUpdate(admin._id, {
    $set: {
      twoFactorEnabled: true,
      twoFactorSecret: admin.twoFactorTempSecret,
      twoFactorVerifiedAt: now,
      twoFactorLastStep: step,
      twoFactorRecoveryCodes: hashedCodes,
    },
    $unset: { twoFactorTempSecret: 1 },
  });

  return {
    twoFactorEnabled: true,
    twoFactorVerifiedAt: now.toISOString(),
    recoveryCodes,
  };
}

async function verifyAdminLoginOtp(adminId, rawCode) {
  const admin = await User.findOne({ _id: adminId, role: 'admin' }).select(
    '+twoFactorSecret +twoFactorLastStep +twoFactorRecoveryCodes',
  );
  if (!admin || !admin.twoFactorEnabled || !admin.twoFactorSecret) {
    throw new ApiError(400, 'TWO_FA_NOT_ENABLED', 'Two-factor authentication is not enabled for this admin.');
  }

  const clean = String(rawCode || '').trim();
  if (!clean) {
    throw new ApiError(400, 'OTP_REQUIRED', 'Please enter your 6-digit authenticator code or a recovery code.');
  }

  // 1. Try 6-digit TOTP first
  if (/^\d{6}$/.test(clean.replace(/\s+/g, ''))) {
    const delta = verifyTotpDelta(admin.twoFactorSecret, clean);
    if (!delta) {
      throw new ApiError(401, 'INVALID_OTP', 'Invalid or expired 6-digit authenticator code.');
    }
    const step = Math.floor(Date.now() / 30000) + Number(delta.delta || 0);
    if (typeof admin.twoFactorLastStep === 'number' && step <= admin.twoFactorLastStep) {
      throw new ApiError(401, 'OTP_REPLAYED', 'This OTP code has already been used. Wait for the next code.');
    }

    await User.findByIdAndUpdate(admin._id, { $set: { twoFactorLastStep: step } });
    return { verified: true, usedRecoveryCode: false, admin };
  }

  // 2. Try one-time recovery code
  const hashed = hashRecoveryCode(clean);
  const updated = await User.findOneAndUpdate(
    { _id: admin._id, twoFactorRecoveryCodes: hashed },
    { $pull: { twoFactorRecoveryCodes: hashed } },
    { new: true },
  );

  if (!updated) {
    throw new ApiError(401, 'INVALID_RECOVERY_CODE', 'Invalid authenticator or recovery code.');
  }

  return { verified: true, usedRecoveryCode: true, admin: updated };
}

async function disableAdmin2FA(adminId, rawCode) {
  const admin = await User.findOne({ _id: adminId, role: 'admin' }).select(
    '+twoFactorSecret +twoFactorLastStep +twoFactorRecoveryCodes',
  );
  if (!admin || !admin.twoFactorEnabled || !admin.twoFactorSecret) {
    throw new ApiError(400, 'TWO_FA_NOT_ENABLED', 'Two-factor authentication is not currently enabled.');
  }

  // Verify TOTP or recovery code before disabling
  await verifyAdminLoginOtp(adminId, rawCode);

  await User.findByIdAndUpdate(admin._id, {
    $set: { twoFactorEnabled: false },
    $unset: {
      twoFactorSecret: 1,
      twoFactorTempSecret: 1,
      twoFactorVerifiedAt: 1,
      twoFactorLastStep: 1,
      twoFactorRecoveryCodes: 1,
    },
  });

  return { twoFactorEnabled: false };
}

module.exports = {
  encryptSecret,
  decryptSecret,
  setupAdmin2FA,
  verifyAndEnableAdmin2FA,
  verifyAdminLoginOtp,
  disableAdmin2FA,
};
