import { Request, Response } from 'express';
import Consultation from '../models/Consultation';
import DoctorProfile from '../models/DoctorProfile';
import Organization from '../models/Organization';
import User from '../models/User';
import OpenAI from 'openai';
import jwt from 'jsonwebtoken';
import Referral from '../models/Referral';

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

/**
 * @desc    Generate a short-lived token for the Health Passport (QR Code)
 * @route   GET /api/patients/passport-token
 * @access  Private (Patient)
 */
export const generatePassportToken = async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;
  try {
    const token = jwt.sign(
      { id: user._id, type: 'health-passport' },
      JWT_SECRET,
      { expiresIn: '30m' } // 30 minutes validity
    );
    res.json({ token });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate passport token' });
  }
};

/**
 * @desc    Get patient history via a passport token (Scanned by doctor)
 * @route   GET /api/patients/passport/:token
 * @access  Private (Doctor/Admin)
 */
export const getPatientHistoryByPassport = async (req: Request, res: Response): Promise<void> => {
  const { token } = req.params;
  try {
    const decoded: any = jwt.verify(token as string, JWT_SECRET);
    if (decoded.type !== 'health-passport') {
      res.status(400).json({ message: 'Invalid passport token' });
      return;
    }

    const patientId = decoded.id;
    const history = await Consultation.find({ patient: patientId })
      .populate('doctor', 'firstName lastName')
      .sort({ createdAt: -1 });

    const patient = await User.findById(patientId).select('-passwordHash');

    res.json({ patient, history });
  } catch (error) {
    res.status(401).json({ message: 'Passport token expired or invalid' });
  }
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// @desc    Submit symptom form and create consultation
// @route   POST /api/patients/consultations
// @access  Private (Patient)
export const createConsultation = async (req: Request, res: Response): Promise<void> => {
  const { symptoms, medicalHistory, preferredDate, location } = req.body;
  const user = (req as any).user;

  try {
    // Call OpenAI for Predictive Triage and Matchmaker
    let recommendedSpecialty = 'General Physician';
    let riskScore: 'Red' | 'Yellow' | 'Green' = 'Green';
    let aiAnalysis = 'AI analysis unavailable.';

    try {
      const prompt = `You are a medical AI assistant.
      A patient has submitted the following symptoms: "${symptoms}"
      Their medical history is: "${medicalHistory}"
      Analyze this data and return ONLY a valid JSON object with the exact following schema:
      {
        "riskScore": "Red" | "Yellow" | "Green",
        "aiAnalysis": "A short 2-3 sentence clinical summary and rationale for the triage.",
        "recommendedSpecialty": "One of: General Physician, Orthopedics, Gynecology, Psychiatry, Cardiology, Dermatology"
      }`;

      const aiResponse = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: prompt }],
        response_format: { type: 'json_object' },
      });

      const parsedContent = JSON.parse(aiResponse.choices[0].message.content || '{}');
      
      if (parsedContent.recommendedSpecialty) recommendedSpecialty = parsedContent.recommendedSpecialty;
      if (parsedContent.riskScore) riskScore = parsedContent.riskScore;
      if (parsedContent.aiAnalysis) aiAnalysis = parsedContent.aiAnalysis;
    } catch (aiError) {
      console.error('OpenAI Triage Failed, falling back to basic recommendations', aiError);
      // Fallback logic
      const keywords = symptoms.toLowerCase();
      if (keywords.includes('bone') || keywords.includes('joint') || keywords.includes('fracture')) recommendedSpecialty = 'Orthopedics';
      else if (keywords.includes('pregnancy') || keywords.includes('period')) recommendedSpecialty = 'Gynecology';
      else if (keywords.includes('anxiety') || keywords.includes('depression') || keywords.includes('stress')) recommendedSpecialty = 'Psychiatry';
      else if (keywords.includes('heart') || keywords.includes('chest pain')) recommendedSpecialty = 'Cardiology';
      else if (keywords.includes('skin') || keywords.includes('rash')) recommendedSpecialty = 'Dermatology';
      
      riskScore = 'Yellow'; // Default conservative triage if AI fails
      aiAnalysis = 'Standard algorithmic triage due to AI service unavailability.';
    }

    let rankedMatches: any[] = [];

    // Geospatial AI Matchmaking (Composite Scoring Engine)
    if (location && location.lat && location.lng) {
      // 1. Find all nearby organizations (up to 50km)
      const nearbyOrgs = await Organization.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [parseFloat(location.lng), parseFloat(location.lat)] },
            distanceField: 'distance',
            maxDistance: 50000, 
            spherical: true
          }
        }
      ]);

      if (nearbyOrgs.length > 0) {
        const orgIds = nearbyOrgs.map((o: any) => o._id);
        
        // 2. Find all doctors in those organizations
        const potentialDoctors = await DoctorProfile.find({ 
          organization: { $in: orgIds },
          isVerified: true
        }).populate('user', 'firstName lastName');

        // 3. Score each doctor
        const scoredDoctors = await Promise.all(potentialDoctors.map(async (doc) => {
          const org = nearbyOrgs.find(o => o._id.toString() === doc.organization?.toString());
          const distanceKm = org ? org.distance / 1000 : 50;

          // Symptom Match (40%)
          const symptomMatchWeight = doc.specialty === recommendedSpecialty ? 100 : 30;

          // Proximity Score (35%)
          const proximityScore = Math.max(0, 100 - (distanceKm * 2)); 

          // Wait Time Score (25%)
          const activeConsults = await Consultation.countDocuments({
            doctor: doc.user._id,
            status: { $in: ['Pending', 'Scheduled'] }
          });
          const waitTimeScore = Math.max(0, 100 - (activeConsults * 15));

          const compositeScore = (symptomMatchWeight * 0.40) + (proximityScore * 0.35) + (waitTimeScore * 0.25);

          return {
            doctor: doc,
            score: compositeScore,
            distance: distanceKm.toFixed(1),
            activeConsults
          };
        }));

        // 4. Sort and return top 5
        rankedMatches = scoredDoctors
          .sort((a, b) => b.score - a.score)
          .slice(0, 5);
      }
    }

    // Fallback if no nearby ranked matches
    if (rankedMatches.length === 0) {
      const fallbackDoctors = await DoctorProfile.find({ specialty: recommendedSpecialty, isVerified: true }).limit(5).populate('user', 'firstName lastName');
      rankedMatches = fallbackDoctors.map(doc => ({
        doctor: doc,
        score: 50, // Default mid score for specialty match without proximity
        distance: 'Unknown',
        activeConsults: 0
      }));
    }
    
    if (rankedMatches.length === 0) {
       // Extreme fallback
       const anyDoc = await DoctorProfile.findOne({ isVerified: true }).populate('user', 'firstName lastName');
       if (anyDoc) {
         rankedMatches = [{ doctor: anyDoc, score: 10, distance: 'Unknown', activeConsults: 0 }];
       } else {
         res.status(404).json({ message: 'No doctors available.' });
         return;
       }
    }

    const assignedDoctorMatch = rankedMatches[0];
    const assignedDoctorUser = assignedDoctorMatch.doctor.user;
    const assignedDoctorProfile = assignedDoctorMatch.doctor;

    if (!assignedDoctorUser) {
      res.status(404).json({ message: 'Assigned doctor user not found' });
      return;
    }

    // PricingEngine Logic
    let cost = 50;
    let costType = 'Standard';
    if (assignedDoctorProfile.organization) {
      const org = await Organization.findById(assignedDoctorProfile.organization);
      if (org) {
        if (org.type === 'NGO') {
          cost = 0;
          costType = 'Free';
        } else if (org.type === 'Government') {
          cost = 10; // Subsidy rate
          costType = 'Subsidy';
        } else {
          cost = assignedDoctorProfile.consultationFee || 50;
        }
      } else {
        cost = assignedDoctorProfile.consultationFee || 50;
      }
    } else {
      cost = assignedDoctorProfile.consultationFee || 50;
    }

    const consultationPayload: any = {
      patient: user._id,
      doctor: assignedDoctorUser._id,
      symptoms,
      medicalHistory,
      preferredDate,
      riskScore,
      aiAnalysis,
      cost,
      costType
    };

    if (location && location.lat && location.lng) {
      consultationPayload.location = {
        type: 'Point',
        coordinates: [parseFloat(location.lng), parseFloat(location.lat)]
      };
    }

    const consultation = await Consultation.create(consultationPayload);

    res.status(201).json({
      consultation,
      recommendedSpecialty,
      riskScore,
      aiAnalysis,
      assignedDoctor: {
        id: assignedDoctorUser._id,
        name: `${assignedDoctorUser.firstName} ${assignedDoctorUser.lastName}`,
        specialty: recommendedSpecialty,
        score: assignedDoctorMatch.score,
        distance: assignedDoctorMatch.distance
      },
      rankedMatches: rankedMatches.map(m => ({
        id: m.doctor.user._id,
        name: `Dr. ${m.doctor.user.lastName}`,
        specialty: m.doctor.specialty,
        score: m.score.toFixed(1),
        distance: m.distance,
        activeConsults: m.activeConsults
      }))
    });

  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Server error creating consultation' });
  }
};

