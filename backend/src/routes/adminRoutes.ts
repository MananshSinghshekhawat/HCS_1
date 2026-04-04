import express from 'express';
import { protect, admin } from '../middlewares/authMiddleware';
import { getSymptomHeatmap } from '../controllers/adminController';

const router = express.Router();

// Public Health Heatmap
router.get('/health-heatmap', protect, admin, getSymptomHeatmap);

export default router;
