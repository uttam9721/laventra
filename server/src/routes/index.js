import express from 'express';
import mongoose from 'mongoose';
import authRoutes from './auth.routes.js';
import chatRoutes from './chat.routes.js';
import interestRoutes from './interest.routes.js';
import matchRoutes from './match.routes.js';
import profileRoutes from './profile.routes.js';
import subscriptionNotificationRoutes from './subscriptionNotification.routes.js';
import adminRoutes from './admin.routes.js';
import boostRoutes from './boost.routes.js';
import locationRoutes from './location.routes.js';
import testimonialRoutes from './testimonial.routes.js';
import * as adminController from '../controllers/admin.controller.js';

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

export default router;