import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import {
  updateProfile,
  getSettings,
  updateSettings,
  getFavorites,
  addFavorite,
  removeFavorite,
  getSavedPlaces,
  addSavedPlace,
  removeSavedPlace,
  getSearchHistory,
  recordSearchHistory,
  deleteSearchHistoryItem,
  clearSearchHistory,
} from '../controllers/userController.js';

const router = Router();

router.use(requireAuth);

router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('bio').optional().trim().isLength({ max: 300 }),
    validate,
  ],
  updateProfile
);

router.get('/settings', getSettings);
router.put(
  '/settings',
  [
    body('tempUnit').optional().isIn(['C', 'F']),
    body('unitSystem').optional().isIn(['metric', 'imperial']),
    body('theme').optional().isIn(['light', 'dark']),
    validate,
  ],
  updateSettings
);

router.get('/favorites', getFavorites);
router.post(
  '/favorites',
  [
    body('name').trim().notEmpty().withMessage('City name is required'),
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
    validate,
  ],
  addFavorite
);
router.delete('/favorites/:id', removeFavorite);

router.get('/saved-places', getSavedPlaces);
router.post(
  '/saved-places',
  [
    body('name').trim().notEmpty().withMessage('Place name is required'),
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
    validate,
  ],
  addSavedPlace
);
router.delete('/saved-places/:id', removeSavedPlace);

router.get('/history', getSearchHistory);
router.post(
  '/history',
  [
    body('name').trim().notEmpty().withMessage('City name is required'),
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
    validate,
  ],
  recordSearchHistory
);
router.delete('/history', clearSearchHistory);
router.delete('/history/:id', deleteSearchHistoryItem);

export default router;
