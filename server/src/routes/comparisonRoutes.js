import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import {
  listComparisons,
  saveComparison,
  deleteComparison,
} from '../controllers/comparisonController.js';

const router = Router();
router.use(requireAuth);

router.get('/', listComparisons);
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 1, max: 120 }).withMessage('Comparison name is required'),
    body('cities').isArray({ min: 2, max: 5 }).withMessage('Select 2 to 5 cities'),
    validate,
  ],
  saveComparison
);
router.delete('/:id', deleteComparison);

export default router;
