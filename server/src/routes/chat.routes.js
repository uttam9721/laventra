const express = require('express');
const chatController = require('../controllers/chat.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { chatMessageLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { sendMessageSchema } = require('../validators/interaction.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', chatController.listThreads);
router.patch('/:profileId/read', chatController.markThreadRead);
router.post('/:profileId/messages', chatMessageLimiter, validate(sendMessageSchema), chatController.sendMessage);

module.exports = router;
