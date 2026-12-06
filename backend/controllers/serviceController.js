import { Service } from '../models/Service.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { PolicyFaq } from '../models/PolicyFaq.js';
import { escapeRegex } from '../utils/fileSignature.js';
import { SERVICE_CATEGORIES, PAKISTAN_AREAS } from '../utils/constants.js';

export async function listServices(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 12));

    const query = { active: true };

    if (category && SERVICE_CATEGORIES.includes(category)) {
      query.category = category;
    }
    if (area && PAKISTAN_AREAS.includes(area)) {
      query.areaCoverage = area;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search.slice(0, 60)), 'i');
      query.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const [services, total] = await Promise.all([
      Service.find(query)
        .sort({ category: 1, basePricePkr: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Service.countDocuments(query),
    ]);

    return res.json({
      success: true,
      services,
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

export async function getServiceDetail(req, res, next) {
  try {
    const service = await Service.findById(req.params.id).lean();
    if (!service || !service.active) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    const matchingProviders = await ProviderProfile.find({
      verificationStatus: 'Verified',
      categories: service.category,
    })
      .populate('user', 'name area')
      .sort({ averageRating: -1, completedJobsCount: -1 })
      .lean();

    return res.json({
      success: true,
      service,
      providers: matchingProviders,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listVerifiedProviders(req, res, next) {
  try {
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const area = typeof req.query.area === 'string' ? req.query.area.trim() : '';

    const query = { verificationStatus: 'Verified' };
    if (category && SERVICE_CATEGORIES.includes(category)) {
      query.categories = category;
    }
    if (area && PAKISTAN_AREAS.includes(area)) {
      query.serviceAreas = area;
    }

    const providers = await ProviderProfile.find(query)
      .populate('user', 'name area')
      .sort({ averageRating: -1, reviewCount: -1 })
      .lean();

    return res.json({
      success: true,
      providers,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listPoliciesFaq(req, res, next) {
  try {
    const policies = await PolicyFaq.find().sort({ order: 1 }).lean();
    return res.json({
      success: true,
      policies,
    });
  } catch (err) {
    return next(err);
  }
}
