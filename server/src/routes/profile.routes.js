const express = require('express');
const profileController = require('../controllers/profile.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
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
router.put('/me', validate(updateProfileSchema), profileController.upsertMyProfile);
router.post('/me/photos', uploadPhotoMiddleware.single('photo'), profileController.uploadPhoto);
router.post('/me/verify', profileController.requestVerification);
router.patch('/me/settings', validate(updateSettingsSchema), profileController.updateSettings);
router.get('/me/views', profileController.getProfileViews);
router.post('/:id/view', profileController.recordProfileView);
router.delete('/me', profileController.deleteMyAccount);

module.exports = router;
