const express = require('express');
const profileController = require('../controllers/profile.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { requireTier } = require('../services/subscription.service');
const { uploadLimiter, writeActionLimiter } = require('../middlewares/rateLimit.middleware');
const { uploadPhotoMiddleware } = require('../middlewares/upload.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  updateProfileSchema,
  updateSettingsSchema,
} = require('../validators/profile.validator');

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

module.exports = router;
