import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Configure test environment before importing Express app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'sahulat-test-jwt-secret-key-2026';
process.env.ADMIN_INVITE_CODE = 'SAHULAT-TEST-ADMIN';

const { default: app } = await import('../index.js');
const { Service } = await import('../models/Service.js');
const { ProviderProfile } = await import('../models/ProviderProfile.js');
const { Booking } = await import('../models/Booking.js');
const { User } = await import('../models/User.js');
const { DEFAULT_TIME_SLOTS, PAKISTAN_AREAS, PLATFORM_FEE_PKR } = await import(
  '../utils/constants.js'
);

let mongoServer;
let server;
let baseUrl;

async function api(path, { method = 'GET', token = '', headers = {}, body = undefined } = {}) {
  const reqHeaders = { ...headers };
  if (token) reqHeaders.Authorization = `Bearer ${token}`;

  let payload = body;
  if (body && !(body instanceof FormData) && typeof body === 'object') {
    reqHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: payload,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data };
}

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  await mongoose.connect(process.env.MONGODB_URI);

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test('Sahulat complete end-to-end role workflow, RBAC, immutable history, idempotency, and analytics', async () => {
  // Seed catalog services for booking test
  const [acService, healthService] = await Service.insertMany([
    {
      title: 'Split AC Master Service',
      slug: 'split-ac-master-service',
      category: 'Home Services',
      description: 'Complete AC indoor and outdoor jet wash.',
      basePricePkr: 2350,
      durationMinutes: 90,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-repair.jpg',
    },
    {
      title: 'Home Doctor Visit',
      slug: 'home-doctor-visit',
      category: 'Health Appointments',
      description: 'PMDC physician consultation at home.',
      basePricePkr: 3500,
      durationMinutes: 45,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-health.jpg',
    },
  ]);

  // ------------------------------------------------------------------
  // 1. SIGN UP, BCRYPT, INVITE-GATED ADMIN, JWT & RBAC
  // ------------------------------------------------------------------
  const unauthRes = await api('/bookings');
  assert.equal(unauthRes.status, 401);

  const badAdminRes = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Fake Admin',
      email: 'fakeadmin@sahulat.pk',
      password: 'Password123',
      role: 'admin',
      area: 'PECHS',
      inviteCode: 'WRONG-CODE',
    },
  });
  assert.equal(badAdminRes.status, 403);

  const adminReg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Zainab Admin',
      email: 'admin@sahulat.pk',
      password: 'Password123',
      role: 'admin',
      area: 'PECHS',
      inviteCode: 'SAHULAT-TEST-ADMIN',
    },
  });
  assert.equal(adminReg.status, 201);
  assert.equal(adminReg.data.user.role, 'admin');
  assert.equal(adminReg.data.user.passwordHash, undefined);
  const adminToken = adminReg.data.token;

  const cust1Reg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Ayesha Customer',
      email: 'ayesha@sahulat.pk',
      password: 'Password123',
      role: 'customer',
      area: 'Gulshan-e-Iqbal',
    },
  });
  assert.equal(cust1Reg.status, 201);
  assert.equal(cust1Reg.data.user.walletBalance, 5000);
  const cust1Token = cust1Reg.data.token;

  const cust2Reg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Other Customer',
      email: 'other@sahulat.pk',
      password: 'Password123',
      role: 'customer',
      area: 'Clifton',
    },
  });
  assert.equal(cust2Reg.status, 201);
  const cust2Token = cust2Reg.data.token;

  // Verify bcrypt hash was actually persisted (not plaintext)
  const storedCust = await User.findById(cust1Reg.data.user.id).select('+passwordHash').lean();
  assert.ok(storedCust.passwordHash.startsWith('$2'));
  assert.notEqual(storedCust.passwordHash, 'Password123');

  const wrongLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'ayesha@sahulat.pk', password: 'WrongPassword' },
  });
  assert.equal(wrongLogin.status, 401);

  const custLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'ayesha@sahulat.pk', password: 'Password123' },
  });
  assert.equal(custLogin.status, 200);
  assert.ok(custLogin.data.token);

  const provReg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Kamran Technician',
      email: 'kamran@sahulat.pk',
      password: 'Password123',
      role: 'provider',
      area: 'Gulshan-e-Iqbal',
    },
  });
  assert.equal(provReg.status, 201);
  const provToken = provReg.data.token;
  const provUserId = provReg.data.user.id;
  const provProfileId = provReg.data.providerProfile._id;

  // Customer cannot hit Admin routes; Provider cannot create bookings
  const custHitsAdmin = await api('/admin/analytics', { token: cust1Token });
  assert.equal(custHitsAdmin.status, 403);

  const provCreatesBooking = await api('/bookings', {
    method: 'POST',
    token: provToken,
    body: {
      serviceId: acService._id,
      providerId: provUserId,
      area: 'Gulshan-e-Iqbal',
      address: 'House 10, Street 2, Block 13-D',
      scheduledDate: '2026-12-10',
      timeSlot: DEFAULT_TIME_SLOTS[0],
    },
  });
  assert.equal(provCreatesBooking.status, 403);

  // ------------------------------------------------------------------
  // 2. PROVIDER APPLICATION, FILE VALIDATION, ADMIN REJECT -> REAPPLY -> VERIFY
  // ------------------------------------------------------------------
  // Reject invalid spoofed file signature via Multer memory upload
  const fakeForm = new FormData();
  fakeForm.append('docType', 'CNIC');
  fakeForm.append(
    'document',
    new Blob(['not a real jpeg'], { type: 'image/jpeg' }),
    'spoofed.jpg'
  );
  const fakeUploadRes = await api('/providers/documents', {
    method: 'POST',
    token: provToken,
    body: fakeForm,
  });
  assert.equal(fakeUploadRes.status, 400);

  // Update provider profile categories & areas
  const profUpdate = await api('/providers/profile', {
    method: 'PUT',
    token: provToken,
    body: {
      headline: 'Senior Split AC & Electrical Specialist',
      bio: '8 years residential HVAC experience',
      categories: ['Home Services'],
      serviceAreas: ['Gulshan-e-Iqbal', 'PECHS'],
    },
  });
  assert.equal(profUpdate.status, 200);

  // Attach verified document record (simulating completed Cloudinary stream reference)
  await ProviderProfile.findByIdAndUpdate(provProfileId, {
    $set: {
      verificationStatus: 'Pending',
      documents: [
        {
          docType: 'CNIC',
          publicId: 'seed/test_cnic_kamran',
          secureUrl: '/images/service-repair.jpg',
          resourceType: 'image',
          format: 'jpg',
          bytes: 51200,
          originalName: 'kamran-cnic.jpg',
        },
      ],
    },
  });

  // Booking before verification must fail
  const unverifiedBookingRes = await api('/bookings', {
    method: 'POST',
    token: cust1Token,
    body: {
      serviceId: acService._id,
      providerId: provUserId,
      area: 'Gulshan-e-Iqbal',
      address: 'House 10, Street 2, Block 13-D',
      scheduledDate: '2026-12-10',
      timeSlot: DEFAULT_TIME_SLOTS[0],
    },
  });
  assert.equal(unverifiedBookingRes.status, 400);

  // Admin rejects provider with reason -> Provider reapplies -> Admin verifies
  const rejectRes = await api(`/admin/providers/${provProfileId}/verify`, {
    method: 'PATCH',
    token: adminToken,
    body: { decision: 'Rejected', rejectionReason: 'CNIC back side blurry' },
  });
  assert.equal(rejectRes.status, 200);
  assert.equal(rejectRes.data.profile.verificationStatus, 'Rejected');

  const reapplyRes = await api('/providers/reapply', {
    method: 'POST',
    token: provToken,
  });
  assert.equal(reapplyRes.status, 200);
  assert.equal(reapplyRes.data.profile.verificationStatus, 'Pending');

  const verifyRes = await api(`/admin/providers/${provProfileId}/verify`, {
    method: 'PATCH',
    token: adminToken,
    body: { decision: 'Verified' },
  });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.data.profile.verificationStatus, 'Verified');

  // Verify customer can see verified provider in service detail
  const svcDetail = await api(`/services/${acService._id}`);
  assert.equal(svcDetail.status, 200);
  assert.equal(svcDetail.data.providers.length, 1);
  assert.equal(svcDetail.data.providers[0].verificationStatus, 'Verified');

  // Category mismatch check: Kamran only offers Home Services, not Health Appointments
  const mismatchBooking = await api('/bookings', {
    method: 'POST',
    token: cust1Token,
    body: {
      serviceId: healthService._id,
      providerId: provUserId,
      area: 'Gulshan-e-Iqbal',
      address: 'House 10, Street 2, Block 13-D',
      scheduledDate: '2026-12-10',
      timeSlot: DEFAULT_TIME_SLOTS[0],
    },
  });
  assert.equal(mismatchBooking.status, 400);

  // ------------------------------------------------------------------
  // 3. CUSTOMER BOOKS SERVICE + SLOT CONFLICT PREVENTION + JOB ALERT
  // ------------------------------------------------------------------
  const scheduledDate = '2026-12-12';
  const chosenSlot = DEFAULT_TIME_SLOTS[0];

  const createBookingRes = await api('/bookings', {
    method: 'POST',
    token: cust1Token,
    body: {
      serviceId: acService._id,
      providerId: provUserId,
      area: 'Gulshan-e-Iqbal',
      address: 'House 24-A, Street 5, Block 13-D',
      scheduledDate,
      timeSlot: chosenSlot,
      notes: '1.5 ton inverter unit',
    },
  });
  assert.equal(createBookingRes.status, 201);
  const booking = createBookingRes.data.booking;
  assert.match(booking.trackingNumber, /^SH-\d{4}-\d{4,}$/);
  assert.equal(booking.status, 'Requested');
  assert.equal(booking.statusHistory.length, 1);
  assert.equal(booking.totalPkr, acService.basePricePkr + PLATFORM_FEE_PKR);

  // Slot conflict prevented for second customer on same slot
  const slotConflictRes = await api('/bookings', {
    method: 'POST',
    token: cust2Token,
    body: {
      serviceId: acService._id,
      providerId: provUserId,
      area: 'Gulshan-e-Iqbal',
      address: 'House 99, Block 4',
      scheduledDate,
      timeSlot: chosenSlot,
    },
  });
  assert.equal(slotConflictRes.status, 409);

  // Provider receives new-job notification in MongoDB
  const provNotifs = await api('/notifications', { token: provToken });
  assert.equal(provNotifs.status, 200);
  assert.ok(provNotifs.data.unreadCount >= 1);
  assert.ok(
    provNotifs.data.notifications.some(
      (n) => n.type === 'BOOKING_CREATED' && n.trackingNumber === booking.trackingNumber
    )
  );

  // ------------------------------------------------------------------
  // 4. STATUS TRANSITIONS, IMMUTABLE HISTORY, OWNERSHIP & NOTIFICATIONS
  // ------------------------------------------------------------------
  // Another customer cannot view or modify Ayesha's booking
  const otherGetBooking = await api(`/bookings/${booking._id}`, { token: cust2Token });
  assert.equal(otherGetBooking.status, 403);

  // Customer cannot mark Accepted or Completed
  const custAcceptAttempt = await api(`/bookings/${booking._id}/status`, {
    method: 'PATCH',
    token: cust1Token,
    body: { status: 'Accepted' },
  });
  assert.equal(custAcceptAttempt.status, 403);

  // Provider cannot skip from Requested directly to In Progress
  const skipStepAttempt = await api(`/bookings/${booking._id}/status`, {
    method: 'PATCH',
    token: provToken,
    body: { status: 'In Progress' },
  });
  assert.equal(skipStepAttempt.status, 400);

  // Full progression: Requested -> Accepted -> On the way -> In Progress -> Completed
  for (const nextStatus of ['Accepted', 'On the way', 'In Progress', 'Completed']) {
    const stepRes = await api(`/bookings/${booking._id}/status`, {
      method: 'PATCH',
      token: provToken,
      body: { status: nextStatus, note: `Moved to ${nextStatus}` },
    });
    assert.equal(stepRes.status, 200);
    assert.equal(stepRes.data.booking.status, nextStatus);
  }

  // Verify permanent 5-entry statusHistory and schema-level immutability
  const custBookingDetail = await api(`/bookings/${booking._id}`, { token: cust1Token });
  assert.equal(custBookingDetail.status, 200);
  assert.deepEqual(
    custBookingDetail.data.booking.statusHistory.map((h) => h.status),
    ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed']
  );

  const rawBookingDoc = await Booking.findById(booking._id);
  rawBookingDoc.statusHistory[0].note = 'Tampered note';
  await assert.rejects(() => rawBookingDoc.save(), /immutable/i);

  // Customer received unread notifications and can mark one read + mark all read
  const custNotifs = await api('/notifications', { token: cust1Token });
  assert.equal(custNotifs.status, 200);
  assert.equal(custNotifs.data.unreadCount, 4);
  const firstNotifId = custNotifs.data.notifications[0]._id;

  const markOneRes = await api(`/notifications/${firstNotifId}/read`, {
    method: 'PATCH',
    token: cust1Token,
  });
  assert.equal(markOneRes.status, 200);
  assert.equal(markOneRes.data.unreadCount, 3);

  const markAllRes = await api('/notifications/read-all', {
    method: 'PATCH',
    token: cust1Token,
  });
  assert.equal(markAllRes.status, 200);
  assert.equal(markAllRes.data.unreadCount, 0);

  // Public non-PII tracker works without auth and hides private address/phone
  const publicTrack = await api(`/bookings/track/${booking.trackingNumber}`);
  assert.equal(publicTrack.status, 200);
  assert.equal(publicTrack.data.tracking.status, 'Completed');
  assert.equal(publicTrack.data.tracking.providerVerified, true);
  assert.equal(publicTrack.data.tracking.address, undefined);
  assert.equal(publicTrack.data.tracking.statusHistory.length, 5);

  // ------------------------------------------------------------------
  // 5. WALLET PAYMENT WITH IDEMPOTENCY, RECEIPT & REVIEW AGGREGATION
  // ------------------------------------------------------------------
  // Top up wallet
  const topUpRes = await api('/payments/wallet/topup', {
    method: 'POST',
    token: cust1Token,
    body: { amountPkr: 1000, method: 'JazzCash Sim' },
  });
  assert.equal(topUpRes.status, 201);
  assert.equal(topUpRes.data.walletBalance, 6000);

  const idempotencyKey = 'test-idempotency-key-sh-0001';

  // First payment succeeds
  const pay1 = await api(`/payments/bookings/${booking._id}/pay`, {
    method: 'POST',
    token: cust1Token,
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { idempotencyKey },
  });
  assert.equal(pay1.status, 201);
  assert.equal(pay1.data.idempotentReplay, false);
  assert.equal(pay1.data.walletBalance, 6000 - booking.totalPkr);

  // Retry with SAME idempotency key does NOT charge twice
  const payRetrySameKey = await api(`/payments/bookings/${booking._id}/pay`, {
    method: 'POST',
    token: cust1Token,
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { idempotencyKey },
  });
  assert.equal(payRetrySameKey.status, 200);
  assert.equal(payRetrySameKey.data.idempotentReplay, true);
  assert.equal(payRetrySameKey.data.walletBalance, 6000 - booking.totalPkr);
  assert.equal(payRetrySameKey.data.payment.transactionRef, pay1.data.payment.transactionRef);

  // Retry with DIFFERENT idempotency key also does NOT charge twice
  const payRetryDiffKey = await api(`/payments/bookings/${booking._id}/pay`, {
    method: 'POST',
    token: cust1Token,
    headers: { 'Idempotency-Key': 'another-idempotency-key-999' },
  });
  assert.equal(payRetryDiffKey.status, 200);
  assert.equal(payRetryDiffKey.data.idempotentReplay, true);
  assert.equal(payRetryDiffKey.data.walletBalance, 6000 - booking.totalPkr);

  // Other customer cannot access Ayesha's receipt
  const otherReceipt = await api(`/payments/bookings/${booking._id}/receipt`, {
    token: cust2Token,
  });
  assert.equal(otherReceipt.status, 403);

  // Owner opens receipt
  const ownerReceipt = await api(`/payments/bookings/${booking._id}/receipt`, {
    token: cust1Token,
  });
  assert.equal(ownerReceipt.status, 200);
  assert.equal(ownerReceipt.data.receipt.paymentStatus, 'Paid');
  assert.equal(ownerReceipt.data.receipt.payment.idempotencyKey, idempotencyKey);
  assert.equal(ownerReceipt.data.receipt.providerVerified, true);

  // Customer submits review -> aggregates provider averageRating
  const reviewRes = await api('/reviews', {
    method: 'POST',
    token: cust1Token,
    body: { bookingId: booking._id, rating: 5, comment: 'Clean, punctual AC servicing.' },
  });
  assert.equal(reviewRes.status, 201);

  const updatedProv = await ProviderProfile.findById(provProfileId).lean();
  assert.equal(updatedProv.averageRating, 5);
  assert.equal(updatedProv.reviewCount, 1);
  assert.equal(updatedProv.completedJobsCount, 1);

  // ------------------------------------------------------------------
  // 6. ADMIN DASHBOARD ANALYTICS, SEARCH, FILTERS & CSV EXPORT
  // ------------------------------------------------------------------
  const analyticsRes = await api('/admin/analytics', { token: adminToken });
  assert.equal(analyticsRes.status, 200);
  assert.equal(analyticsRes.data.analytics.revenue.paidRevenuePkr, booking.totalPkr);
  assert.equal(analyticsRes.data.analytics.revenue.paidBookingsCount, 1);
  assert.equal(analyticsRes.data.analytics.verifiedProvidersCount, 1);
  assert.equal(analyticsRes.data.analytics.byStatus[0]._id, 'Completed');
  assert.equal(analyticsRes.data.analytics.byCategory[0]._id, 'Home Services');
  assert.equal(analyticsRes.data.analytics.byArea[0]._id, 'Gulshan-e-Iqbal');

  // Search by customer name & filters
  const searchBookingsRes = await api(
    `/admin/bookings?search=Ayesha&status=Completed&category=Home%20Services&area=Gulshan-e-Iqbal`,
    { token: adminToken }
  );
  assert.equal(searchBookingsRes.status, 200);
  assert.equal(searchBookingsRes.data.bookings.length, 1);
  assert.equal(searchBookingsRes.data.bookings[0].trackingNumber, booking.trackingNumber);

  // CSV report export
  const csvRes = await api('/admin/bookings/export', { token: adminToken });
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.data.includes(booking.trackingNumber));
  assert.ok(csvRes.data.includes('Ayesha Customer'));
});

