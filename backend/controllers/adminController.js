import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { createNotification } from '../services/notificationService.js';
import {
  BOOKING_STATUSES,
  PAKISTAN_AREAS,
  SERVICE_CATEGORIES,
} from '../utils/constants.js';
import { escapeRegex } from '../utils/fileSignature.js';

export async function getAdminAnalytics(req, res, next) {
  try {
    const [
      byStatus,
      byCategory,
      byArea,
      revenueStats,
      unpaidStats,
      totalUsers,
      pendingProvidersCount,
      verifiedProvidersCount,
    ] = await Promise.all([
      Booking.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Booking.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            volumePkr: { $sum: '$totalPkr' },
          },
        },
        { $sort: { count: -1 } },
      ]),
      Booking.aggregate([
        { $group: { _id: '$area', count: { $sum: 1 }, volumePkr: { $sum: '$totalPkr' } } },
        { $sort: { count: -1 } },
      ]),
      Payment.aggregate([
        {
          $group: {
            _id: null,
            totalRevenuePkr: { $sum: '$amountPkr' },
            paidCount: { $sum: 1 },
          },
        },
      ]),
      Booking.aggregate([
        { $match: { paymentStatus: 'Unpaid', status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, pendingRevenuePkr: { $sum: '$totalPkr' }, count: { $sum: 1 } } },
      ]),
      User.countDocuments(),
      ProviderProfile.countDocuments({ verificationStatus: 'Pending' }),
      ProviderProfile.countDocuments({ verificationStatus: 'Verified' }),
    ]);

    return res.json({
      success: true,
      analytics: {
        totalUsers,
        pendingProvidersCount,
        verifiedProvidersCount,
        revenue: {
          paidRevenuePkr: revenueStats[0]?.totalRevenuePkr || 0,
          paidBookingsCount: revenueStats[0]?.paidCount || 0,
          pendingRevenuePkr: unpaidStats[0]?.pendingRevenuePkr || 0,
          unpaidBookingsCount: unpaidStats[0]?.count || 0,
        },
        byStatus,
        byCategory,
        byArea,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listProvidersForAdmin(req, res, next) {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const query = {};
    if (['Unverified', 'Pending', 'Verified', 'Rejected'].includes(status)) {
      query.verificationStatus = status;
    }

    const providers = await ProviderProfile.find(query)
      .populate('user', 'name email phone area createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ success: true, providers });
  } catch (err) {
    return next(err);
  }
}

export async function verifyOrRejectProvider(req, res, next) {
  try {
    const decision = req.body?.decision;
    const rejectionReason =
      typeof req.body?.rejectionReason === 'string'
        ? req.body.rejectionReason.trim().slice(0, 250)
        : '';

    if (!['Verified', 'Rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be either Verified or Rejected.',
      });
    }

    const profile = await ProviderProfile.findById(req.params.id);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    profile.verificationStatus = decision;
    profile.rejectionReason = decision === 'Rejected' ? rejectionReason || 'Documents unclear' : '';
    await profile.save();

    await createNotification({
      recipient: profile.user,
      type: decision === 'Verified' ? 'PROVIDER_VERIFIED' : 'PROVIDER_REJECTED',
      title:
        decision === 'Verified'
          ? 'Your Sahulat Provider profile is Verified'
          : 'Provider verification needs attention',
      message:
        decision === 'Verified'
          ? 'Customers can now see your Verified badge and book your services.'
          : `Application rejected: ${profile.rejectionReason}`,
    });

    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}

async function buildAdminBookingQuery(queryParams) {
  const status = typeof queryParams.status === 'string' ? queryParams.status.trim() : '';
  const category = typeof queryParams.category === 'string' ? queryParams.category.trim() : '';
  const area = typeof queryParams.area === 'string' ? queryParams.area.trim() : '';
  const search = typeof queryParams.search === 'string' ? queryParams.search.trim() : '';

  const query = {};
  if (status && BOOKING_STATUSES.includes(status)) query.status = status;
  if (category && SERVICE_CATEGORIES.includes(category)) query.category = category;
  if (area && PAKISTAN_AREAS.includes(area)) query.area = area;
  if (search) {
    const regex = new RegExp(escapeRegex(search.slice(0, 60)), 'i');
    const [matchingUsers, matchingServices] = await Promise.all([
      User.find({ name: regex }).select('_id').limit(25).lean(),
      Service.find({ title: regex }).select('_id').limit(25).lean(),
    ]);
    const userIds = matchingUsers.map((u) => u._id);
    const serviceIds = matchingServices.map((s) => s._id);

    const orClauses = [{ trackingNumber: regex }, { area: regex }, { address: regex }];
    if (userIds.length > 0) {
      orClauses.push({ customer: { $in: userIds } }, { provider: { $in: userIds } });
    }
    if (serviceIds.length > 0) {
      orClauses.push({ service: { $in: serviceIds } });
    }
    query.$or = orClauses;
  }
  return query;
}

export async function listAdminBookings(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const query = await buildAdminBookingQuery(req.query);

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate('service', 'title category')
        .populate('customer', 'name email')
        .populate('provider', 'name email')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Booking.countDocuments(query),
    ]);

    return res.json({
      success: true,
      bookings,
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

function sanitizeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportAdminBookingsCsv(req, res, next) {
  try {
    const query = await buildAdminBookingQuery(req.query);
    const bookings = await Booking.find(query)
      .populate('service', 'title category')
      .populate('customer', 'name email')
      .populate('provider', 'name email')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const headers = [
      'Tracking Number',
      'Service',
      'Category',
      'Area',
      'Scheduled Date',
      'Time Slot',
      'Status',
      'Payment Status',
      'Total PKR',
      'Customer',
      'Provider',
    ];

    const rows = bookings.map((b) =>
      [
        b.trackingNumber,
        b.service?.title || '',
        b.category,
        b.area,
        b.scheduledDate,
        b.timeSlot,
        b.status,
        b.paymentStatus,
        b.totalPkr,
        b.customer?.name || '',
        b.provider?.name || '',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );

    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="sahulat-bookings-report.csv"`
    );
    return res.send(csvContent);
  } catch (err) {
    return next(err);
  }
}
