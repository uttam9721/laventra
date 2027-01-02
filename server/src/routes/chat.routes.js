import express from 'express';
import * as chatController from '../controllers/chat.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { sendMessageSchema } from '../validators/interaction.validator.js';

const router = express.Router();

router.use(requireAuth);

router.get('/', chatController.listThreads);
router.patch('/:profileId/read', chatController.markThreadRead);
router.post('/:profileId/messages', validate(sendMessageSchema), chatController.sendMessage);
router.patch('/:profileId/messages/:messageId', validate(sendMessageSchema), chatController.editMessage);
router.delete('/:profileId', chatController.clearThread);
router.delete('/:profileId/messages/:messageId', chatController.deleteMessage);

export default router;