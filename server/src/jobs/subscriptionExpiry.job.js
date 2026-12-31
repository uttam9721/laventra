const cron = require('node-cron');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const { sendNotificationToMultipleDevices } = require('../services/fcm.service');
const { logger } = require('../config/logger');
const { env } = require('../config/env');

const TITLE = 'Your Subscription Is Expiring Soon! ⏰';
const BODY =
  'Your subscription will expire in 3 days. Renew now to continue enjoying all premium features.';

function getDateKeyInTimezone(date = new Date(), timeZone = env.APP_TIMEZONE || 'Asia/Kolkata') {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getTargetExpiryDayRange(daysAhead = 3, baseDate = new Date()) {
  // Compute today's YYYY-MM-DD in Asia/Kolkata, then add daysAhead calendar days
  const todayKey = getDateKeyInTimezone(baseDate, env.APP_TIMEZONE || 'Asia/Kolkata');
  const [y, m, d] = todayKey.split('-').map(Number);
  const utcBase = new Date(Date.UTC(y, m - 1, d + daysAhead));
  const targetKey = utcBase.toISOString().slice(0, 10);

  // Convert Asia/Kolkata midnight bounds (+05:30) to UTC Date objects
  const start = new Date(`${targetKey}T00:00:00.000+05:30`);
  const end = new Date(`${targetKey}T23:59:59.999+05:30`);
  return { targetKey, start, end };
}

async function supersedeOldExpiryReminders(userId, newExpiresAt) {
  if (!userId) return 0;
  const newKey = newExpiresAt ? getDateKeyInTimezone(new Date(newExpiresAt)) : '';
  const filter = {
    userId,
    type: 'subscription_expiry',
    deliveryStatus: { $in: ['pending', 'skipped'] },
  };
  if (newKey) {
    filter.expiryPeriodKey = { $ne: newKey };
  }
  const res = await Notification.updateMany(filter, {
    $set: { deliveryStatus: 'superseded' },
  });
  return res.modifiedCount || 0;
}

async function runSubscriptionExpiryReminderCheck(now = new Date()) {
  const { targetKey, start, end } = getTargetExpiryDayRange(3, now);
  const summary = {
    targetDateKey: targetKey,
    eligibleUsers: 0,
    sent: 0,
    skipped: 0,
    alreadyProcessed: 0,
    failed: 0,
  };

  const candidates = await User.find({
    subscriptionTier: { $nin: ['free', '', null] },
    subscriptionStatus: 'active',
    isSuspended: { $ne: true },
    subscriptionExpiresAt: { $gte: start, $lte: end },
  }).select('_id name subscriptionTier subscriptionExpiresAt notificationPrefs fcmTokens');

  summary.eligibleUsers = candidates.length;

  for (const user of candidates) {
    try {
      // Atomic duplicate-prevention claim via unique partial index (userId + type + expiryPeriodKey)
      let notifDoc;
      try {
        notifDoc = await Notification.create({
          userId: user._id,
          type: 'subscription_expiry',
          title: TITLE,
          body: BODY,
          expiryPeriodKey: targetKey,
          deliveryStatus: 'pending',
          meta: {
            tier: user.subscriptionTier,
            expiresAt: user.subscriptionExpiresAt,
            scheduledForDateKey: targetKey,
          },
        });
      } catch (dupErr) {
        if (dupErr && dupErr.code === 11000) {
          summary.alreadyProcessed += 1;
          continue;
        }
        throw dupErr;
      }

      const prefs = user.notificationPrefs || {};
      if (prefs.pushEnabled === false || prefs.subscriptionExpiry === false) {
        notifDoc.deliveryStatus = 'skipped';
        notifDoc.pushError = 'USER_OPTED_OUT';
        await notifDoc.save();
        summary.skipped += 1;
        continue;
      }

      const tokens = (user.fcmTokens || []).map((t) => t.token).filter(Boolean);
      if (tokens.length === 0) {
        notifDoc.deliveryStatus = 'skipped';
        notifDoc.pushError = 'NO_FCM_TOKENS';
        await notifDoc.save();
        summary.skipped += 1;
        continue;
      }

      const pushResult = await sendNotificationToMultipleDevices({
        userId: user._id,
        tokens,
        title: TITLE,
        body: BODY,
        channelId: 'laventra_subscription',
        data: {
          type: 'SUBSCRIPTION_EXPIRY_REMINDER',
          tier: user.subscriptionTier,
          expiresAt: user.subscriptionExpiresAt ? user.subscriptionExpiresAt.toISOString() : '',
          route: '/app/plans',
        },
      });

      notifDoc.pushSentAt = new Date();
      notifDoc.pushSuccessCount = pushResult.successCount || 0;
      notifDoc.pushFailureCount = pushResult.failureCount || 0;

      if (pushResult.skipped) {
        notifDoc.deliveryStatus = 'skipped';
        notifDoc.pushError = pushResult.reason || 'PUSH_SKIPPED';
        summary.skipped += 1;
      } else if (pushResult.successCount > 0 && pushResult.failureCount === 0) {
        notifDoc.deliveryStatus = 'sent';
        summary.sent += 1;
      } else if (pushResult.successCount > 0) {
        notifDoc.deliveryStatus = 'partial';
        notifDoc.pushError = (pushResult.errors || []).map((e) => e.code || e.message).join('; ').slice(0, 300);
        summary.sent += 1;
      } else {
        notifDoc.deliveryStatus = 'failed';
        notifDoc.pushError = (pushResult.errors || []).map((e) => e.code || e.message).join('; ').slice(0, 300);
        summary.failed += 1;
      }

      await notifDoc.save();
    } catch (err) {
      summary.failed += 1;
      logger.error('Subscription expiry reminder failed for user', {
        userId: String(user._id),
        message: err.message,
      });
    }
  }

  logger.info('Subscription expiry reminder check completed', summary);
  return summary;
}

let scheduledTask = null;

function startSubscriptionExpiryScheduler() {
  if (scheduledTask) return scheduledTask;
  const tz = env.APP_TIMEZONE || 'Asia/Kolkata';

  // Run daily at 09:00 AM Asia/Kolkata
  scheduledTask = cron.schedule(
    '0 9 * * *',
    () => {
      runSubscriptionExpiryReminderCheck().catch((err) => {
        logger.error('Cron subscription expiry check error', { message: err.message });
      });
    },
    { timezone: tz },
  );

  // Also run a safe catch-up check 15s after server boot (idempotent via unique index)
  const bootTimer = setTimeout(() => {
    runSubscriptionExpiryReminderCheck().catch((err) => {
      logger.error('Boot subscription expiry check error', { message: err.message });
    });
  }, 15000);
  if (typeof bootTimer.unref === 'function') bootTimer.unref();

  logger.info('Subscription expiry reminder scheduler started', { timezone: tz, schedule: '0 9 * * *' });
  return scheduledTask;
}

module.exports = {
  getDateKeyInTimezone,
  getTargetExpiryDayRange,
  supersedeOldExpiryReminders,
  runSubscriptionExpiryReminderCheck,
  startSubscriptionExpiryScheduler,
};
