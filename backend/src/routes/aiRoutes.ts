import express from 'express';
import { generateScribeSummary, checkInteractions } from '../controllers/aiController';
import { protect, doctor } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/scribe', protect, doctor, generateScribeSummary);
router.post('/check-interactions', protect, doctor, checkInteractions);

export default router;
