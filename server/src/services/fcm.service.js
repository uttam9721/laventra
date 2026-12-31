const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const { env } = require('../config/env');
const { logger } = require('../config/logger');
const User = require('../models/User.model');

let initAttempted = false;
let firebaseApp = null;

const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/mismatched-credential',
]);

function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;
  if (Array.isArray(admin.apps) && admin.apps.length > 0) {
    firebaseApp = admin.app();
    return firebaseApp;
  }
  if (initAttempted) return null;
  initAttempted = true;

  try {
    if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const resolved = path.isAbsolute(env.FIREBASE_SERVICE_ACCOUNT_PATH)
        ? env.FIREBASE_SERVICE_ACCOUNT_PATH
        : path.resolve(process.cwd(), env.FIREBASE_SERVICE_ACCOUNT_PATH);
      if (!fs.existsSync(resolved)) {
        logger.warn('Firebase service account file not found', { path: resolved });
        return null;
      }
      const serviceAccount = JSON.parse(fs.readFileSync(resolved, 'utf8'));
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      logger.info('Firebase Admin initialized from service account file');
      return firebaseApp;
    }

    if (env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
      logger.info('Firebase Admin initialized from environment credentials');
      return firebaseApp;
    }

    logger.warn('Firebase Admin credentials not configured; push notifications are disabled');
    return null;
  } catch (err) {
    logger.error('Failed to initialize Firebase Admin', { message: err.message });
    return null;
  }
}

function stringifyData(data = {}) {
  const result = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v !== undefined && v !== null) {
      result[String(k)] = typeof v === 'string' ? v : JSON.stringify(v);
    }
  }
  return result;
}

async function removeInvalidTokens(userId, invalidTokens = []) {
  if (!userId || !Array.isArray(invalidTokens) || invalidTokens.length === 0) return 0;
  try {
    const res = await User.updateOne(
      { _id: userId },
      { $pull: { fcmTokens: { token: { $in: invalidTokens } } } },
    );
    return res.modifiedCount || 0;
  } catch (err) {
    logger.warn('Failed to remove invalid FCM tokens', { userId: String(userId), message: err.message });
    return 0;
  }
}

async function sendPushNotification({ token, title, body, data = {}, channelId = 'laventra_default' }) {
  const app = getFirebaseApp();
  if (!app) {
    return { success: false, skipped: true, reason: 'FIREBASE_NOT_CONFIGURED' };
  }
  if (!token) {
    return { success: false, skipped: true, reason: 'NO_TOKEN' };
  }

  try {
    const messageId = await admin.messaging(app).send({
      token,
      notification: { title, body },
      data: stringifyData(data),
      android: {
        priority: 'high',
        notification: {
          channelId,
          sound: 'default',
        },
      },
      webpush: {
        headers: { Urgency: 'high' },
        notification: {
          title,
          body,
          icon: '/favicon.ico',
        },
      },
    });
    return { success: true, messageId };
  } catch (err) {
    return {
      success: false,
      errorCode: err.code || 'FCM_SEND_FAILED',
      errorMessage: err.message,
      isInvalidToken: INVALID_TOKEN_CODES.has(err.code),
    };
  }
}

async function sendNotificationToMultipleDevices({
  userId,
  tokens = [],
  title,
  body,
  data = {},
  channelId = 'laventra_default',
}) {
  const uniqueTokens = Array.from(new Set((tokens || []).map((t) => String(t || '').trim()).filter(Boolean)));
  if (uniqueTokens.length === 0) {
    return { successCount: 0, failureCount: 0, invalidTokens: [], skipped: true, reason: 'NO_TOKENS' };
  }

  const app = getFirebaseApp();
  if (!app) {
    return {
      successCount: 0,
      failureCount: 0,
      invalidTokens: [],
      skipped: true,
      reason: 'FIREBASE_NOT_CONFIGURED',
    };
  }

  try {
    const response = await admin.messaging(app).sendEachForMulticast({
      tokens: uniqueTokens,
      notification: { title, body },
      data: stringifyData(data),
      android: {
        priority: 'high',
        notification: {
          channelId,
          sound: 'default',
        },
      },
      webpush: {
        headers: { Urgency: 'high' },
        notification: {
          title,
          body,
          icon: '/favicon.ico',
        },
      },
    });

    const invalidTokens = [];
    const errors = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success && resp.error) {
        errors.push({ tokenIndex: idx, code: resp.error.code, message: resp.error.message });
        if (INVALID_TOKEN_CODES.has(resp.error.code)) {
          invalidTokens.push(uniqueTokens[idx]);
        }
      }
    });

    if (invalidTokens.length > 0 && userId) {
      await removeInvalidTokens(userId, invalidTokens);
    }

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      invalidTokens,
      errors,
      skipped: false,
    };
  } catch (err) {
    logger.error('FCM multicast send failed', { userId: String(userId || ''), message: err.message });
    return {
      successCount: 0,
      failureCount: uniqueTokens.length,
      invalidTokens: [],
      errors: [{ code: err.code || 'FCM_MULTICAST_ERROR', message: err.message }],
      skipped: false,
    };
  }
}

const PREF_CATEGORY_MAP = {
  SUPER_LIKE: 'superLikes',
  SEND_INTEREST: 'newInterests',
  NEW_MESSAGE: 'messages',
  SUBSCRIPTION_EXPIRY_REMINDER: 'subscriptionExpiry',
};

async function sendNotificationToUser({
  userId,
  category,
  title,
  body,
  data = {},
  channelId = 'laventra_default',
}) {
  if (!userId) return { successCount: 0, failureCount: 0, skipped: true, reason: 'NO_USER' };

  try {
    const user = await User.findById(userId).select('notificationPrefs fcmTokens isSuspended');
    if (!user || user.isSuspended) {
      return { successCount: 0, failureCount: 0, skipped: true, reason: 'USER_UNAVAILABLE' };
    }

    const prefs = user.notificationPrefs || {};
    if (prefs.pushEnabled === false) {
      return { successCount: 0, failureCount: 0, skipped: true, reason: 'PUSH_DISABLED' };
    }
    const prefField = PREF_CATEGORY_MAP[category];
    if (prefField && prefs[prefField] === false) {
      return { successCount: 0, failureCount: 0, skipped: true, reason: 'CATEGORY_DISABLED' };
    }

    const tokens = (user.fcmTokens || []).map((entry) => entry.token).filter(Boolean);
    return await sendNotificationToMultipleDevices({
      userId: user._id,
      tokens,
      title,
      body,
      data: { ...data, type: category || data.type || 'GENERAL' },
      channelId,
    });
  } catch (err) {
    logger.error('sendNotificationToUser error', { userId: String(userId), message: err.message });
    return { successCount: 0, failureCount: 0, skipped: false, errors: [{ message: err.message }] };
  }
}

module.exports = {
  getFirebaseApp,
  sendPushNotification,
  sendNotificationToUser,
  sendNotificationToMultipleDevices,
  removeInvalidTokens,
};
