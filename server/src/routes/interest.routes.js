const express = require('express');
const interestController = require('../controllers/interest.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { writeActionLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  respondInterestSchema,
  sendInterestSchema,
} = require('../validators/interaction.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', interestController.listInterests);
router.post('/', writeActionLimiter, validate(sendInterestSchema), interestController.sendInterest);
router.post('/super-like', writeActionLimiter, validate(sendInterestSchema), interestController.sendSuperLike);
router.patch('/:id', writeActionLimiter, validate(respondInterestSchema), interestController.respondInterest);

module.exports = router;
