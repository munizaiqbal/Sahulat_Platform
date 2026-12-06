import { ProviderProfile } from '../models/ProviderProfile.js';
import {
  uploadBufferToCloudinary,
  destroyCloudinaryAsset,
  getSignedDocumentUrl,
} from '../config/cloudinary.js';
import { detectFileSignature } from '../utils/fileSignature.js';
import { validateProviderProfileUpdate } from '../validators/schemas.js';
import { DEFAULT_TIME_SLOTS, ROLES } from '../utils/constants.js';
import { getAvailableSlotsForProvider } from '../services/bookingService.js';

export async function getMyProviderProfile(req, res, next) {
  try {
    let profile = await ProviderProfile.findOne({ user: req.user._id }).lean();
    if (!profile) {
      profile = await ProviderProfile.create({
        user: req.user._id,
        headline: 'Household Service Specialist',
        serviceAreas: [req.user.area],
      });
    }
    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProviderProfile(req, res, next) {
  try {
    const { valid, errors, data } = validateProviderProfileUpdate(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const profile = await ProviderProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          headline: data.headline,
          bio: data.bio,
          categories: data.categories,
          serviceAreas: data.serviceAreas,
        },
      },
      { new: true, upsert: true }
    );

    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}

export async function uploadProviderDocument(req, res, next) {
  let uploadedAsset = null;

  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a JPEG, PNG, or PDF document.',
      });
    }

    const docType = ['CNIC', 'Certificate', 'License'].includes(req.body?.docType)
      ? req.body.docType
      : 'CNIC';

    // Validate actual file content magic bytes, not just declared MIME
    const detected = detectFileSignature(req.file.buffer);
    if (!detected) {
      return res.status(400).json({
        success: false,
        message: 'File signature check failed. Upload a genuine JPEG, PNG, or PDF file.',
      });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Provider profile not found.',
      });
    }

    const previousDoc = profile.documents.find((d) => d.docType === docType);

    uploadedAsset = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `sahulat/providers/${String(req.user._id)}`,
      resourceType: detected.resourceType,
    });

    const nextDoc = {
      docType,
      publicId: uploadedAsset.public_id,
      secureUrl: uploadedAsset.secure_url,
      resourceType: uploadedAsset.resource_type === 'raw' ? 'raw' : 'image',
      format: uploadedAsset.format || detected.ext,
      bytes: uploadedAsset.bytes || req.file.size,
      originalName: req.file.originalname.slice(0, 120),
      uploadedAt: new Date(),
    };

    const filteredDocs = profile.documents.filter((d) => d.docType !== docType);
    filteredDocs.push(nextDoc);
    profile.documents = filteredDocs;

    if (profile.verificationStatus !== 'Verified') {
      profile.verificationStatus = 'Pending';
      profile.rejectionReason = '';
    }

    await profile.save();

    // Remove previous replaced asset only after new reference saved safely
    if (previousDoc?.publicId && previousDoc.publicId !== uploadedAsset.public_id) {
      await destroyCloudinaryAsset(previousDoc.publicId, previousDoc.resourceType);
    }

    return res.status(201).json({
      success: true,
      message: `${docType} document uploaded and queued for verification.`,
      profile,
    });
  } catch (err) {
    // Cleanup newly uploaded Cloudinary asset if DB save failed
    if (uploadedAsset?.public_id) {
      await destroyCloudinaryAsset(
        uploadedAsset.public_id,
        uploadedAsset.resource_type || 'image'
      );
    }
    return next(err);
  }
}

export async function getDocumentAccessUrl(req, res, next) {
  try {
    const { profileId, docId } = req.params;
    const profile = await ProviderProfile.findById(profileId).lean();
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const isOwner = String(profile.user) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied to provider documents.' });
    }

    const doc = profile.documents.find((d) => String(d._id) === String(docId));
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (doc.publicId.startsWith('seed/')) {
      return res.json({
        success: true,
        url: doc.secureUrl,
        document: doc,
      });
    }

    const signedUrl = getSignedDocumentUrl(doc.publicId, doc.resourceType, doc.format);
    return res.json({
      success: true,
      url: signedUrl,
      document: doc,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateAvailability(req, res, next) {
  try {
    const defaultSlots = Array.isArray(req.body?.defaultSlots)
      ? req.body.defaultSlots.filter((s) => DEFAULT_TIME_SLOTS.includes(s))
      : DEFAULT_TIME_SLOTS;

    const dateOverride = req.body?.dateOverride;
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    profile.defaultSlots = defaultSlots;

    if (
      dateOverride &&
      typeof dateOverride.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(dateOverride.date) &&
      Array.isArray(dateOverride.slots)
    ) {
      const validSlots = dateOverride.slots.filter((s) => DEFAULT_TIME_SLOTS.includes(s));
      const existingIdx = profile.availabilityCalendar.findIndex(
        (d) => d.date === dateOverride.date
      );
      if (existingIdx >= 0) {
        profile.availabilityCalendar[existingIdx].slots = validSlots;
      } else {
        profile.availabilityCalendar.push({ date: dateOverride.date, slots: validSlots });
      }
    }

    await profile.save();
    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}

export async function getProviderAvailableSlots(req, res, next) {
  try {
    const { providerId } = req.params;
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: 'Valid date query parameter (YYYY-MM-DD) is required.',
      });
    }

    const slots = await getAvailableSlotsForProvider(providerId, date);
    return res.json({ success: true, date, slots });
  } catch (err) {
    return next(err);
  }
}

export async function reapplyForVerification(req, res, next) {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }
    if (profile.verificationStatus === 'Verified') {
      return res.status(400).json({
        success: false,
        message: 'Your provider profile is already verified.',
      });
    }
    if (!profile.documents || profile.documents.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one verification document before submitting for review.',
      });
    }

    profile.verificationStatus = 'Pending';
    profile.rejectionReason = '';
    await profile.save();

    return res.json({
      success: true,
      message: 'Application resubmitted for Admin verification.',
      profile,
    });
  } catch (err) {
    return next(err);
  }
}