// @desc    Get patient's consultations
// @route   GET /api/patients/consultations
// @access  Private (Patient)
export const getMyConsultations = async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  try {
    const consultations = await Consultation.find({ patient: user._id })
      .populate('doctor', 'firstName lastName profileImage')
      .sort({ createdAt: -1 });

    res.json(consultations);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching consultations' });
  }
};

// @desc    Get doctor's assigned consultations
// @route   GET /api/doctors/consultations
// @access  Private (Doctor)
export const getDoctorConsultations = async (req: Request, res: Response): Promise<void> => {
  const user = (req as any).user;

  try {
    const consultations = await Consultation.find({ doctor: user._id })
      .populate('patient', 'firstName lastName email phone')
      .sort({ createdAt: -1 });

    res.json(consultations);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching consultations' });
  }
};

// @desc    Schedule an assigned consultation's specific time slot
// @route   PUT /api/patients/consultations/:id/schedule
// @access  Private (Patient)
export const scheduleConsultation = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { scheduledTime } = req.body;

  try {
    const consultation = await Consultation.findById(id);
    if (!consultation || consultation.patient.toString() !== ((req as any).user)._id.toString()) {
      res.status(404).json({ message: 'Consultation not found or unauthorized' });
      return;
    }

    consultation.scheduledTime = new Date(scheduledTime);
    consultation.status = require('../models/Consultation').ConsultationStatus.SCHEDULED;
    
    await consultation.save();
    res.json({ message: 'Consultation scheduled successfully', consultation });
  } catch (error) {
    res.status(500).json({ message: 'Server error scheduling consultation' });
  }
};

