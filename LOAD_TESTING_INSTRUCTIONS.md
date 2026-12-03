# Load Testing Instructions

**Purpose**: Validate system performance under concurrent load before production use  
**Tool**: k6 (modern load testing framework)  
**Target**: 50 concurrent users, 5-minute test duration  
**Success Criteria**: p95 < 500ms, p99 < 1000ms, error rate < 10%

---

## Installation

### macOS (Homebrew)
```bash
brew install k6
```

### Linux (Debian/Ubuntu)
```bash
sudo apt-get install k6
```

### Windows (Chocolatey)
```bash
choco install k6
```

### Docker
```bash
docker run -i grafana/k6 run - < scripts/load-test.k6.js
```

### npm (if installed globally)
```bash
npm install -g k6
```

**Verify installation:**
```bash
k6 version
```

---

## Test Scenarios

### 1. Baseline Test (Local/Staging)

**Purpose**: Validate performance in controlled environment

```bash
cd /Users/arsh/Documents/Projects/Whispers/Whispers
k6 run scripts/load-test.k6.js
```

**Expected output:**
```
✓ home page status is 200
✓ home page load time < 1s
✓ report page status is 200
✓ health check status is 200

checks................................ 100.00% ✓ 500 ✗ 0
data_received..................... 2.5 MB ✓
data_sent......................... 1.2 MB ✓
http_req_duration................. avg=215ms p(95)=320ms p(99)=510ms
http_req_failed................... 0.00% ✓
```

### 2. Production Test (Use with Caution)

```bash
k6 run \
  -e BASE_URL=https://whispers-production-url \
  --out=html=results.html \
  scripts/load-test.k6.js
```

**⚠️ Warning**: Only run against production during low-traffic periods

### 3. High-Load Test (Advanced)

```bash
k6 run \
  --vus 100 \
  --duration 10m \
  scripts/load-test.k6.js
```

**Parameters:**
- `--vus 100`: 100 concurrent virtual users
- `--duration 10m`: Run for 10 minutes

### 4. Stress Test (Find Breaking Point)

```bash
k6 run \
  --stage 5m:10 \  # Ramp to 10 users over 5 min
  --stage 5m:50 \  # Ramp to 50 users over 5 min
  --stage 5m:100 \ # Ramp to 100 users over 5 min
  --stage 5m:200 \ # Ramp to 200 users over 5 min
  --stage 5m:0     # Ramp down to 0 over 5 min
  scripts/load-test.k6.js
```

---

## Analyzing Results

### Real-time Dashboard

```bash
k6 run --out=cloud scripts/load-test.k6.js
```

This uploads results to [k6 Cloud](https://app.k6.io/) for real-time viewing (requires k6 Cloud account)

### HTML Report

```bash
k6 run --out=html=results.html scripts/load-test.k6.js
```

Results saved to `results.html` — open in browser:
```bash
open results.html
```

### JSON Output

```bash
k6 run --out=json=results.json scripts/load-test.k6.js
```

Parse with custom tools or import to external systems

---

## Key Metrics to Monitor

| Metric | Target | Warning | Critical |
|--------|--------|---------|----------|
| p95 latency | < 500ms | 500-750ms | > 750ms |
| p99 latency | < 1000ms | 1000-1500ms | > 1500ms |
| Error rate | < 1% | 1-5% | > 5% |
| Throughput | > 100 req/s | 50-100 req/s | < 50 req/s |

---

## Customizing the Test

Edit `scripts/load-test.k6.js` to modify:

```javascript
// Test configuration
export const options = {
  stages: [
    { duration: "1m", target: 10 },  // Ramp up
    { duration: "2m", target: 50 },  // Sustain
    { duration: "1m", target: 10 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ["p(95)<500"],  // Latency threshold
    http_req_failed: ["rate<0.1"],     // Error rate threshold
  },
};

// Add custom test endpoints
const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

// Modify sleep times between requests
sleep(1); // Currently 1 second
```

---

## Performance Troubleshooting

### High Error Rate

**Check:**
1. Is the application running? `curl $BASE_URL/api/health`
2. Are database connections available? Check pool usage
3. Are there network issues? Run test from same region

**Fix:**
- Increase connection pool: change `max: 25` to `max: 50` in database.server.ts
- Scale up application resources
- Reduce concurrent users in test

### High Latency

**Check:**
1. Database query performance: Run `EXPLAIN ANALYZE` on slow queries
2. Application logs for errors
3. Network latency to database

**Fix:**
- Add database indexes
- Optimize slow endpoints
- Increase database compute resources
- Use connection pooling (already enabled)

### Connection Pool Exhaustion

**Symptoms:**
- Errors: "unable to acquire connection"
- Error rate suddenly increases mid-test

**Fix:**
1. Increase pool size: `max: 50` or higher
2. Reduce request concurrency
3. Check for connection leaks in application code

---

## Running Tests in CI/CD

**GitHub Actions example:**

```yaml
name: Load Test
on: [workflow_dispatch]
jobs:
  load-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: grafana/setup-k6-action@v1
      - run: k6 run scripts/load-test.k6.js
```

**GitLab CI example:**

```yaml
load-test:
  image: grafana/k6:latest
  script:
    - k6 run scripts/load-test.k6.js
  only:
    - manual
```

---

## Expected Results

### Baseline (50 concurrent users, 5 minutes)

```
     iterations............ 2,500 ✓
     requests............. 10,000 ✓
     data_received........ 50 MB ✓
     data_sent............ 25 MB ✓
     
     http_req_duration.. avg=250ms p(95)=450ms p(99)=950ms
     http_req_failed.... 0.12%
     connection_errors.. 0
```

### After optimization

```
     iterations............ 2,500 ✓
     requests............. 10,000 ✓
     
     http_req_duration.. avg=180ms p(95)=320ms p(99)=680ms
     http_req_failed.... 0.02%
     connection_errors.. 0
```

---

## Next Steps

1. ✅ Install k6
2. ✅ Run baseline test
3. ✅ Analyze results
4. ✅ Optimize if needed
5. ✅ Document performance characteristics
6. ✅ Set up recurring load tests (weekly/monthly)

---

## Resources

- [k6 Documentation](https://k6.io/docs/)
- [k6 Best Practices](https://k6.io/docs/get-started/best-practices/)
- [Script API Reference](https://k6.io/docs/javascript-api/)
- [Results Output](https://k6.io/docs/results/output-modules/)
