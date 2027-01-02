import express from 'express';
import * as boostController from '../controllers/boost.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { writeActionLimiter } from '../middlewares/rateLimit.middleware.js';

const router = express.Router();

router.use(requireAuth);

router.post('/activate', writeActionLimiter, boostController.activateBoost);
router.get('/status', boostController.getBoostStatus);
router.get('/usage', boostController.getBoostUsage);
router.get('/history', boostController.getBoostHistory);

export default router;