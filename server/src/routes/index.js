import { Router } from 'express';
import weatherRoutes from './weatherRoutes.js';
import airQualityRoutes from './airQualityRoutes.js';
import placesRoutes from './placesRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import tripRoutes from './tripRoutes.js';
import comparisonRoutes from './comparisonRoutes.js';
import alertRoutes from './alertRoutes.js';
import aiRoutes from './aiRoutes.js';

const router = Router();

router.use('/weather', weatherRoutes);
router.use('/air-quality', airQualityRoutes);
router.use('/places', placesRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/auth', authRoutes);
router.use('/user', userRoutes);
router.use('/trips', tripRoutes);
router.use('/comparisons', comparisonRoutes);
router.use('/alerts', alertRoutes);
router.use('/ai', aiRoutes);

export default router;