test('Sahulat edge cases: cancellation rules, insufficient wallet 402, availability calendar locking, and magic-byte detection', async () => {
  const { detectFileSignature } = await import('../utils/fileSignature.js');
  assert.equal(detectFileSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0])).ext, 'jpg');
  assert.equal(detectFileSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])).ext, 'png');
  assert.equal(detectFileSignature(Buffer.from('%PDF-1.7')).ext, 'pdf');
  assert.equal(detectFileSignature(Buffer.from('malicious-script')), null);

  // Use existing seeded/created service + verified provider + customer from DB
  const service = await Service.findOne({ category: 'Health Appointments' }).lean();
  assert.ok(service);

  const custReg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Bilal Edge Test',
      email: 'bilal.edge@sahulat.pk',
      password: 'Password123',
      role: 'customer',
      area: 'Clifton',
    },
  });
  assert.equal(custReg.status, 201);
  const custToken = custReg.data.token;

  const provReg = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Dr Sana Edge',
      email: 'drsana.edge@sahulat.pk',
      password: 'Password123',
      role: 'provider',
      area: 'Clifton',
    },
  });
  assert.equal(provReg.status, 201);
  const provToken = provReg.data.token;
  const provUserId = provReg.data.user.id;

  await ProviderProfile.findByIdAndUpdate(provReg.data.providerProfile._id, {
    $set: {
      verificationStatus: 'Verified',
      categories: ['Health Appointments'],
      serviceAreas: ['Clifton'],
    },
  });

  // Provider disables slot 16:00 - 18:00 via availability calendar
  const availRes = await api('/providers/availability', {
    method: 'PUT',
    token: provToken,
    body: { defaultSlots: [DEFAULT_TIME_SLOTS[0], DEFAULT_TIME_SLOTS[1]] },
  });
  assert.equal(availRes.status, 200);

  // Customer attempts to book disabled slot -> 409 Conflict
  const disabledSlotBooking = await api('/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      serviceId: service._id,
      providerId: provUserId,
      area: 'Clifton',
      address: 'Block 4, Clifton Road',
      scheduledDate: '2026-12-15',
      timeSlot: DEFAULT_TIME_SLOTS[3],
    },
  });
  assert.equal(disabledSlotBooking.status, 409);

  // Book open slot, then cancel while Requested (unpaid) -> succeeds
  const openBooking = await api('/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      serviceId: service._id,
      providerId: provUserId,
      area: 'Clifton',
      address: 'Block 4, Clifton Road',
      scheduledDate: '2026-12-15',
      timeSlot: DEFAULT_TIME_SLOTS[0],
    },
  });
  assert.equal(openBooking.status, 201);

  const cancelUnpaid = await api(`/bookings/${openBooking.data.booking._id}/status`, {
    method: 'PATCH',
    token: custToken,
    body: { status: 'Cancelled', note: 'Schedule changed' },
  });
  assert.equal(cancelUnpaid.status, 200);
  assert.equal(cancelUnpaid.data.booking.status, 'Cancelled');

  // Create another booking with high fee (3500 + 150 = 3650); drain wallet below 3650 via booking 2?
  // Starter balance = 5000. Let's book 2 slots and pay first (5000 - 3650 = 1350 left), then 2nd payment returns 402!
  const bFirst = await api('/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      serviceId: service._id,
      providerId: provUserId,
      area: 'Clifton',
      address: 'Block 4, Clifton Road',
      scheduledDate: '2026-12-16',
      timeSlot: DEFAULT_TIME_SLOTS[0],
    },
  });
  const bSecond = await api('/bookings', {
    method: 'POST',
    token: custToken,
    body: {
      serviceId: service._id,
      providerId: provUserId,
      area: 'Clifton',
      address: 'Block 4, Clifton Road',
      scheduledDate: '2026-12-16',
      timeSlot: DEFAULT_TIME_SLOTS[1],
    },
  });
  assert.equal(bFirst.status, 201);
  assert.equal(bSecond.status, 201);

  const payFirst = await api(`/payments/bookings/${bFirst.data.booking._id}/pay`, {
    method: 'POST',
    token: custToken,
    headers: { 'Idempotency-Key': 'edge-pay-first-001' },
  });
  assert.equal(payFirst.status, 201);
  assert.equal(payFirst.data.walletBalance, 1350);

  // Trying to cancel already-paid booking must be rejected with 400
  const cancelPaid = await api(`/bookings/${bFirst.data.booking._id}/status`, {
    method: 'PATCH',
    token: custToken,
    body: { status: 'Cancelled' },
  });
  assert.equal(cancelPaid.status, 400);

  // Paying second booking with only 1350 balance must fail with 402
  const payInsufficient = await api(`/payments/bookings/${bSecond.data.booking._id}/pay`, {
    method: 'POST',
    token: custToken,
    headers: { 'Idempotency-Key': 'edge-pay-second-001' },
  });
  assert.equal(payInsufficient.status, 402);
});

