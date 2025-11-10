const cassandra = require('cassandra-driver');

/**
 * Cassandra client configuration
 *
 * Why these settings?
 * - contactPoints: Cassandra nodes (can be multiple for HA)
 * - localDataCenter: Required for load balancing
 * - keyspace: Our application keyspace
 * - pooling: Connection pooling for performance
 */
const client = new cassandra.Client({
  contactPoints: [process.env.CASSANDRA_CONTACT_POINTS || 'localhost'],
  localDataCenter: process.env.CASSANDRA_LOCAL_DATACENTER || 'datacenter1',
  keyspace: process.env.CASSANDRA_KEYSPACE || 'tinny',
  pooling: {
    coreConnectionsPerHost: {
      [cassandra.types.distance.local]: 2,
      [cassandra.types.distance.remote]: 1
    }
  },
  socketOptions: {
    connectTimeout: 10000,
    readTimeout: 12000
  }
});

/**
 * Connect to Cassandra with retry logic
 */
async function connect() {
  const maxRetries = 10;
  const retryDelay = 3000;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await client.connect();
      console.log('✓ Connected to Cassandra');
      return;
    } catch (error) {
      console.error(`✗ Cassandra connection attempt ${attempt}/${maxRetries} failed:`, error.message);

      if (attempt === maxRetries) {
        throw new Error('Failed to connect to Cassandra after maximum retries');
      }

      console.log(`  Retrying in ${retryDelay / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
}

/**
 * Graceful shutdown
 */
async function shutdown() {
  await client.shutdown();
  console.log('✓ Cassandra connection closed');
}

module.exports = { client, connect, shutdown };
