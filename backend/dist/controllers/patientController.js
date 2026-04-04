"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDoctorConsultations = exports.getMyConsultations = exports.createConsultation = void 0;
const Consultation_1 = __importDefault(require("../models/Consultation"));
const DoctorProfile_1 = __importDefault(require("../models/DoctorProfile"));
const User_1 = __importDefault(require("../models/User"));
// @desc    Submit symptom form and create consultation
// @route   POST /api/patients/consultations
// @access  Private (Patient)
const createConsultation = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { symptoms, medicalHistory, preferredDate } = req.body;
    const user = req.user;
    try {
        // Basic recommendation logic based on keywords
        const keywords = symptoms.toLowerCase();
        let recommendedSpecialty = 'General Physician';
        if (keywords.includes('bone') || keywords.includes('joint') || keywords.includes('fracture')) {
            recommendedSpecialty = 'Orthopedics';
        }
        else if (keywords.includes('pregnancy') || keywords.includes('period')) {
            recommendedSpecialty = 'Gynecology';
        }
        else if (keywords.includes('anxiety') || keywords.includes('depression') || keywords.includes('stress')) {
            recommendedSpecialty = 'Psychiatry';
        }
        else if (keywords.includes('heart') || keywords.includes('chest pain')) {
            recommendedSpecialty = 'Cardiology';
        }
        else if (keywords.includes('skin') || keywords.includes('rash')) {
            recommendedSpecialty = 'Dermatology';
        }
        // Find doctors matching the criteria
        const doctors = yield DoctorProfile_1.default.find({ specialty: recommendedSpecialty, isVerified: true });
        if (doctors.length === 0) {
            res.status(404).json({ message: `No verified doctors found for recommended specialty: ${recommendedSpecialty}. Try again later.` });
            return;
        }
        // Simply assign to the first available for now (or randomly)
        const assignedDoctorProfile = doctors[0];
        const assignedDoctorUser = yield User_1.default.findById(assignedDoctorProfile.user);
        if (!assignedDoctorUser) {
            res.status(404).json({ message: 'Assigned doctor user not found' });
            return;
        }
        const consultation = yield Consultation_1.default.create({
            patient: user._id,
            doctor: assignedDoctorUser._id,
            symptoms,
            medicalHistory,
            preferredDate
        });
        res.status(201).json({
            consultation,
            recommendedSpecialty,
            assignedDoctor: {
                id: assignedDoctorUser._id,
                name: `${assignedDoctorUser.firstName} ${assignedDoctorUser.lastName}`,
                specialty: recommendedSpecialty
            }
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message || 'Server error creating consultation' });
    }
});
exports.createConsultation = createConsultation;
// @desc    Get patient's consultations
// @route   GET /api/patients/consultations
// @access  Private (Patient)
const getMyConsultations = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    try {
        const consultations = yield Consultation_1.default.find({ patient: user._id })
            .populate('doctor', 'firstName lastName profileImage')
            .sort({ createdAt: -1 });
        res.json(consultations);
    }
    catch (error) {
        res.status(500).json({ message: 'Server Error fetching consultations' });
    }
});
exports.getMyConsultations = getMyConsultations;
// @desc    Get doctor's assigned consultations
// @route   GET /api/doctors/consultations
// @access  Private (Doctor)
const getDoctorConsultations = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const user = req.user;
    try {
        const consultations = yield Consultation_1.default.find({ doctor: user._id })
            .populate('patient', 'firstName lastName email phone')
            .sort({ createdAt: -1 });
        res.json(consultations);
    }
    catch (error) {
        res.status(500).json({ message: 'Server Error fetching consultations' });
    }
});
exports.getDoctorConsultations = getDoctorConsultations;
