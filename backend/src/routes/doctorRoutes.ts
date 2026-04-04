import express from 'express';
import { registerDoctorProfile, getDoctors, verifyDoctor, getPendingDoctors, getMyDoctorProfile, getAvailableSlots, getPatientGlobalRecords } from '../controllers/doctorController';
import { protect, admin } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/register', protect, registerDoctorProfile);
router.get('/me', protect, getMyDoctorProfile);
router.get('/', protect, getDoctors);
router.get('/:doctorId/slots', protect, getAvailableSlots);
router.get('/pending', protect, admin, getPendingDoctors);
router.get('/patient-records/:patientId', protect, getPatientGlobalRecords);
router.put('/:id/verify', protect, admin, verifyDoctor);

export default router;