// @desc    Get Virtual Waiting Room Status
// @route   GET /api/patients/consultations/:id/status
// @access  Private
export const getQueueStatus = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  try {
    const consultation = await Consultation.findById(id);
    if (!consultation || !consultation.scheduledTime) {
      res.status(400).json({ message: 'Consultation not found or not yet scheduled' });
      return;
    }

    // Find all uncompleted scheduled consultations for this doctor TODAY that are scheduled BEFORE this patient
    const startOfDay = new Date(consultation.scheduledTime);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(consultation.scheduledTime);
    endOfDay.setHours(23, 59, 59, 999);

    const queuePosition = await Consultation.countDocuments({
      doctor: consultation.doctor,
      status: 'Scheduled', // Must match ConsultationStatus.SCHEDULED
      scheduledTime: { 
        $gte: startOfDay, 
        $lt: consultation.scheduledTime 
      }
    });

    // Assume 40 min buffer block per patient ahead
    const estimatedWaitTimeMins = queuePosition * 40;

    res.json({
      queuePosition,
      estimatedWaitTimeMins,
      doctorIsBusy: queuePosition > 0,
      scheduledTime: consultation.scheduledTime
    });
  } catch (error) {
    console.error('Error fetching queue status:', error);
    res.status(500).json({ message: 'Server Error calculating waiting room status' });
  }
};
