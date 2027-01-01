const { Resend } = require('resend');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const { ApiError } = require('../middlewares/error.middleware');

let resendClient = null;

function getResendClient() {
  const apiKey = env.RESEND_API_KEY || process.env.RESEND_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

function getCompanyName() {
  return env.COMPANY_NAME || process.env.COMPANY_NAME || 'TheLaventra';
}

function getCompanyEmail() {
  return env.COMPANY_EMAIL || process.env.COMPANY_EMAIL || 'support@thelaventra.com';
}

function getFromAddress() {
  return env.EMAIL_FROM || process.env.EMAIL_FROM || '';
}

function otpTemplate(otp, purpose = 'verify') {
  const COMPANY_NAME = getCompanyName();
  const COMPANY_EMAIL = getCompanyEmail();
  const LOGO_URL = env.COMPANY_LOGO_URL || process.env.COMPANY_LOGO_URL || '';

  const logo = LOGO_URL
    ? `<img src="${LOGO_URL}" alt="${COMPANY_NAME}" width="140" style="display:block;margin:0 auto;border:0;max-width:140px;height:auto;">`
    : `<span style="font-family:Georgia,'Times New Roman',serif;font-size:30px;font-style:italic;font-weight:bold;color:#9d174d;"><span style="color:#9d174d;">&#9829;</span> ${COMPANY_NAME}</span>`;

  const heading =
    purpose === 'login'
      ? 'Sign in to your account'
      : purpose === 'reset'
        ? 'Reset your password'
        : 'One step closer to your match';

  const subtitle =
    purpose === 'login'
      ? `Use this one-time code to sign in securely to your ${COMPANY_NAME} account.`
      : purpose === 'reset'
        ? `Enter this verification code to reset your ${COMPANY_NAME} password.`
        : `Welcome to ${COMPANY_NAME}! Enter this code to verify your email and start building your profile.`;

  const ttlMinutes = Math.max(1, Math.round((env.OTP_TTL_SECONDS || 300) / 60));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verification</title>
</head>
<body style="margin:0;padding:0;background-color:#fff1f5;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">Your verification code is valid for ${ttlMinutes} minutes.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff1f5;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;border-top:5px solid #9d174d;">
          <tr>
            <td align="center" style="padding:28px 32px 20px;border-bottom:1px solid #e5e7eb;">${logo}</td>
          </tr>
          <tr>
            <td align="center" style="padding:32px 32px 8px;">
              <h1 style="margin:0 0 12px;font-size:24px;color:#111827;">${heading}</h1>
              <p style="margin:0;font-size:15px;line-height:24px;color:#4b5563;">${subtitle}</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 32px;">
              <div style="display:inline-block;background-color:#fdf2f8;border:1px dashed #9d174d;border-radius:10px;padding:16px 24px 16px 32px;font-family:'Courier New',monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:#831843;">${otp}</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:0 32px 32px;">
              <p style="margin:0 0 16px;font-size:14px;color:#4b5563;">This OTP is valid for <strong>${ttlMinutes} minutes</strong>.</p>
              <p style="margin:0;font-size:13px;line-height:20px;color:#6b7280;">Never share this code with anyone. Our team will never ask you for it, not even a match or someone claiming to be support. If you didn't request it, you can safely ignore this email.</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:20px 32px;background-color:#f9fafb;border-top:1px solid #e5e7eb;border-radius:0 0 12px 12px;font-size:12px;line-height:20px;color:#6b7280;">
              Need help? <a href="mailto:${COMPANY_EMAIL}" style="color:#9d174d;text-decoration:none;">${COMPANY_EMAIL}</a><br>
              <a href="https://www.thelaventra.com" style="color:#9d174d;text-decoration:none;">www.thelaventra.com</a><br>
              &copy; ${new Date().getFullYear()} ${COMPANY_NAME}. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendOtpEmail(email, otp, purpose = 'verify') {
  const client = getResendClient();
  if (!client) {
    logger.error('[email.service] Missing RESEND_API_KEY environment variable');
    throw new ApiError(
      503,
      'EMAIL_SERVICE_UNCONFIGURED',
      'Email OTP service is not configured. Please set RESEND_API_KEY.',
    );
  }

  const fromAddress = getFromAddress();
  if (!fromAddress) {
    logger.error('[email.service] Missing EMAIL_FROM environment variable');
    throw new ApiError(
      503,
      'EMAIL_FROM_UNCONFIGURED',
      'Email sender address (EMAIL_FROM) is not configured.',
    );
  }

  const COMPANY_NAME = getCompanyName();
  const COMPANY_EMAIL = getCompanyEmail();
  const subject =
    purpose === 'login'
      ? `Your ${COMPANY_NAME} login OTP`
      : purpose === 'reset'
        ? `Reset your ${COMPANY_NAME} password`
        : `Verify your email for ${COMPANY_NAME}`;

  const ttlMinutes = Math.max(1, Math.round((env.OTP_TTL_SECONDS || 300) / 60));

  try {
    const response = await client.emails.send({
      from: fromAddress,
      to: email,
      replyTo: COMPANY_EMAIL,
      subject,
      html: otpTemplate(otp, purpose),
      text: `Your ${COMPANY_NAME} OTP is ${otp}. It is valid for ${ttlMinutes} minutes. Need help? ${COMPANY_EMAIL}`,
    });

    if (response?.error) {
      logger.error('[email.service] Resend API rejected email delivery', {
        purpose,
        name: response.error.name,
        statusCode: response.error.statusCode,
        message: response.error.message,
      });
      throw new ApiError(
        502,
        'EMAIL_SEND_FAILED',
        response.error.message || 'Failed to send verification email via Resend.',
      );
    }

    return response?.data || { sent: true };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error('[email.service] Resend transport error', {
      purpose,
      message: error?.message || String(error),
    });
    throw new ApiError(
      502,
      'EMAIL_SEND_FAILED',
      error?.message || 'Unable to send email OTP right now.',
    );
  }
}

module.exports = {
  otpTemplate,
  sendEmail: sendOtpEmail,
  sendOtpEmail,
};
