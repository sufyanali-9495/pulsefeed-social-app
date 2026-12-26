const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be set and at least 16 characters long.');
  }
  return secret;
}

/**
 * Signs a JWT containing the user ID and username.
 */
function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), username: user.username },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

/**
 * Extracts a Bearer token from the Authorization header, if present.
 */
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/**
 * Strictly requires a valid authenticated user.
 */
async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Please log in to perform this action.' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists. Please log in again.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
    }
    return next(err);
  }
}

/**
 * Attaches req.user if a valid token is sent, otherwise continues as a guest.
 * Used on public feed endpoints so `likedByMe` stays accurate for signed-in users.
 */
async function optionalAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    if (user) req.user = user;
    return next();
  } catch {
    return next();
  }
}

module.exports = {
  signToken,
  requireAuth,
  optionalAuth,
};
