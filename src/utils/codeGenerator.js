const crypto = require('crypto');

/**
 * Base62 character set: a-z, A-Z, 0-9
 * 62 characters total, providing 62^7 = 3.5 trillion combinations for 7-char codes
 */
const BASE62_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const BASE62_LENGTH = BASE62_CHARS.length;

/**
 * Generates a cryptographically secure random short code
 *
 * @param {number} length - Length of the code (default: 7, max: 8)
 * @returns {string} Random Base62 encoded string
 *
 * Why this approach?
 * - Cryptographically random: Secure, unpredictable
 * - Base62: URL-safe, human-readable
 * - 7 chars default: 3.5T combinations, extremely low collision probability
 * - Fast: O(n) where n is length
 */
function generateShortCode(length = 7) {
  if (length > 8) {
    throw new Error('Code length cannot exceed 8 characters');
  }

  let code = '';
  const randomBytes = crypto.randomBytes(length);

  for (let i = 0; i < length; i++) {
    const randomIndex = randomBytes[i] % BASE62_LENGTH;
    code += BASE62_CHARS[randomIndex];
  }

  return code;
}

module.exports = { generateShortCode };
