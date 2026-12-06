import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { validateReview } from '../validators/schemas.js';

export async function createReview(req, res, next) {
  try {
    const { valid, errors, data } = validateReview(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const booking = await Booking.findById(data.bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }
    if (String(booking.customer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You can only review your own bookings.' });
    }
    if (booking.status !== 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Reviews can only be submitted once a booking is Completed.',
      });
    }

    const existing = await Review.findOne({ booking: booking._id }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A review has already been submitted for this booking.',
      });
    }

    const review = await Review.create({
      booking: booking._id,
      customer: req.user._id,
      provider: booking.provider,
      service: booking.service,
      rating: data.rating,
      comment: data.comment,
    });

    booking.hasReview = true;
    await booking.save();

    // Recompute provider rating aggregation
    const agg = await Review.aggregate([
      { $match: { provider: booking.provider } },
      {
        $group: {
          _id: '$provider',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (agg.length > 0) {
      await ProviderProfile.findOneAndUpdate(
        { user: booking.provider },
        {
          $set: {
            averageRating: Number(agg[0].avgRating.toFixed(2)),
            reviewCount: agg[0].count,
          },
        }
      );
    }

    return res.status(201).json({ success: true, review });
  } catch (err) {
    return next(err);
  }
}

export async function getProviderReviews(req, res, next) {
  try {
    const reviews = await Review.find({ provider: req.params.providerId })
      .populate('customer', 'name area')
      .populate('service', 'title')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.json({ success: true, reviews });
  } catch (err) {
    return next(err);
  }
}
