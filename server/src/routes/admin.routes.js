import express from 'express';
// Rate limiting temporarily commented out per user request
// import rateLimit from 'express-rate-limit';
import * as adminController from '../controllers/admin.controller.js';
import * as locationController from '../controllers/location.controller.js';
import * as testimonialController from '../controllers/testimonial.controller.js';
import { requireAdmin } from '../middlewares/adminAuth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { adminUpdateTestimonialSchema } from '../validators/testimonial.validator.js';

const router = express.Router();

const admin2faLimiter = (_req, _res, next) => next();
// const admin2faLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: 10,
//   standardHeaders: true,
//   legacyHeaders: false,
//   message: {
//     success: false,
//     error: {
//       code: 'RATE_LIMITED',
//       message: 'Too many authentication attempts. Please try again in 15 minutes.',
//     },
//   },
// });

router.post('/login', admin2faLimiter, adminController.adminLogin);
router.post('/login/verify-2fa', admin2faLimiter, adminController.adminVerify2FA);

router.use(requireAdmin);

router.get('/2fa/status', adminController.getAdmin2FAStatus);
router.post('/2fa/setup', adminController.setupAdmin2FAHandler);
router.post('/2fa/verify-setup', admin2faLimiter, adminController.verifyAdmin2FASetupHandler);
router.post('/2fa/disable', admin2faLimiter, adminController.disableAdmin2FAHandler);

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.get('/deleted-users', adminController.listDeletedUsers);
router.get('/deleted-users/:id', adminController.getDeletedUserById);
router.post('/users', adminController.createUser);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id', adminController.updateUserById);

router.get('/verifications', adminController.getVerifications);
router.post('/verifications/:id/decision', adminController.decideVerification);

router.get('/reports', adminController.getReports);
router.patch('/reports/:id', adminController.updateReport);

router.get('/matches', adminController.getMatches);
router.get('/payments', adminController.getPayments);

router.get('/config', adminController.getConfig);
router.post('/plans', adminController.savePlanConfig);
router.delete('/plans/:id', adminController.deletePlanConfig);
router.post('/coupons', adminController.saveCouponConfig);
router.delete('/coupons/:code', adminController.deleteCouponConfig);
router.post('/content', adminController.saveContentConfig);
router.post('/roles', adminController.inviteAdminRole);
router.patch('/settings', adminController.updateSettingsConfig);

router.get('/locations', locationController.adminListLocations);
router.post('/locations', locationController.adminCreateLocation);
router.patch('/locations/state/:stateCode', locationController.adminToggleState);
router.patch('/locations/:id', locationController.adminUpdateLocation);
router.delete('/locations/:id', locationController.adminDeleteLocation);
router.get('/waitlist', locationController.adminListWaitlist);

router.get('/testimonials', testimonialController.adminListTestimonials);
router.patch(
  '/testimonials/:id',
  validate(adminUpdateTestimonialSchema),
  testimonialController.adminUpdateTestimonialStatus,
);
router.delete('/testimonials/:id', testimonialController.adminDeleteTestimonial);

export default router;