const express = require('express');
const subNotifController = require('../controllers/subscriptionNotification.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { paymentLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  confirmPaymentSchema,
  createPaymentIntentSchema,
  selectPlanSchema,
  validateCouponSchema,
} = require('../validators/interaction.validator');

const router = express.Router();

router.get('/subscriptions/plans', subNotifController.getPlans);
router.get('/subscriptions/me', requireAuth, subNotifController.getMySubscription);
router.post('/subscriptions/boost', requireAuth, paymentLimiter, subNotifController.activateBoost);
router.post(
  '/subscriptions/validate-coupon',
  requireAuth,
  paymentLimiter,
  validate(validateCouponSchema),
  subNotifController.validateCoupon,
);
router.post(
  '/subscriptions/create-payment-intent',
  requireAuth,
  paymentLimiter,
  validate(createPaymentIntentSchema),
  subNotifController.createCashfreeOrder,
);
router.post(
  '/subscriptions/confirm-payment',
  requireAuth,
  paymentLimiter,
  validate(confirmPaymentSchema),
  subNotifController.confirmCashfreePayment,
);
router.get('/subscriptions/history', requireAuth, subNotifController.getPaymentHistory);
router.post('/subscriptions/cancel', requireAuth, paymentLimiter, subNotifController.cancelSubscription);
router.post(
  '/subscriptions/select',
  requireAuth,
  paymentLimiter,
  validate(selectPlanSchema),
  subNotifController.selectPlan,
);

router.get('/notifications', requireAuth, subNotifController.listNotifications);
router.patch('/notifications/read-all', requireAuth, subNotifController.markAllRead);
router.patch('/notifications/:id/read', requireAuth, subNotifController.markNotificationRead);
router.delete('/notifications', requireAuth, subNotifController.clearNotifications);
router.post('/notifications/fcm-token', requireAuth, subNotifController.registerFcmToken);
router.delete('/notifications/fcm-token', requireAuth, subNotifController.removeFcmToken);
router.get('/notifications/preferences', requireAuth, subNotifController.getNotificationPreferences);
router.patch('/notifications/preferences', requireAuth, subNotifController.updateNotificationPreferences);

module.exports = router;
