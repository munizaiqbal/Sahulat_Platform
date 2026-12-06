import { Router } from 'express';
import {
  getWallet,
  topUpWallet,
  payForBooking,
  getBookingReceipt,
} from '../controllers/paymentController.js';
import { verifyToken, requireRole } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/wallet', verifyToken, getWallet);
router.post('/wallet/topup', verifyToken, requireRole(ROLES.CUSTOMER), topUpWallet);
router.post('/bookings/:bookingId/pay', verifyToken, requireRole(ROLES.CUSTOMER), payForBooking);
router.get('/bookings/:bookingId/receipt', verifyToken, getBookingReceipt);

export default router;
