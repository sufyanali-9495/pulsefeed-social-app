const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const { isValidEmail, isValidUsername, isValidPassword } = require('../utils/validators');

const BCRYPT_ROUNDS = 10;

/**
 * POST /api/auth/signup
 * Creates a new user in the `users` collection and returns a JWT + public user object.
 */
async function signup(req, res, next) {
  try {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const bio = String(req.body?.bio || '').trim();

    if (!isValidUsername(username)) {
      return res.status(400).json({
        error: 'Username must be 3-30 characters and use only letters, numbers, dots, underscores, or hyphens.',
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    if (bio.length > 160) {
      return res.status(400).json({ error: 'Bio cannot exceed 160 characters.' });
    }

    const existing = await User.findOne({
      $or: [{ email }, { usernameLower: username.toLowerCase() }],
    });

    if (existing) {
      const conflict = existing.email === email ? 'Email' : 'Username';
      return res.status(409).json({ error: `${conflict} is already registered.` });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({
      username,
      usernameLower: username.toLowerCase(),
      email,
      passwordHash,
      bio,
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an existing user using email and password.
 */
async function login(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Please enter both a valid email and password.' });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.status(200).json({
      message: 'Logged in successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
async function getMe(req, res) {
  return res.status(200).json({
    user: req.user.toPublicJSON(),
  });
}

module.exports = {
  signup,
  login,
  getMe,
};
