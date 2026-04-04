import { Request, Response } from 'express';
import User, { UserRole } from '../models/User';
import DoctorProfile from '../models/DoctorProfile';
import generateToken from '../utils/generateToken';

// @desc    Register a doctor profile
// @route   POST /api/doctors/register
// @access  Private (Logged in User)
export const registerDoctorProfile = async (req: Request, res: Response): Promise<void> => {
  const { specialty, licenseNumber, education, experienceYears, bio, consultationFee, availableDays, medicalCollege, certificates, clinicAddress } = req.body;
  const user = (req as any).user;

  try {
    const existingProfile = await DoctorProfile.findOne({ user: user._id });
    if (existingProfile) {
      res.status(400).json({ message: 'Doctor profile already exists for this user' });
      return;
    }

    const doctorProfile = await DoctorProfile.create({
      user: user._id,
      specialty,
      licenseNumber,
      education,
      experienceYears,
      bio,
      consultationFee,
      availableDays,
      medicalCollege,
      certificates,
      clinicAddress,
      isVerified: true
    });

    // Update user role to DOCTOR and attach profile reference
    await User.findByIdAndUpdate(user._id, {
      role: UserRole.DOCTOR,
      doctorProfile: doctorProfile._id
    });

    res.status(201).json({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: UserRole.DOCTOR,
      token: generateToken(user._id as unknown as string, UserRole.DOCTOR),
    });
  } catch (error: any) {
    res.status(400).json({ message: error.message || 'Failed to create profile' });
  }
};

// @desc    Get all doctors (Admin or Patient searching)
// @route   GET /api/doctors
// @access  Private
export const getDoctors = async (req: Request, res: Response): Promise<void> => {
  try {
    const doctors = await DoctorProfile.find({ isVerified: true }).populate('user', 'firstName lastName email profileImage phone');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching doctors' });
  }
};

// @desc    Get current doctor's profile
// @route   GET /api/doctors/me
// @access  Private/Doctor
export const getMyDoctorProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const profile = await DoctorProfile.findOne({ user: ((req as any).user)._id }).populate('user', 'firstName lastName email phone gender dateOfBirth bloodGroup address');
    if (profile) {
      res.json(profile);
    } else {
      res.status(404).json({ message: 'Doctor profile not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Verify a doctor
// @route   PUT /api/doctors/:id/verify
// @access  Private/Admin
export const verifyDoctor = async (req: Request, res: Response): Promise<void> => {
  try {
    const profile = await DoctorProfile.findById(req.params.id);

    if (profile) {
      profile.isVerified = true;
      const updatedProfile = await profile.save();
      res.json(updatedProfile);
    } else {
      res.status(404).json({ message: 'Doctor profile not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get pending doctor profiles for verification
// @route   GET /api/doctors/pending
// @access  Private/Admin
export const getPendingDoctors = async (req: Request, res: Response): Promise<void> => {
  try {
    const pendingDoctors = await DoctorProfile.find({ isVerified: false }).populate('user', 'firstName lastName email phone');
    res.json(pendingDoctors);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get available 40-minute slots for a doctor on a specific date
// @route   GET /api/doctors/:doctorId/slots?date=YYYY-MM-DD
// @access  Private
export const getAvailableSlots = async (req: Request, res: Response): Promise<void> => {
  const { doctorId } = req.params;
  const { date } = req.query;

  if (!date || typeof date !== 'string') {
    res.status(400).json({ message: 'Please provide a valid date query parameter' });
    return;
  }

  try {
    const queryDate = new Date(date);
    const startOfDay = new Date(queryDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(queryDate.setHours(23, 59, 59, 999));

    // Get all scheduled consultations for this doctor on this day
    const ConsultationModel = require('../models/Consultation').default;
    const existingConsultations = await ConsultationModel.find({
      doctor: doctorId,
      scheduledTime: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'Cancelled' }
    });

    const bookedTimes = existingConsultations.map((c: any) => c.scheduledTime.getTime());

    // Generate Slots: 9:00 AM to 5:00 PM, 40-min intervals (30m consult + 10m buffer)
    const availableSlots = [];
    const slotDurationMs = 40 * 60 * 1000;
    
    let currentSlot = new Date(startOfDay);
    currentSlot.setHours(9, 0, 0, 0); // Start at 9 AM
    
    const endOfWorkDay = new Date(startOfDay);
    endOfWorkDay.setHours(17, 0, 0, 0); // End at 5 PM

    while (currentSlot.getTime() + slotDurationMs <= endOfWorkDay.getTime()) {
      const slotTime = currentSlot.getTime();
      
      // Check if slot overlaps with booked times (exact match)
      if (!bookedTimes.includes(slotTime)) {
        availableSlots.push(new Date(slotTime).toISOString());
      }
      
      currentSlot = new Date(slotTime + slotDurationMs);
    }

    res.json(availableSlots);
  } catch (error) {
    console.error('Error fetching slots:', error);
    res.status(500).json({ message: 'Server Error fetching slots' });
  }
};

// @desc    Get patient global records via Unified Health ID
// @route   GET /api/doctors/patient-records/:patientId
// @access  Private (Doctor)
export const getPatientGlobalRecords = async (req: Request, res: Response): Promise<void> => {
  const { patientId } = req.params;

  try {
    const ConsultationModel = require('../models/Consultation').default;
    // Fetch all completed or scheduled consultations with data for this patient
    const records = await ConsultationModel.find({ patient: patientId })
      .populate('doctor', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    console.error('Error fetching global records:', error);
    res.status(500).json({ message: 'Server Error fetching patient records' });
  }
};

