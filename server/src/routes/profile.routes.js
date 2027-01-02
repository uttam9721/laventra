import express from 'express';
import * as profileController from '../controllers/profile.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireTier } from '../services/subscription.service.js';
import { uploadLimiter, writeActionLimiter } from '../middlewares/rateLimit.middleware.js';
import { uploadPhotoMiddleware } from '../middlewares/upload.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  updateProfileSchema,
  updateSettingsSchema,
} from '../validators/profile.validator.js';

const router = express.Router();

router.get('/registration-steps', profileController.getRegistrationSteps);

router.use(requireAuth);

router.get('/me', profileController.getMyProfile);
router.put('/me', writeActionLimiter, validate(updateProfileSchema), profileController.upsertMyProfile);
router.post('/me/photos', uploadLimiter, uploadPhotoMiddleware.single('photo'), profileController.uploadPhoto);
router.post('/me/verify', writeActionLimiter, profileController.requestVerification);
router.patch('/me/settings', writeActionLimiter, validate(updateSettingsSchema), profileController.updateSettings);
router.post('/me/location', writeActionLimiter, profileController.updateMyLocation);
router.get('/me/views', requireTier('basic', 'See Profile Visitors'), profileController.getProfileViews);
router.post('/:id/view', profileController.recordProfileView);
router.delete('/me', profileController.deleteMyAccount);

export default router;