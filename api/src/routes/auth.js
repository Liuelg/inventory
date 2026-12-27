import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import process from 'node:process';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import { authMiddleware } from '../middleware/auth.js';
import { findActiveCompany, publicCompany } from '../services/companies.js';
import { runInCompany } from '../tenancy/context.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later.' },
});

const companyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later.' },
});

const UNKNOWN_COMPANY = 'No active company with this code. Check it with your administrator.';

function presentUser(user, company) {
  return {
    id: user._id.toString(),
    email: user.email,
    phone: user.phone,
    name: user.name,
    role: user.role,
    store: user.store?.toString(),
    company: publicCompany(company),
  };
}

function buildToken(user, company) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const payload = {
    sub: user._id.toString(),
    company: company._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
  };

  if (user.store) {
    payload.store = user.store.toString();
  }

  return jwt.sign(payload, jwtSecret, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
}

router.post('/register', authMiddleware, async (req, res, next) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can create accounts' });
    }

    const { email, phone, password, name, role, store } = req.body;
    console.log('[REGISTER] body:', { email, phone, name, role, store });

    if (!password || !name) {
      return res.status(400).json({ message: 'Name and password are required' });
    }
    if (email && (typeof email !== 'string' || !email.includes('@'))) {
      return res.status(400).json({ message: 'Invalid email' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (email) {
      const existingEmail = await User.findOne({ email });
      if (existingEmail) {
        return res.status(400).json({ message: 'Email already registered' });
      }
    }

    if (phone) {
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) {
        return res.status(400).json({ message: 'Phone number already registered' });
      }
    }

    const allowedRoles = ['sales', 'stock'];
    const userRole = allowedRoles.includes(role) ? role : 'stock';

    const userData = {
      password: await bcrypt.hash(password, 10),
      name,
      role: userRole,
      is_active: true,
    };

    if (email) userData.email = email;
    if (phone) userData.phone = phone;
    if (store && userRole === 'sales') {
      userData.store = store;
    }

    console.log('[REGISTER] userData:', JSON.stringify(userData));
    const user = new User(userData);
    await user.save();
    console.log('[REGISTER] saved user id:', user._id.toString());
    const token = buildToken(user, req.company);

    res.json({ token, user: presentUser(user, req.company) });
  } catch (err) {
    console.error('[REGISTER] ERROR:', err.name, err.message, err.code, err.keyValue);
    // Return 400 for known client errors (validation, duplicates, cast)
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {}).join(', ') || 'field';
      return res.status(400).json({ message: `A user with that ${field} already exists.` });
    }
    next(err);
  }
});

// Step one of signing in: which company
router.post('/company', companyLimiter, async (req, res, next) => {
  try {
    const company = await findActiveCompany(req.body.code);
    if (!company) return res.status(404).json({ message: UNKNOWN_COMPANY });
    res.json({ company: publicCompany(company) });
  } catch (err) {
    next(err);
  }
});

// Step two: the person's own account, looked up only inside that company
async function selectCompany(req, res, next) {
  try {
    if (!req.body.company) {
      return res.status(400).json({ message: 'Company code is required' });
    }
    const company = await findActiveCompany(req.body.company);
    if (!company) return res.status(404).json({ message: UNKNOWN_COMPANY });
    req.company = company;
    runInCompany(company, () => next());
  } catch (err) {
    next(err);
  }
}

router.post('/login', authLimiter, selectCompany, async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email or phone and password are required' });
    }
    if (typeof identifier !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Invalid credentials format' });
    }

    let user = await User.findOne({ email: identifier });
    if (!user) {
      user = await User.findOne({ phone: identifier });
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid email, phone or password' });
    }

    if (user.is_active === false) {
      return res.status(403).json({ message: 'Account is inactive. Contact your administrator.' });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Invalid email, phone or password' });
    }

    const token = buildToken(user, req.company);

    res.json({ token, user: presentUser(user, req.company) });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', authMiddleware, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const user = await User.findById(req.user.sub);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const passwordMatches = await bcrypt.compare(currentPassword, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    res.json({ user: presentUser(user, req.company) });
  } catch (err) {
    next(err);
  }
});

export default router;
