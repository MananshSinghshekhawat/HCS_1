import express from 'express';
import { generatePrescription } from '../controllers/prescriptionController';
import { protect, doctor } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/:id/generate', protect, doctor, generatePrescription);

export default router;
