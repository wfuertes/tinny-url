const express = require('express');
const { createShortUrl, getOriginalUrl } = require('../services/urlService');

const router = express.Router();

/**
 * GET /health
 *
 * Health check endpoint for monitoring
 */
router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

/**
 * POST /api/shorten
 *
 * Creates a shortened URL
 *
 * Request body:
 *   { "url": "https://example.com/very/long/url" }
 *
 * Response:
 *   200: { "shortCode": "aB3xK9z", "shortUrl": "http://localhost:3000/aB3xK9z" }
 *   400: { "error": "Invalid URL format" }
 *   500: { "error": "Internal server error" }
 */
router.post('/api/shorten', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const shortCode = await createShortUrl(url);
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const shortUrl = `${baseUrl}/${shortCode}`;

    res.status(200).json({
      shortCode,
      shortUrl,
      originalUrl: url
    });
  } catch (error) {
    console.error('Error in POST /api/shorten:', error);

    if (error.message.includes('Invalid URL')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Failed to create short URL' });
  }
});

/**
 * GET /:code
 *
 * Redirects to the original URL
 *
 * Response:
 *   302: Redirect to original URL
 *   404: { "error": "Short URL not found" }
 *   500: { "error": "Internal server error" }
 */
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    // Validate code format (max 8 chars, Base62)
    if (!/^[a-zA-Z0-9]{1,8}$/.test(code)) {
      return res.status(404).json({ error: 'Invalid short code format' });
    }

    const originalUrl = await getOriginalUrl(code);

    if (!originalUrl) {
      return res.status(404).json({ error: 'Short URL not found' });
    }

    // 302 redirect to original URL
    res.redirect(302, originalUrl);
  } catch (error) {
    console.error('Error in GET /:code:', error);
    res.status(500).json({ error: 'Failed to retrieve URL' });
  }
});

module.exports = router;
