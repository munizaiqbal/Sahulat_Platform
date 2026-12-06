import { Counter } from '../models/PolicyFaq.js';
import { Booking } from '../models/Booking.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { DEFAULT_TIME_SLOTS } from '../utils/constants.js';

export async function generateNextTrackingNumber() {
  const year = new Date().getFullYear();
  const counterId = `booking_${year}`;
  const doc = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const padded = String(doc.seq).padStart(4, '0');
  return `SH-${year}-${padded}`;
}

export async function getAvailableSlotsForProvider(providerUserId, date) {
  const profile = await ProviderProfile.findOne({ user: providerUserId }).lean();
  const dayOverride = profile?.availabilityCalendar?.find((entry) => entry.date === date);
  const configuredSlots = dayOverride
    ? dayOverride.slots
    : profile?.defaultSlots?.length
      ? profile.defaultSlots
      : DEFAULT_TIME_SLOTS;

  const existingBookings = await Booking.find({
    provider: providerUserId,
    scheduledDate: date,
    status: { $ne: 'Cancelled' },
  })
    .select('timeSlot')
    .lean();

  const bookedSet = new Set(existingBookings.map((b) => b.timeSlot));

  return DEFAULT_TIME_SLOTS.map((slot) => ({
    slot,
    enabledByProvider: configuredSlots.includes(slot),
    booked: bookedSet.has(slot),
    available: configuredSlots.includes(slot) && !bookedSet.has(slot),
  }));
}
