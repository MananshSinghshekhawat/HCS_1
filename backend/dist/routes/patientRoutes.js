"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const patientController_1 = require("../controllers/patientController");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
// Patient routes
router.post('/consultations', authMiddleware_1.protect, patientController_1.createConsultation);
router.get('/consultations', authMiddleware_1.protect, patientController_1.getMyConsultations);
// Doctor routes for consultations (can also be in doctorRoutes, leaving here for cohesion for now)
router.get('/doctor-consultations', authMiddleware_1.protect, authMiddleware_1.doctor, patientController_1.getDoctorConsultations);
exports.default = router;
