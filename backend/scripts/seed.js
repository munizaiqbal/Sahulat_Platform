import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { Service } from '../models/Service.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { WalletTransaction } from '../models/WalletTransaction.js';
import { Notification } from '../models/Notification.js';
import { Review } from '../models/Review.js';
import { PolicyFaq, Counter } from '../models/PolicyFaq.js';
import { DEFAULT_TIME_SLOTS, PAKISTAN_AREAS, PLATFORM_FEE_PKR } from '../utils/constants.js';

async function seed() {
  await connectDatabase();
  console.log('Connected to MongoDB. Seeding Sahulat synthetic data pack...');

  const salt = await bcrypt.genSalt(10);
  const demoPasswordHash = await bcrypt.hash('Sahulat@2026', salt);

  // Clear existing data for clean deterministic seed
  await Promise.all([
    User.deleteMany({}),
    ProviderProfile.deleteMany({}),
    Service.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    WalletTransaction.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    PolicyFaq.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const [customerAyesha, customerBilal, providerKamran, providerDrSana, providerHamza, adminZainab] =
    await User.insertMany([
      {
        name: 'Ayesha Siddiqui',
        email: 'customer@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'customer',
        phone: '+92 321 4455661',
        area: 'Gulshan-e-Iqbal',
        walletBalance: 18500,
      },
      {
        name: 'Bilal Mahmood',
        email: 'bilal@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'customer',
        phone: '+92 333 9821140',
        area: 'DHA Phase 6',
        walletBalance: 12000,
      },
      {
        name: 'Kamran Qureshi',
        email: 'provider@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'provider',
        phone: '+92 300 8877123',
        area: 'Gulshan-e-Iqbal',
        walletBalance: 0,
      },
      {
        name: 'Dr. Sana Tariq',
        email: 'drsana@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'provider',
        phone: '+92 301 5522910',
        area: 'Clifton',
        walletBalance: 0,
      },
      {
        name: 'Hamza Raza',
        email: 'hamza.tutor@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'provider',
        phone: '+92 345 7711004',
        area: 'PECHS',
        walletBalance: 0,
      },
      {
        name: 'Zainab Farooq',
        email: 'admin@sahulat.pk',
        passwordHash: demoPasswordHash,
        role: 'admin',
        phone: '+92 300 1100220',
        area: 'PECHS',
        walletBalance: 0,
      },
    ]);

  await WalletTransaction.insertMany([
    {
      user: customerAyesha._id,
      type: 'Credit',
      amountPkr: 21000,
      method: 'Seed Credit',
      reference: 'SEED-AYESHA-01',
      description: 'Initial Sahulat Wallet balance',
      balanceAfterPkr: 21000,
    },
    {
      user: customerAyesha._id,
      type: 'Debit',
      amountPkr: 2500,
      method: 'Sahulat Wallet',
      reference: 'TXN-SEED-0001',
      description: 'Payment for booking SH-2026-0001',
      balanceAfterPkr: 18500,
    },
  ]);

  await ProviderProfile.insertMany([
    {
      user: providerKamran._id,
      headline: 'Certified HVAC, Split AC & Electrical Technician',
      bio: '9 years of residential inverter AC servicing, wiring safety checks, and UPS maintenance across Karachi.',
      categories: ['Home Services'],
      serviceAreas: ['Gulshan-e-Iqbal', 'PECHS', 'Bahadurabad', 'North Nazimabad'],
      verificationStatus: 'Verified',
      documents: [
        {
          docType: 'CNIC',
          publicId: 'seed/cnic_kamran',
          secureUrl: '/images/service-repair.jpg',
          resourceType: 'image',
          format: 'jpg',
          bytes: 124500,
          originalName: 'kamran-cnic-verified.jpg',
        },
        {
          docType: 'Certificate',
          publicId: 'seed/cert_kamran',
          secureUrl: '/images/service-repair.jpg',
          resourceType: 'image',
          format: 'jpg',
          bytes: 98400,
          originalName: 'hvac-trade-certificate.jpg',
        },
      ],
      defaultSlots: DEFAULT_TIME_SLOTS,
      averageRating: 4.9,
      reviewCount: 1,
      completedJobsCount: 14,
    },
    {
      user: providerDrSana._id,
      headline: 'MBBS Family Physician — Home Visits & Senior Care',
      bio: 'PMDC-registered general physician providing vitals checkups, post-op follow-ups, and elder care at home.',
      categories: ['Health Appointments'],
      serviceAreas: ['Clifton', 'DHA Phase 6', 'PECHS', 'Gulshan-e-Iqbal'],
      verificationStatus: 'Verified',
      documents: [
        {
          docType: 'License',
          publicId: 'seed/pmdc_drsana',
          secureUrl: '/images/service-health.jpg',
          resourceType: 'image',
          format: 'jpg',
          bytes: 112000,
          originalName: 'pmdc-registration.jpg',
        },
      ],
      defaultSlots: DEFAULT_TIME_SLOTS,
      averageRating: 5.0,
      reviewCount: 0,
      completedJobsCount: 9,
    },
    {
      user: providerHamza._id,
      headline: 'O/A-Level Mathematics & Home Tutoring Specialist',
      bio: 'Mechanical engineering graduate offering structured exam prep and utility/document filing assistance.',
      categories: ['Tutoring & Bills'],
      serviceAreas: ['PECHS', 'Model Town', 'Bahria Town', 'Gulshan-e-Iqbal'],
      verificationStatus: 'Pending',
      documents: [
        {
          docType: 'CNIC',
          publicId: 'seed/cnic_hamza',
          secureUrl: '/images/service-tutoring.jpg',
          resourceType: 'image',
          format: 'jpg',
          bytes: 89200,
          originalName: 'hamza-cnic.jpg',
        },
      ],
      defaultSlots: DEFAULT_TIME_SLOTS,
      averageRating: 0,
      reviewCount: 0,
      completedJobsCount: 0,
    },
  ]);

  const services = await Service.insertMany([
    {
      title: 'Split AC Master Service & Gas Check',
      titleUrdu: 'سپلیٹ اے سی سروس اور گیس چیک',
      slug: 'split-ac-master-service',
      category: 'Home Services',
      description:
        'Complete indoor coil jet wash, outdoor condenser cleaning, drain flush, and refrigerant pressure diagnostics.',
      descriptionUrdu: 'انڈور کوائل واش، آؤٹ ڈور یونٹ صفائی اور گیس پریشر کی مکمل جانچ۔',
      basePricePkr: 2350,
      durationMinutes: 90,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-repair.jpg',
    },
    {
      title: 'UPS & Home Electrical Safety Inspection',
      titleUrdu: 'یو پی ایس اور الیکٹریکل سیفٹی معائنہ',
      slug: 'ups-electrical-safety',
      category: 'Home Services',
      description:
        'Breaker load balancing, inverter battery terminal servicing, earthing check, and faulty socket replacement.',
      descriptionUrdu: 'بریکر لوڈ بیلنسنگ، بیٹری ٹرمینل سروس اور ارتھنگ چیک۔',
      basePricePkr: 1650,
      durationMinutes: 60,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/hero-sahulat.jpg',
    },
    {
      title: 'Plumbing Leak & Pressure Pump Repair',
      titleUrdu: 'پلمبنگ لیکیج اور واٹر پمپ مرمت',
      slug: 'plumbing-leak-pump-repair',
      category: 'Home Services',
      description:
        'Concealed pipe leak detection, mixer valve fitting, water tank float switch, and motor servicing.',
      descriptionUrdu: 'پانی کی لیکیج کی تشخیص، نل مکسر فٹنگ اور موٹر مرمت۔',
      basePricePkr: 1450,
      durationMinutes: 75,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-repair.jpg',
    },
    {
      title: 'Home Doctor Visit & Vitals Assessment',
      titleUrdu: 'گھر پر ڈاکٹر وزٹ اور مکمل معائنہ',
      slug: 'home-doctor-visit',
      category: 'Health Appointments',
      description:
        'PMDC-certified physician home consultation including blood pressure, ECG screening, blood glucose, and prescription plan.',
      descriptionUrdu: 'گھر پر مستند ڈاکٹر کا معائنہ، بلڈ پریشر، شوگر اور طبی مشورہ۔',
      basePricePkr: 3500,
      durationMinutes: 45,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-health.jpg',
    },
    {
      title: 'Senior Care Nursing & IV Drip Session',
      titleUrdu: 'بزرگوں کی نرسنگ اور گھر پر ڈرپ سروس',
      slug: 'senior-care-nursing',
      category: 'Health Appointments',
      description:
        'Trained home nurse visit for wound dressing, post-surgery vitals monitoring, and prescribed IV administration.',
      descriptionUrdu: 'تربیت یافتہ نرس کے ذریعے مرہم پٹی، وائٹلز مانیٹرنگ اور ڈرپ سروس۔',
      basePricePkr: 2200,
      durationMinutes: 60,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-health.jpg',
    },
    {
      title: 'O/A-Level Math & Science Home Coaching',
      titleUrdu: 'او اور اے لیول ریاضی و سائنس ہوم ٹیوشن',
      slug: 'oa-level-home-coaching',
      category: 'Tutoring & Bills',
      description:
        '90-minute structured concept session with past-paper walkthroughs and weekly progress notes for parents.',
      descriptionUrdu: 'نوے منٹ کا منظم تعلیمی سیشن، ماضی کے پرچوں کی مشق اور ہفتہ وار رپورٹ۔',
      basePricePkr: 2000,
      durationMinutes: 90,
      areaCoverage: PAKISTAN_AREAS,
      imagePath: '/images/service-tutoring.jpg',
    },
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [b1, b2] = await Booking.insertMany([
    {
      trackingNumber: 'SH-2026-0001',
      customer: customerAyesha._id,
      provider: providerKamran._id,
      service: services[0]._id,
      category: services[0].category,
      area: 'Gulshan-e-Iqbal',
      address: 'House 14-B, Block 13-D/2, Gulshan-e-Iqbal, Karachi',
      scheduledDate: today,
      timeSlot: '09:00 - 11:00',
      status: 'Completed',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customerAyesha._id,
          changedByRole: 'customer',
          note: 'Booking requested by customer',
          timestamp: new Date(Date.now() - 1000 * 60 * 180),
        },
        {
          status: 'Accepted',
          changedBy: providerKamran._id,
          changedByRole: 'provider',
          note: 'Technician confirmed availability',
          timestamp: new Date(Date.now() - 1000 * 60 * 150),
        },
        {
          status: 'On the way',
          changedBy: providerKamran._id,
          changedByRole: 'provider',
          note: 'Departed for Gulshan-e-Iqbal',
          timestamp: new Date(Date.now() - 1000 * 60 * 120),
        },
        {
          status: 'In Progress',
          changedBy: providerKamran._id,
          changedByRole: 'provider',
          note: 'AC indoor and outdoor wash started',
          timestamp: new Date(Date.now() - 1000 * 60 * 90),
        },
        {
          status: 'Completed',
          changedBy: providerKamran._id,
          changedByRole: 'provider',
          note: 'Service completed and cooling verified',
          timestamp: new Date(Date.now() - 1000 * 60 * 30),
        },
      ],
      pricePkr: services[0].basePricePkr,
      platformFeePkr: PLATFORM_FEE_PKR,
      totalPkr: services[0].basePricePkr + PLATFORM_FEE_PKR,
      paymentStatus: 'Paid',
      notes: '1.5 ton inverter unit in master bedroom.',
      hasReview: true,
    },
    {
      trackingNumber: 'SH-2026-0002',
      customer: customerBilal._id,
      provider: providerDrSana._id,
      service: services[3]._id,
      category: services[3].category,
      area: 'DHA Phase 6',
      address: 'Street 7, Bukhari Commercial Lane, DHA Phase 6, Karachi',
      scheduledDate: tomorrow,
      timeSlot: '11:00 - 13:00',
      status: 'Accepted',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: customerBilal._id,
          changedByRole: 'customer',
          note: 'Requested senior checkup',
          timestamp: new Date(Date.now() - 1000 * 60 * 45),
        },
        {
          status: 'Accepted',
          changedBy: providerDrSana._id,
          changedByRole: 'provider',
          note: 'Doctor confirmed morning slot',
          timestamp: new Date(Date.now() - 1000 * 60 * 20),
        },
      ],
      pricePkr: services[3].basePricePkr,
      platformFeePkr: PLATFORM_FEE_PKR,
      totalPkr: services[3].basePricePkr + PLATFORM_FEE_PKR,
      paymentStatus: 'Unpaid',
      notes: 'Routine blood pressure & diabetes review for father.',
      hasReview: false,
    },
  ]);

  await Counter.create({ _id: `booking_${new Date().getFullYear()}`, seq: 2 });

  await Payment.create({
    booking: b1._id,
    customer: customerAyesha._id,
    amountPkr: b1.totalPkr,
    method: 'Sahulat Wallet',
    status: 'Paid',
    idempotencyKey: 'seed-idempotency-sh-2026-0001',
    transactionRef: 'TXN-SEED-0001',
    paidAt: new Date(Date.now() - 1000 * 60 * 25),
  });

  await Review.create({
    booking: b1._id,
    customer: customerAyesha._id,
    provider: providerKamran._id,
    service: services[0]._id,
    rating: 5,
    comment: 'Arrived right on time, kept the room clean, and cooling improved immediately.',
  });

  await Notification.insertMany([
    {
      recipient: customerAyesha._id,
      type: 'BOOKING_STATUS_CHANGED',
      title: 'SH-2026-0001 is now Completed',
      message: 'Your Split AC Master Service is complete. Download your receipt or leave feedback.',
      booking: b1._id,
      trackingNumber: 'SH-2026-0001',
      read: false,
    },
    {
      recipient: providerKamran._id,
      type: 'PAYMENT_CONFIRMED',
      title: 'Payment received for SH-2026-0001',
      message: 'Customer paid PKR 2,500 via Sahulat Wallet.',
      booking: b1._id,
      trackingNumber: 'SH-2026-0001',
      read: false,
    },
    {
      recipient: providerDrSana._id,
      type: 'BOOKING_CREATED',
      title: 'Confirmed job SH-2026-0002',
      message: 'Home Doctor Visit in DHA Phase 6 scheduled for tomorrow 11:00 - 13:00.',
      booking: b2._id,
      trackingNumber: 'SH-2026-0002',
      read: false,
    },
    {
      recipient: adminZainab._id,
      type: 'BOOKING_CREATED',
      title: '1 provider awaiting verification',
      message: 'Hamza Raza submitted CNIC documentation for verification review.',
      read: false,
    },
  ]);

  await PolicyFaq.insertMany([
    {
      question: 'How are Sahulat service providers verified?',
      questionUrdu: 'سہولت سروس فراہم کنندگان کی تصدیق کیسے کی جاتی ہے؟',
      answer:
        'Every technician, physician, and tutor submits their CNIC and trade/medical credentials. Our operations team reviews each document before unlocking the Verified Provider badge.',
      answerUrdu: 'ہر ماہر اپنا شناختی کارڈ اور پیشہ ورانہ اسناد جمع کرواتا ہے جس کی تصدیق ایڈمن ٹیم کرتی ہے۔',
      category: 'Trust & Safety',
      order: 1,
    },
    {
      question: 'How does Sahulat Wallet prevent double charges?',
      questionUrdu: 'سہولت والٹ ڈبل چارجنگ سے کیسے بچاتا ہے؟',
      answer:
        'Every checkout sends a unique Idempotency-Key. Retrying a payment due to slow mobile data returns the original receipt without deducting your wallet balance again.',
      answerUrdu: 'ہر ادائیگی ایک منفرد آئیڈیمپوٹینسی کی کے ساتھ محفوظ ہوتی ہے تاکہ دوبارہ کوشش پر اضافی رقم نہ کٹے۔',
      category: 'Payments',
      order: 2,
    },
    {
      question: 'Can I share live booking progress with family members?',
      questionUrdu: 'کیا میں بکنگ کی لائیو صورتحال گھر والوں کے ساتھ شیئر کر سکتا ہوں؟',
      answer:
        'Yes. Every booking receipt includes a QR code and tracking link (e.g. SH-2026-0001) showing live status milestones without exposing private home addresses or contact numbers.',
      answerUrdu: 'جی ہاں، ہر رسید پر کیو آر کوڈ اور ٹریکنگ لنک موجود ہوتا ہے جو نجی معلومات ظاہر کیے بغیر لائیو اسٹیٹس دکھاتا ہے۔',
      category: 'Tracking',
      order: 3,
    },
  ]);

  console.log('Seed completed successfully.');
  console.log('Demo accounts (password for all: Sahulat@2026):');
  console.log('  Customer: customer@sahulat.pk');
  console.log('  Provider: provider@sahulat.pk (Verified) / hamza.tutor@sahulat.pk (Pending)');
  console.log('  Admin:    admin@sahulat.pk');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
