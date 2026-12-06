import { Router } from 'express';
import {
  getAdminAnalytics,
  listProvidersForAdmin,
  verifyOrRejectProvider,
  listAdminBookings,
  exportAdminBookingsCsv,
} from '../controllers/adminController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(verifyToken, requireRole(ROLES.ADMIN));

router.get('/analytics', getAdminAnalytics);
router.get('/providers', listProvidersForAdmin);
router.patch('/providers/:id/verify', verifyOrRejectProvider);
router.get('/bookings', listAdminBookings);
router.get('/bookings/export', exportAdminBookingsCsv);

export default router;
