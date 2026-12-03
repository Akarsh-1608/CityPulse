import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import {
  listAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
  evaluateMyAlerts,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/alertController.js';

const router = Router();
router.use(requireAuth);

router.get('/', listAlerts);
router.post(
  '/',
  [
    body('city.name').trim().notEmpty().withMessage('City name is required'),
    body('city.latitude').isFloat({ min: -90, max: 90 }),
    body('city.longitude').isFloat({ min: -180, max: 180 }),
    body('ruleType').isIn([
      'temp_above',
      'rain_prob_above',
      'aqi_above',
      'heavy_rainfall',
      'severe_weather',
    ]),
    validate,
  ],
  createAlert
);
router.put('/:id', updateAlert);
router.delete('/:id', deleteAlert);
router.post('/evaluate', evaluateMyAlerts);

router.get('/notifications', listNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;
