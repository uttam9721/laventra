const express = require('express');
const interestController = require('../controllers/interest.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  respondInterestSchema,
  sendInterestSchema,
} = require('../validators/interaction.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', interestController.listInterests);
router.post('/', validate(sendInterestSchema), interestController.sendInterest);
router.patch('/:id', validate(respondInterestSchema), interestController.respondInterest);

module.exports = router;
