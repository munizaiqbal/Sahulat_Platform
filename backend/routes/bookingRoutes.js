import { Router } from 'express';
import {
  createBooking,
  listBookings,
  getBookingById,
  updateBookingStatus,
  trackBookingPublic,
} from '../controllers/bookingController.js';
import { requireDb, verifyToken, requireRole } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/track/:trackingNumber', requireDb, trackBookingPublic);
router.post('/', verifyToken, requireRole(ROLES.CUSTOMER), createBooking);
router.get('/', verifyToken, listBookings);
router.get('/:id', verifyToken, getBookingById);
router.patch('/:id/status', verifyToken, updateBookingStatus);

export default router;
