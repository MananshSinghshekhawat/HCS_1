"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const doctorController_1 = require("../controllers/doctorController");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
router.post('/register', authMiddleware_1.protect, doctorController_1.registerDoctorProfile);
router.get('/', authMiddleware_1.protect, doctorController_1.getDoctors);
router.get('/pending', authMiddleware_1.protect, authMiddleware_1.admin, doctorController_1.getPendingDoctors);
router.put('/:id/verify', authMiddleware_1.protect, authMiddleware_1.admin, doctorController_1.verifyDoctor);
exports.default = router;
