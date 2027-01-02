import express from 'express';
import * as interestController from '../controllers/interest.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { writeActionLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  respondInterestSchema,
  sendInterestSchema,
} from '../validators/interaction.validator.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', interestController.listInterests);
router.post('/', writeActionLimiter, validate(sendInterestSchema), interestController.sendInterest);
router.post('/super-like', writeActionLimiter, validate(sendInterestSchema), interestController.sendSuperLike);
router.patch('/:id', writeActionLimiter, validate(respondInterestSchema), interestController.respondInterest);

export default router;