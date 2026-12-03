import { Router } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { getHistoricalAnalytics } from '../controllers/analyticsController.js';

const router = Router();

router.get(
  '/history',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    query('lon').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    query('startDate').isISO8601().withMessage('Valid startDate (YYYY-MM-DD) is required'),
    query('endDate').isISO8601().withMessage('Valid endDate (YYYY-MM-DD) is required'),
    validate,
  ],
  getHistoricalAnalytics
);

export default router;
