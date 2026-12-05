const express = require('express');
const subNotifController = require('../controllers/subscriptionNotification.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { selectPlanSchema } = require('../validators/interaction.validator');

const router = express.Router();

router.get('/subscriptions/plans', subNotifController.getPlans);
router.post(
  '/subscriptions/select',
  requireAuth,
  validate(selectPlanSchema),
  subNotifController.selectPlan,
);

router.get('/notifications', requireAuth, subNotifController.listNotifications);
router.patch('/notifications/read-all', requireAuth, subNotifController.markAllRead);
router.patch('/notifications/:id/read', requireAuth, subNotifController.markNotificationRead);
router.delete('/notifications', requireAuth, subNotifController.clearNotifications);

module.exports = router;
