import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { listTrips, createTrip, updateTrip, deleteTrip } from '../controllers/tripController.js';

const router = Router();
router.use(requireAuth);

router.get('/', listTrips);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 1, max: 120 }).withMessage('Trip title is required'),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    body('destinations').isArray({ min: 1 }).withMessage('At least one destination is required'),
    validate,
  ],
  createTrip
);

router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 1, max: 120 }),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('destinations').optional().isArray({ min: 1 }),
    validate,
  ],
  updateTrip
);

router.delete('/:id', deleteTrip);

export default router;
