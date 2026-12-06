import { Router } from 'express';
import { createReview, getProviderReviews } from '../controllers/reviewController.js';
import { requireDb, verifyToken, requireRole } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/provider/:providerId', requireDb, getProviderReviews);
router.post('/', verifyToken, requireRole(ROLES.CUSTOMER), createReview);

export default router;
