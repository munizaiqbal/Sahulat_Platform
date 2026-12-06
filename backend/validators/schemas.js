import {
  ROLES,
  PAKISTAN_AREAS,
  SERVICE_CATEGORIES,
  DEFAULT_TIME_SLOTS,
  BOOKING_STATUSES,
} from '../utils/constants.js';

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

export function validateRegister(body) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const role = typeof body?.role === 'string' ? body.role.trim() : ROLES.CUSTOMER;
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '+92 300 0000000';
  const area = typeof body?.area === 'string' ? body.area.trim() : 'Gulshan-e-Iqbal';
  const inviteCode = typeof body?.inviteCode === 'string' ? body.inviteCode.trim() : '';

  if (name.length < 2 || name.length > 80) {
    errors.push('Name must be between 2 and 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Valid email address is required.');
  }
  if (password.length < 6 || password.length > 128) {
    errors.push('Password must be between 6 and 128 characters.');
  }
  if (!Object.values(ROLES).includes(role)) {
    errors.push('Invalid role selected.');
  }
  if (!PAKISTAN_AREAS.includes(area)) {
    errors.push('Please select a supported service area.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { name, email, password, role, phone, area, inviteCode },
  };
}

export function validateLogin(body) {
  const errors = [];
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Valid email address is required.');
  }
  if (!password) {
    errors.push('Password is required.');
  }
  return {
    valid: errors.length === 0,
    errors,
    data: { email, password },
  };
}

export function validateCreateBooking(body) {
  const errors = [];
  const serviceId = typeof body?.serviceId === 'string' ? body.serviceId.trim() : '';
  const providerId = typeof body?.providerId === 'string' ? body.providerId.trim() : '';
  const area = typeof body?.area === 'string' ? body.area.trim() : '';
  const address = typeof body?.address === 'string' ? body.address.trim() : '';
  const scheduledDate = typeof body?.scheduledDate === 'string' ? body.scheduledDate.trim() : '';
  const timeSlot = typeof body?.timeSlot === 'string' ? body.timeSlot.trim() : '';
  const notes = typeof body?.notes === 'string' ? body.notes.trim().slice(0, 400) : '';

  if (!isNonEmptyString(serviceId)) errors.push('Service selection is required.');
  if (!isNonEmptyString(providerId)) errors.push('Provider selection is required.');
  if (!PAKISTAN_AREAS.includes(area)) errors.push('Valid service area is required.');
  if (address.length < 6 || address.length > 250) {
    errors.push('Complete street address (6-250 chars) is required.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
    errors.push('Scheduled date must use YYYY-MM-DD format.');
  }
  if (!DEFAULT_TIME_SLOTS.includes(timeSlot)) {
    errors.push('Please choose a valid time slot.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { serviceId, providerId, area, address, scheduledDate, timeSlot, notes },
  };
}

export function validateStatusUpdate(body) {
  const errors = [];
  const status = typeof body?.status === 'string' ? body.status.trim() : '';
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 250) : '';

  if (!BOOKING_STATUSES.includes(status)) {
    errors.push('Invalid booking status.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { status, note },
  };
}

export function validateProviderProfileUpdate(body) {
  const errors = [];
  const headline = typeof body?.headline === 'string' ? body.headline.trim().slice(0, 120) : '';
  const bio = typeof body?.bio === 'string' ? body.bio.trim().slice(0, 600) : '';
  const categories = Array.isArray(body?.categories)
    ? body.categories.filter((c) => SERVICE_CATEGORIES.includes(c))
    : [];
  const serviceAreas = Array.isArray(body?.serviceAreas)
    ? body.serviceAreas.filter((a) => PAKISTAN_AREAS.includes(a))
    : [];

  if (headline.length < 4) errors.push('Headline must be at least 4 characters.');
  if (categories.length === 0) errors.push('Select at least one service category.');
  if (serviceAreas.length === 0) errors.push('Select at least one service area.');

  return {
    valid: errors.length === 0,
    errors,
    data: { headline, bio, categories, serviceAreas },
  };
}

export function validateReview(body) {
  const errors = [];
  const bookingId = typeof body?.bookingId === 'string' ? body.bookingId.trim() : '';
  const rating = Number(body?.rating);
  const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 500) : '';

  if (!isNonEmptyString(bookingId)) errors.push('Booking ID is required.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push('Rating must be a whole number from 1 to 5.');
  }
  return {
    valid: errors.length === 0,
    errors,
    data: { bookingId, rating, comment },
  };
}
