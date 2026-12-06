import { Booking } from '../models/Booking.js';
import { Service } from '../models/Service.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import {
  BOOKING_STATUSES,
  PLATFORM_FEE_PKR,
  ROLES,
  STATUS_TRANSITIONS,
} from '../utils/constants.js';
import { validateCreateBooking, validateStatusUpdate } from '../validators/schemas.js';
import {
  generateNextTrackingNumber,
  getAvailableSlotsForProvider,
} from '../services/bookingService.js';
import { createNotification } from '../services/notificationService.js';
import { escapeRegex } from '../utils/fileSignature.js';

export async function createBooking(req, res, next) {
  try {
    const { valid, errors, data } = validateCreateBooking(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const [service, providerProfile] = await Promise.all([
      Service.findById(data.serviceId).lean(),
      ProviderProfile.findOne({ user: data.providerId }).populate('user', 'name').lean(),
    ]);

    if (!service || !service.active) {
      return res.status(404).json({ success: false, message: 'Selected service is unavailable.' });
    }
    if (!providerProfile || providerProfile.verificationStatus !== 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'Selected provider must be verified before accepting bookings.',
      });
    }
    if (!Array.isArray(providerProfile.categories) || !providerProfile.categories.includes(service.category)) {
      return res.status(400).json({
        success: false,
        message: 'Selected provider does not offer this service category.',
      });
    }

    // Prevent provider slot conflict
    const slotInfo = await getAvailableSlotsForProvider(data.providerId, data.scheduledDate);
    const chosenSlot = slotInfo.find((s) => s.slot === data.timeSlot);
    if (!chosenSlot || !chosenSlot.available) {
      return res.status(409).json({
        success: false,
        message: 'This provider slot is unavailable or already booked. Please choose another time.',
      });
    }

    const trackingNumber = await generateNextTrackingNumber();
    const totalPkr = service.basePricePkr + PLATFORM_FEE_PKR;

    const booking = await Booking.create({
      trackingNumber,
      customer: req.user._id,
      provider: data.providerId,
      service: service._id,
      category: service.category,
      area: data.area,
      address: data.address,
      scheduledDate: data.scheduledDate,
      timeSlot: data.timeSlot,
      status: 'Requested',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: req.user._id,
          changedByRole: ROLES.CUSTOMER,
          note: 'Booking requested by customer',
          timestamp: new Date(),
        },
      ],
      pricePkr: service.basePricePkr,
      platformFeePkr: PLATFORM_FEE_PKR,
      totalPkr,
      paymentStatus: 'Unpaid',
      notes: data.notes,
    });

    await createNotification({
      recipient: data.providerId,
      type: 'BOOKING_CREATED',
      title: `New job request ${trackingNumber}`,
      message: `${service.title} in ${data.area} on ${data.scheduledDate} (${data.timeSlot}).`,
      booking: booking._id,
      trackingNumber,
    });

    const populated = await Booking.findById(booking._id)
      .populate('service', 'title category basePricePkr imagePath')
      .populate('customer', 'name phone area')
      .populate('provider', 'name area')
      .lean();

    return res.status(201).json({
      success: true,
      booking: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listBookings(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 15));
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const since = typeof req.query.since === 'string' ? req.query.since.trim() : '';

    const query = {};
    if (req.user.role === ROLES.CUSTOMER) {
      query.customer = req.user._id;
    } else if (req.user.role === ROLES.PROVIDER) {
      query.provider = req.user._id;
    }

    if (status && BOOKING_STATUSES.includes(status)) {
      query.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search.slice(0, 60)), 'i');
      query.$or = [{ trackingNumber: regex }, { area: regex }, { address: regex }];
    }

    if (since) {
      const parsedDate = new Date(since);
      if (!Number.isNaN(parsedDate.getTime())) {
        query.updatedAt = { $gte: parsedDate };
      }
    }

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('service', 'title category basePricePkr imagePath')
        .populate('customer', 'name email phone area')
        .populate('provider', 'name email area')
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Booking.countDocuments(query),
    ]);

    return res.json({
      success: true,
      bookings,
      serverTime: new Date().toISOString(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('service', 'title category basePricePkr durationMinutes imagePath')
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .lean();

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = String(booking.customer?._id) === String(req.user._id);
    const isProvider = String(booking.provider?._id) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied to this booking.' });
    }

    return res.json({
      success: true,
      booking,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateBookingStatus(req, res, next) {
  try {
    const { valid, errors, data } = validateStatusUpdate(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = String(booking.customer) === String(req.user._id);
    const isProvider = String(booking.provider) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied to this booking.' });
    }

    const allowedNext = STATUS_TRANSITIONS[booking.status] || [];
    if (!allowedNext.includes(data.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition booking from ${booking.status} to ${data.status}.`,
      });
    }

    if (data.status === 'Cancelled' && booking.paymentStatus === 'Paid') {
      return res.status(400).json({
        success: false,
        message: 'Paid bookings cannot be cancelled.',
      });
    }

    // Role-specific transition rules
    if (isCustomer && !isAdmin) {
      if (data.status !== 'Cancelled') {
        return res.status(403).json({
          success: false,
          message: 'Customers can only cancel active bookings before work starts.',
        });
      }
    } else if (isProvider && !isAdmin) {
      if (data.status === 'Cancelled' && booking.status !== 'Requested') {
        return res.status(403).json({
          success: false,
          message: 'Providers can only decline bookings while in Requested state.',
        });
      }
    }

    // Append-only immutable history update
    booking.status = data.status;
    booking.statusHistory.push({
      status: data.status,
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note:
        data.note ||
        `Status updated to ${data.status} by ${req.user.role}`,
      timestamp: new Date(),
    });

    await booking.save();

    if (data.status === 'Completed') {
      await ProviderProfile.findOneAndUpdate(
        { user: booking.provider },
        { $inc: { completedJobsCount: 1 } }
      );
    }

    const notifyRecipient =
      req.user.role === ROLES.CUSTOMER ? booking.provider : booking.customer;

    await createNotification({
      recipient: notifyRecipient,
      type: 'BOOKING_STATUS_CHANGED',
      title: `${booking.trackingNumber} is now ${data.status}`,
      message: data.note || `Booking status updated to ${data.status}.`,
      booking: booking._id,
      trackingNumber: booking.trackingNumber,
    });

    const populated = await Booking.findById(booking._id)
      .populate('service', 'title category basePricePkr imagePath')
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email area')
      .lean();

    return res.json({
      success: true,
      booking: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function trackBookingPublic(req, res, next) {
  try {
    const trackingNumber = String(req.params.trackingNumber || '').trim().toUpperCase();
    if (!/^SH-\d{4}-\d{4,}$/.test(trackingNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tracking number format (expected e.g. SH-2026-0001).',
      });
    }

    const booking = await Booking.findOne({ trackingNumber })
      .populate('service', 'title category durationMinutes')
      .populate('provider', 'name')
      .lean();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `No booking found with tracking number ${trackingNumber}.`,
      });
    }

    const providerProfile = await ProviderProfile.findOne({ user: booking.provider?._id })
      .select('verificationStatus averageRating')
      .lean();

    // Limited non-PII public payload
    return res.json({
      success: true,
      serverTime: new Date().toISOString(),
      tracking: {
        trackingNumber: booking.trackingNumber,
        serviceTitle: booking.service?.title || 'Sahulat Service',
        category: booking.category,
        area: booking.area,
        scheduledDate: booking.scheduledDate,
        timeSlot: booking.timeSlot,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        providerFirstName: (booking.provider?.name || 'Provider').split(' ')[0],
        providerVerified: providerProfile?.verificationStatus === 'Verified',
        statusHistory: (booking.statusHistory || []).map((entry) => ({
          status: entry.status,
          changedByRole: entry.changedByRole,
          note: entry.note,
          timestamp: entry.timestamp,
        })),
        updatedAt: booking.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}
