import express from 'express';
import { upload, uploadMedicalReport } from '../controllers/uploadController';
import { protect } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/:consultationId', protect, upload.single('report'), uploadMedicalReport);

export default router;
