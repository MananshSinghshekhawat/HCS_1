import express from 'express';
import { getNearbyOrganizations, getOrganizationById, updateOrganizationResources } from '../controllers/organizationController';
import { protect } from '../middlewares/authMiddleware';

const router = express.Router();

router.get('/nearby', getNearbyOrganizations);
router.get('/:id', getOrganizationById);
router.put('/:id/resources', protect, updateOrganizationResources);

export default router;
