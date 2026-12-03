import { Router } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { getAirQuality } from '../controllers/airQualityController.js';

const router = Router();

router.get(
  '/',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    query('lon').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    query('days').optional().isInt({ min: 1, max: 7 }),
    validate,
  ],
  getAirQuality
);

export default router;
