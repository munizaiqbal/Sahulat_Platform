import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ProviderProfile } from '../models/ProviderProfile.js';
import { WalletTransaction } from '../models/WalletTransaction.js';
import { signAuthToken } from '../middleware/auth.js';
import { validateRegister, validateLogin } from '../validators/schemas.js';
import { ROLES } from '../utils/constants.js';

export async function register(req, res, next) {
  try {
    const { valid, errors, data } = validateRegister(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    if (data.role === ROLES.ADMIN) {
      const expectedCode = process.env.ADMIN_INVITE_CODE;
      if (!expectedCode || data.inviteCode !== expectedCode) {
        return res.status(403).json({
          success: false,
          message: 'A valid Admin invite code is required to create an Admin account.',
        });
      }
    }

    const existing = await User.findOne({ email: data.email }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const starterBalance = data.role === ROLES.CUSTOMER ? 5000 : 0;

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      phone: data.phone,
      area: data.area,
      walletBalance: starterBalance,
    });

    if (starterBalance > 0) {
      await WalletTransaction.create({
        user: user._id,
        type: 'Credit',
        amountPkr: starterBalance,
        method: 'Seed Credit',
        reference: `WELCOME-${String(user._id).slice(-6).toUpperCase()}`,
        description: 'Welcome Sahulat Wallet credit',
        balanceAfterPkr: starterBalance,
      });
    }

    let providerProfile = null;
    if (data.role === ROLES.PROVIDER) {
      providerProfile = await ProviderProfile.create({
        user: user._id,
        headline: 'Verified Household Specialist Candidate',
        serviceAreas: [data.area],
        verificationStatus: 'Unverified',
      });
    }

    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      token,
      user: user.toSafeJSON(),
      providerProfile,
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { valid, errors, data } = validateLogin(req.body);
    if (!valid) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const user = await User.findOne({ email: data.email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    let providerProfile = null;
    if (user.role === ROLES.PROVIDER) {
      providerProfile = await ProviderProfile.findOne({ user: user._id }).lean();
    }

    const token = signAuthToken(user);

    return res.json({
      success: true,
      token,
      user: user.toSafeJSON(),
      providerProfile,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    let providerProfile = null;
    if (req.user.role === ROLES.PROVIDER) {
      providerProfile = await ProviderProfile.findOne({ user: req.user._id }).lean();
    }
    return res.json({
      success: true,
      user: req.user.toSafeJSON(),
      providerProfile,
    });
  } catch (err) {
    return next(err);
  }
}
