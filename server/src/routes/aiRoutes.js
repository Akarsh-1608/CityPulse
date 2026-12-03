import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  getAiStatus,
  listConversations,
  getConversation,
  deleteConversation,
  chat,
} from '../controllers/aiController.js';

const router = Router();

router.get('/status', getAiStatus);

router.post(
  '/chat',
  optionalAuth,
  [
    body('message').trim().isLength({ min: 1, max: 2000 }).withMessage('Message is required'),
    validate,
  ],
  chat
);

router.get('/conversations', requireAuth, listConversations);
router.get('/conversations/:id', requireAuth, getConversation);
router.delete('/conversations/:id', requireAuth, deleteConversation);

export default router;
