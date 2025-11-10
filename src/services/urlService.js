const { client } = require('../config/cassandra');
const { generateShortCode } = require('../utils/codeGenerator');

/**
 * URL Service - Business logic for URL shortening
 *
 * Principles:
 * - Collision handling: Retry with new code if collision occurs
 * - Validation: Ensure URLs are valid
 * - Idempotency: Safe to retry operations
 * - Performance: O(1) lookups via Cassandra partition key
 */

const MAX_COLLISION_RETRIES = 5;

/**
 * Validates a URL
 */
function isValidUrl(urlString) {
  try {
    const url = new URL(urlString);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Creates a shortened URL
 *
 * Algorithm:
 * 1. Validate the original URL
 * 2. Generate random short code
 * 3. Attempt to insert (INSERT IF NOT EXISTS for collision detection)
 * 4. If collision, retry with new code
 * 5. Return short code
 *
 * @param {string} originalUrl - The URL to shorten
 * @returns {Promise<string>} The generated short code
 */
async function createShortUrl(originalUrl) {
  if (!isValidUrl(originalUrl)) {
    throw new Error('Invalid URL format. Must be http:// or https://');
  }

  for (let attempt = 0; attempt < MAX_COLLISION_RETRIES; attempt++) {
    const shortCode = generateShortCode();
    const query = `
      INSERT INTO urls (short_code, original_url, created_at)
      VALUES (?, ?, toTimestamp(now()))
      IF NOT EXISTS
    `;

    try {
      const result = await client.execute(
        query,
        [shortCode, originalUrl],
        { prepare: true }
      );

      // Check if insert was successful (no collision)
      // result.rows[0]['[applied]'] is true if insert succeeded
      if (result.rows[0]['[applied]']) {
        return shortCode;
      }

      // Collision occurred, retry
      console.warn(`Collision detected for code: ${shortCode}, retrying...`);
    } catch (error) {
      console.error('Database error during URL creation:', error);
      throw new Error('Failed to create short URL');
    }
  }

  throw new Error('Failed to generate unique short code after maximum retries');
}

/**
 * Retrieves the original URL from a short code
 *
 * @param {string} shortCode - The short code to look up
 * @returns {Promise<string|null>} The original URL or null if not found
 */
async function getOriginalUrl(shortCode) {
  const query = 'SELECT original_url FROM urls WHERE short_code = ?';

  try {
    const result = await client.execute(query, [shortCode], { prepare: true });

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0].original_url;
  } catch (error) {
    console.error('Database error during URL retrieval:', error);
    throw new Error('Failed to retrieve URL');
  }
}

module.exports = {
  createShortUrl,
  getOriginalUrl
};
