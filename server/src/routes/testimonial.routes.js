const express = require('express');
// const rateLimit = require('express-rate-limit');
const testimonialController = require('../controllers/testimonial.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { createTestimonialSchema } = require('../validators/testimonial.validator');
const { verifyAccessToken } = require('../services/token.service');
const User = require('../models/User.model');

const router = express.Router();

const testimonialSubmitLimiter = (_req, _res, next) => next();
// const testimonialSubmitLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: 10,
//   standardHeaders: true,
//   legacyHeaders: false,
//   message: {
//     success: false,
//     error: {
//       code: 'RATE_LIMITED',
//       message: 'Too many review submissions. Please try again later.',
//     },
//   },
// });

async function attachOptionalUser(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const payload = verifyAccessToken(token);
      if (payload?.sub) {
        const user = await User.findById(payload.sub).select('_id isSuspended');
        if (user && !user.isSuspended) {
          req.user = user;
        }
      }
    }
  } catch {
    // Allow unauthenticated public submissions without failing on invalid/expired optional token
  }
  next();
}

router.get('/testimonials/public', testimonialController.getPublicTestimonials);
router.get('/testimonials/mine', requireAuth, testimonialController.getMyTestimonial);
router.post(
  '/testimonials',
  testimonialSubmitLimiter,
  attachOptionalUser,
  validate(createTestimonialSchema),
  testimonialController.submitTestimonial,
);
router.patch(
  '/testimonials/mine',
  requireAuth,
  validate(createTestimonialSchema),
  testimonialController.updateMyTestimonial,
);
router.delete(
  '/testimonials/mine',
  requireAuth,
  testimonialController.deleteMyTestimonial,
);

module.exports = router;
