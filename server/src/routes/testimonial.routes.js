import express from 'express';
// import rateLimit from 'express-rate-limit';
import * as testimonialController from '../controllers/testimonial.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createTestimonialSchema } from '../validators/testimonial.validator.js';
import { verifyAccessToken } from '../services/token.service.js';
import User from '../models/User.model.js';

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

export default router;