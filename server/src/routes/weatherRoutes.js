import { Router } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { searchCities, getForecast } from '../controllers/weatherController.js';

const router = Router();

router.get(
  '/search',
  [
    query('q').trim().isLength({ min: 2, max: 100 }).withMessage('Search query must be 2-100 characters'),
    query('count').optional().isInt({ min: 1, max: 20 }),
    validate,
  ],
  searchCities
);

router.get(
  '/forecast',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude (-90 to 90) is required'),
    query('lon').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude (-180 to 180) is required'),
    query('days').optional().isInt({ min: 1, max: 16 }),
    query('pastDays').optional().isInt({ min: 0, max: 10 }),
    validate,
  ],
  getForecast
);

export default router;
