import crypto from 'node:crypto';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { WalletTransaction } from '../models/WalletTransaction.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { processWalletPayment } from '../services/paymentService.js';
import { ROLES } from '../utils/constants.js';

export async function getWallet(req, res, next) {
  try {
    const [user, transactions] = await Promise.all([
      User.findById(req.user._id).select('walletBalance name email').lean(),
      WalletTransaction.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    return res.json({
      success: true,
      walletBalance: user?.walletBalance || 0,
      transactions,
    });
  } catch (err) {
    return next(err);
  }
}

export async function topUpWallet(req, res, next) {
  try {
    const amountPkr = Number(req.body?.amountPkr);
    const method = ['JazzCash Sim', 'Easypaisa Sim', 'Bank Transfer Sim'].includes(
      req.body?.method
    )
      ? req.body.method
      : 'JazzCash Sim';

    if (!Number.isFinite(amountPkr) || amountPkr < 100 || amountPkr > 100000) {
      return res.status(400).json({
        success: false,
        message: 'Top-up amount must be between PKR 100 and PKR 100,000.',
      });
    }

    const roundedAmount = Math.round(amountPkr);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { walletBalance: roundedAmount } },
      { new: true }
    );

    const reference = `TOP-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const tx = await WalletTransaction.create({
      user: req.user._id,
      type: 'Credit',
      amountPkr: roundedAmount,
      method,
      reference,
      description: `Simulated wallet top-up via ${method}`,
      balanceAfterPkr: updatedUser.walletBalance,
    });

    return res.status(201).json({
      success: true,
      walletBalance: updatedUser.walletBalance,
      transaction: tx,
    });
  } catch (err) {
    return next(err);
  }
}

export async function payForBooking(req, res, next) {
  try {
    const idempotencyKey = String(
      req.headers['idempotency-key'] || req.body?.idempotencyKey || ''
    ).trim();

    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'A valid Idempotency-Key (8-100 chars) is required for wallet payments.',
      });
    }

    const result = await processWalletPayment({
      bookingId: req.params.bookingId,
      customerId: req.user._id,
      idempotencyKey,
    });

    return res.status(result.idempotentReplay ? 200 : 201).json({
      success: true,
      idempotentReplay: result.idempotentReplay,
      payment: result.payment,
      walletBalance: result.walletBalance,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getBookingReceipt(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('service', 'title category durationMinutes')
      .populate('customer', 'name email phone area')
      .populate('provider', 'name area')
      .lean();

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = String(booking.customer?._id) === String(req.user._id);
    const isProvider = String(booking.provider?._id) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied to receipt.' });
    }

    const [payment, providerProfile] = await Promise.all([
      Payment.findOne({ booking: booking._id }).lean(),
      ProviderProfile.findOne({ user: booking.provider?._id })
        .select('verificationStatus averageRating')
        .lean(),
    ]);

    return res.json({
      success: true,
      receipt: {
        bookingId: booking._id,
        trackingNumber: booking.trackingNumber,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        serviceTitle: booking.service?.title || 'Sahulat Service',
        category: booking.category,
        area: booking.area,
        address: booking.address,
        scheduledDate: booking.scheduledDate,
        timeSlot: booking.timeSlot,
        customerName: booking.customer?.name,
        customerEmail: booking.customer?.email,
        providerName: booking.provider?.name,
        providerVerified: providerProfile?.verificationStatus === 'Verified',
        pricePkr: booking.pricePkr,
        platformFeePkr: booking.platformFeePkr,
        totalPkr: booking.totalPkr,
        payment: payment || null,
      },
    });
  } catch (err) {
    return next(err);
  }
}
