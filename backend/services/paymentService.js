import crypto from 'node:crypto';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { WalletTransaction } from '../models/WalletTransaction.js';
import { createNotification } from './notificationService.js';

export async function processWalletPayment({ bookingId, customerId, idempotencyKey }) {
  // 1. Check idempotency key first (safe replay on network retry)
  const existingByKey = await Payment.findOne({
    customer: customerId,
    idempotencyKey,
  }).lean();

  if (existingByKey) {
    if (String(existingByKey.booking) !== String(bookingId)) {
      const err = new Error('Idempotency-Key was already used for a different booking.');
      err.statusCode = 409;
      throw err;
    }
    const customerUser = await User.findById(customerId).select('walletBalance').lean();
    return {
      payment: existingByKey,
      walletBalance: customerUser?.walletBalance ?? 0,
      idempotentReplay: true,
    };
  }

  // 2. Verify booking ownership & unpaid state
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    const err = new Error('Booking not found.');
    err.statusCode = 404;
    throw err;
  }
  if (String(booking.customer) !== String(customerId)) {
    const err = new Error('You do not have permission to pay for this booking.');
    err.statusCode = 403;
    throw err;
  }
  if (booking.status === 'Cancelled') {
    const err = new Error('Cancelled bookings cannot be paid.');
    err.statusCode = 400;
    throw err;
  }

  const existingBookingPayment = await Payment.findOne({ booking: booking._id }).lean();
  if (existingBookingPayment || booking.paymentStatus === 'Paid') {
    if (existingBookingPayment) {
      const customerUser = await User.findById(customerId).select('walletBalance').lean();
      return {
        payment: existingBookingPayment,
        walletBalance: customerUser?.walletBalance ?? 0,
        idempotentReplay: true,
      };
    }
    const err = new Error('Booking is already paid.');
    err.statusCode = 409;
    throw err;
  }

  // 3. Atomic balance deduction (prevents concurrent double-spend)
  const amount = booking.totalPkr;
  const updatedUser = await User.findOneAndUpdate(
    { _id: customerId, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { new: true }
  );

  if (!updatedUser) {
    const err = new Error(
      `Insufficient Sahulat Wallet balance. Required: PKR ${amount.toLocaleString()}.`
    );
    err.statusCode = 402;
    throw err;
  }

  const transactionRef = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

  try {
    const payment = await Payment.create({
      booking: booking._id,
      customer: customerId,
      amountPkr: amount,
      method: 'Sahulat Wallet',
      status: 'Paid',
      idempotencyKey,
      transactionRef,
      paidAt: new Date(),
    });

    booking.paymentStatus = 'Paid';
    await booking.save();

    await WalletTransaction.create({
      user: customerId,
      type: 'Debit',
      amountPkr: amount,
      method: 'Sahulat Wallet',
      reference: transactionRef,
      description: `Payment for booking ${booking.trackingNumber}`,
      balanceAfterPkr: updatedUser.walletBalance,
    });

    await Promise.all([
      createNotification({
        recipient: booking.provider,
        type: 'PAYMENT_CONFIRMED',
        title: `Payment received for ${booking.trackingNumber}`,
        message: `Customer paid PKR ${amount.toLocaleString()} via Sahulat Wallet.`,
        booking: booking._id,
        trackingNumber: booking.trackingNumber,
      }),
      createNotification({
        recipient: customerId,
        type: 'PAYMENT_CONFIRMED',
        title: `Receipt ready for ${booking.trackingNumber}`,
        message: `Paid PKR ${amount.toLocaleString()} via Sahulat Wallet (Ref: ${transactionRef}).`,
        booking: booking._id,
        trackingNumber: booking.trackingNumber,
      }),
    ]);

    return {
      payment: payment.toObject(),
      walletBalance: updatedUser.walletBalance,
      idempotentReplay: false,
    };
  } catch (err) {
    // Roll back wallet deduction if payment record creation conflicted or failed
    await User.findByIdAndUpdate(customerId, { $inc: { walletBalance: amount } });
    if (err.code === 11000) {
      const replay = await Payment.findOne({
        $or: [
          { customer: customerId, idempotencyKey },
          { booking: booking._id },
        ],
      }).lean();
      if (replay) {
        const customerUser = await User.findById(customerId).select('walletBalance').lean();
        return {
          payment: replay,
          walletBalance: customerUser?.walletBalance ?? 0,
          idempotentReplay: true,
        };
      }
    }
    throw err;
  }
}
