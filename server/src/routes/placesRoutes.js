import { Router } from 'express';
import { query } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { placesLimiter } from '../middleware/rateLimiter.js';
import { geocodeLocation, reverseGeocode, getNearbyPlaces } from '../controllers/placesController.js';

const router = Router();

router.use(placesLimiter);

router.get(
  '/geocode',
  [query('q').trim().isLength({ min: 2, max: 150 }).withMessage('Location query is required'), validate],
  geocodeLocation
);

router.get(
  '/reverse',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    query('lon').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    validate,
  ],
  reverseGeocode
);

router.get(
  '/nearby',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
    query('lon').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required'),
    query('category').optional().isString(),
    query('radius').optional().isInt({ min: 200, max: 10000 }),
    validate,
  ],
  getNearbyPlaces
);

export default router;
