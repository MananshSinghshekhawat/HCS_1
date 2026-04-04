import express from 'express';
import { createReferral, getIncomingReferrals, getReferralByToken, updateReferralStatus } from '../controllers/referralController';
import { protect } from '../middlewares/authMiddleware';

const router = express.Router();

router.get('/access/:token', getReferralByToken); // Public access via token

router.use(protect); // All other referral routes require auth
router.post('/', createReferral);
router.get('/incoming', getIncomingReferrals);
router.put('/:id/status', updateReferralStatus);

export default router;
