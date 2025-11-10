const express = require('express');
const { connect, shutdown } = require('./config/cassandra');
const urlRoutes = require('./routes/urlRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

/**
 * Middleware
 */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * Request logging middleware (simple and clean)
 */
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

/**
 * Routes
 */
app.use('/', urlRoutes);

/**
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

/**
 * Global error handler
 */
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal) {
  console.log(`\n${signal} received, shutting down gracefully...`);

  server.close(async () => {
    console.log('✓ HTTP server closed');
    await shutdown();
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('✗ Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

/**
 * Initialize and start server
 */
let server;

async function start() {
  try {
    // Connect to Cassandra
    await connect();

    // Start HTTP server
    server = app.listen(PORT, () => {
      console.log(`\n┌─────────────────────────────────────┐`);
      console.log(`│  Tinny URL Shortener                │`);
      console.log(`│  Running on port ${PORT}              │`);
      console.log(`└─────────────────────────────────────┘\n`);
      console.log(`Endpoints:`);
      console.log(`  POST /api/shorten - Create short URL`);
      console.log(`  GET  /:code       - Redirect to original URL`);
      console.log(`  GET  /health      - Health check\n`);
    });

    // Register shutdown handlers
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
}

// Start the application
start();
