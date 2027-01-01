const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const chatRoutes = require('./chat.routes');
const interestRoutes = require('./interest.routes');
const matchRoutes = require('./match.routes');
const profileRoutes = require('./profile.routes');
const subscriptionNotificationRoutes = require('./subscriptionNotification.routes');
const adminRoutes = require('./admin.routes');
const boostRoutes = require('./boost.routes');
const locationRoutes = require('./location.routes');
const testimonialRoutes = require('./testimonial.routes');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'laventra-api',
      dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
    },
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/matches', matchRoutes);
router.use('/interests', interestRoutes);
router.use('/chats', chatRoutes);
router.get('/content/public', adminController.getPublicContent);
router.use('/admin', adminRoutes);
router.use('/boost', boostRoutes);
router.use('/', locationRoutes);
router.use('/', testimonialRoutes);
router.use('/', subscriptionNotificationRoutes);

module.exports = router;
