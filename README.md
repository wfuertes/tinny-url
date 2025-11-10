# Tinny URL - Elegant URL Shortener

A production-ready URL shortener built for scale with Node.js and Cassandra.

## Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  Express API    │
│  (Node.js)      │
└─────────┬───────┘
          │
          ▼
┌──────────────────┐
│  URL Service     │
│  (Business Logic)│
└─────────┬────────┘
          │
          ▼
┌──────────────────┐
│   Cassandra DB   │
│  (Distributed)   │
└──────────────────┘
```

## Features

- **Fast**: O(1) lookups via Cassandra partition keys
- **Scalable**: Cassandra handles billions of URLs and redirects
- **Secure**: Cryptographically random short codes (Base62)
- **Simple**: Two endpoints, clean architecture
- **Production-ready**: Docker Compose, health checks, graceful shutdown

## Quick Start

```bash
# Start everything
docker-compose up -d

# Wait for services to be ready (~30 seconds)
docker-compose logs -f api

# Test the API
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/very/long/url"}'

# Response:
# {
#   "shortCode": "aB3xK9z",
#   "shortUrl": "http://localhost:3000/aB3xK9z",
#   "originalUrl": "https://example.com/very/long/url"
# }

# Test redirect
curl -L http://localhost:3000/aB3xK9z
```

## API Endpoints

### Create Short URL
```
POST /api/shorten
Content-Type: application/json

{
  "url": "https://example.com/long/url"
}

Response 200:
{
  "shortCode": "aB3xK9z",
  "shortUrl": "http://localhost:3000/aB3xK9z",
  "originalUrl": "https://example.com/long/url"
}

Response 400:
{
  "error": "Invalid URL format"
}
```

### Redirect
```
GET /:code

Response 302: Redirect to original URL
Response 404: { "error": "Short URL not found" }
```

### Health Check
```
GET /health

Response 200: { "status": "ok" }
```

## Technical Decisions

### Why Cassandra?
- **Write throughput**: Handles millions of URL creations per day
- **Horizontal scaling**: Add nodes to scale linearly
- **High availability**: No single point of failure
- **Geographic distribution**: Deploy across multiple regions

### Short Code Generation
- **Algorithm**: Cryptographically random Base62
- **Length**: 7 characters (default)
- **Namespace**: 62^7 = 3.5 trillion combinations
- **Collision handling**: Retry with new code (extremely rare)

### Database Schema
```cql
CREATE TABLE urls (
  short_code text PRIMARY KEY,
  original_url text,
  created_at timestamp
);
```

**Why this design?**
- `short_code` as PRIMARY KEY → O(1) lookups
- Single partition per URL → Optimal performance
- No secondary indexes needed → Simple and fast

## Development

```bash
# Install dependencies locally
npm install

# Run in development mode (requires Cassandra running)
npm run dev
```

## Production Deployment

```bash
# Build and start in production mode
docker-compose up -d

# Scale API instances
docker-compose up -d --scale api=3

# View logs
docker-compose logs -f

# Stop everything
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

## Monitoring

```bash
# Check service health
curl http://localhost:3000/health

# Monitor Cassandra
docker exec -it tinny-cassandra cqlsh
> SELECT COUNT(*) FROM tinny.urls;

# View API logs
docker-compose logs -f api
```

## Scaling Considerations

1. **Horizontal API scaling**: Add more Node.js instances behind a load balancer
2. **Cassandra cluster**: Add more Cassandra nodes for higher throughput
3. **Replication**: Increase replication factor for production (RF=3 recommended)
4. **Caching**: Add Redis for frequently accessed URLs
5. **CDN**: Use CDN for redirect endpoint to reduce latency

## License

MIT
