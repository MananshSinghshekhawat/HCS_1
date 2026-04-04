"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
exports.getPendingDoctors = exports.verifyDoctor = exports.getDoctors = exports.registerDoctorProfile = void 0;
const User_1 = __importStar(require("../models/User"));
const DoctorProfile_1 = __importDefault(require("../models/DoctorProfile"));
// @desc    Register a doctor profile
// @route   POST /api/doctors/register
// @access  Private (Logged in User)
const registerDoctorProfile = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { specialty, licenseNumber, education, experienceYears, bio, consultationFee, availableDays } = req.body;
    const user = req.user;
    try {
        const existingProfile = yield DoctorProfile_1.default.findOne({ user: user._id });
        if (existingProfile) {
            res.status(400).json({ message: 'Doctor profile already exists for this user' });
            return;
        }
        const doctorProfile = yield DoctorProfile_1.default.create({
            user: user._id,
            specialty,
            licenseNumber,
            education,
            experienceYears,
            bio,
            consultationFee,
            availableDays
        });
        // Update user role to DOCTOR and attach profile reference
        yield User_1.default.findByIdAndUpdate(user._id, {
            role: User_1.UserRole.DOCTOR,
            doctorProfile: doctorProfile._id
        });
        res.status(201).json(doctorProfile);
    }
    catch (error) {
        res.status(400).json({ message: error.message || 'Failed to create profile' });
    }
});
exports.registerDoctorProfile = registerDoctorProfile;
// @desc    Get all doctors (Admin or Patient searching)
// @route   GET /api/doctors
// @access  Private
const getDoctors = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const doctors = yield DoctorProfile_1.default.find({ isVerified: true }).populate('user', 'firstName lastName email profileImage phone');
        res.json(doctors);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error fetching doctors' });
    }
});
exports.getDoctors = getDoctors;
// @desc    Verify a doctor
// @route   PUT /api/doctors/:id/verify
// @access  Private/Admin
const verifyDoctor = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const profile = yield DoctorProfile_1.default.findById(req.params.id);
        if (profile) {
            profile.isVerified = true;
            const updatedProfile = yield profile.save();
            res.json(updatedProfile);
        }
        else {
            res.status(404).json({ message: 'Doctor profile not found' });
        }
    }
    catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});
exports.verifyDoctor = verifyDoctor;
// @desc    Get pending doctor profiles for verification
// @route   GET /api/doctors/pending
// @access  Private/Admin
const getPendingDoctors = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const pendingDoctors = yield DoctorProfile_1.default.find({ isVerified: false }).populate('user', 'firstName lastName email phone');
        res.json(pendingDoctors);
    }
    catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});
exports.getPendingDoctors = getPendingDoctors;
