import express from 'express';
import { 
  createConsultation, 
  getMyConsultations, 
  getDoctorConsultations, 
  scheduleConsultation, 
  getQueueStatus,
  generatePassportToken,
  getPatientHistoryByPassport
} from '../controllers/patientController';
import { protect, doctor, admin } from '../middlewares/authMiddleware';

const router = express.Router();

// Patient routes
router.post('/consultations', protect, createConsultation);
router.get('/consultations', protect, getMyConsultations);
router.put('/consultations/:id/schedule', protect, scheduleConsultation);
router.get('/consultations/:id/status', protect, getQueueStatus);
router.get('/passport-token', protect, generatePassportToken);

// Doctor/Admin access
router.get('/passport/:token', protect, getPatientHistoryByPassport);

// Doctor routes for consultations (can also be in doctorRoutes, leaving here for cohesion for now)
router.get('/doctor-consultations', protect, doctor, getDoctorConsultations);

export default router;
