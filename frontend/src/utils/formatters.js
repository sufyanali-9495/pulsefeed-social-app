const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2563eb, #4f46e5)',
  'linear-gradient(135deg, #059669, #10b981)',
  'linear-gradient(135deg, #d97706, #f59e0b)',
  'linear-gradient(135deg, #e11d48, #f43f5e)',
  'linear-gradient(135deg, #0284c7, #38bdf8)',
  'linear-gradient(135deg, #7c3aed, #a78bfa)',
];

/**
 * Generates a deterministic gradient background for a username avatar.
 */
export function getAvatarGradient(username = '') {
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % AVATAR_GRADIENTS.length;
  }
  return AVATAR_GRADIENTS[Math.abs(hash)];
}

/**
 * Returns up to two uppercase initials for an avatar badge.
 */
export function getInitials(username = 'U') {
  const parts = String(username)
    .trim()
    .split(/[._\-\s]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return String(username).trim().slice(0, 2).toUpperCase() || 'U';
}

/**
 * Formats an ISO timestamp into a friendly relative string (e.g., "Just now", "5m ago").
 */
export function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Formats liker usernames into a natural human sentence.
 */
export function formatLikesSummary(likedBy = [], likedByMe = false, currentUsername = '') {
  const total = likedBy.length;
  if (total === 0) return '';

  const ordered = likedByMe && currentUsername
    ? ['You', ...likedBy.filter((name) => name !== currentUsername)]
    : likedBy;

  if (total === 1) return ordered[0];
  if (total === 2) return `${ordered[0]} and ${ordered[1]}`;
  return `${ordered[0]}, ${ordered[1]} and ${total - 2} ${total - 2 === 1 ? 'other' : 'others'}`;
}

/**
 * Compresses an uploaded image file on the client via HTML Canvas so it fits
 * comfortably inside MongoDB `posts` documents and renders fast on mobile.
 */
export function compressImageFile(file, maxDimension = 1200, quality = 0.78) {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return Promise.reject(new Error('Please select a JPEG, PNG, WebP, or GIF image.'));
  }

  // Keep small GIFs intact so animation isn't lost
  if (file.type === 'image/gif' && file.size <= 1_100_000) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read the selected image.'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 1_900_000) {
          const fallbackUrl = canvas.toDataURL('image/jpeg', 0.58);
          if (fallbackUrl.length > 1_900_000) {
            reject(new Error('Image is still too large after compression. Please pick a smaller image.'));
            return;
          }
          resolve(fallbackUrl);
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
