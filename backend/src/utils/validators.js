const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

// Keep base64 images comfortably within MongoDB's 16 MB document cap
// and fast for mobile feed pagination (~1.4 MB raw binary -> ~1.9 MB base64).
const MAX_IMAGE_DATA_URL_LENGTH = 2_000_000;
const MAX_IMAGE_URL_LENGTH = 1000;

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim()) && email.trim().length <= 120;
}

function isValidUsername(username) {
  if (typeof username !== 'string') return false;
  const trimmed = username.trim();
  return trimmed.length >= 3 && trimmed.length <= 30 && USERNAME_REGEX.test(trimmed);
}

function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 6 && password.length <= 128;
}

/**
 * Validates post image input.
 * Accepts either:
 *  - empty string (image is optional when text is provided)
 *  - http(s):// image URL
 *  - base64 data URL (jpeg, png, webp, gif) persisted directly inside MongoDB
 * Rejects javascript:, svg+xml, and oversized payloads to mitigate XSS and bloat.
 */
function validateImageUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === '') {
    return { valid: true, value: '' };
  }

  const trimmed = String(rawUrl).trim();

  if (trimmed.startsWith('data:')) {
    if (trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
      return {
        valid: false,
        message: 'Uploaded image is too large. Please choose an image under 1.5 MB.',
      };
    }
    if (!SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
      return {
        valid: false,
        message: 'Only JPEG, PNG, WebP, or GIF images are supported.',
      };
    }
    return { valid: true, value: trimmed };
  }

  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return { valid: false, message: 'Image URL is too long.' };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, message: 'Image URL must start with http:// or https://.' };
    }
    return { valid: true, value: parsed.toString() };
  } catch {
    return { valid: false, message: 'Please enter a valid image URL (https://...).' };
  }
}

/**
 * Escapes regex metacharacters so user search input cannot break queries.
 */
function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  isValidEmail,
  isValidUsername,
  isValidPassword,
  validateImageUrl,
  escapeRegex,
};
