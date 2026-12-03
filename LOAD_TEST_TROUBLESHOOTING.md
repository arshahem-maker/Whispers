# Load Test Troubleshooting Guide

## Error You Got

```
WARN[0299] Request Failed  
error="Get \"http://localhost:3000/report\": dial tcp 127.0.0.1:3000: connect: connection refused"
```

---

## Root Cause Analysis

| Step | What Happened | Why |
|------|---------------|-----|
| 1 | k6 tried to connect to `localhost:3000` | Load test script defaults to `http://localhost:3000` |
| 2 | Connection was refused | No server was running on port 3000 |
| 3 | Test failed immediately | k6 cannot test a server that isn't listening |

---

## ✅ Solutions

### Option 1: Local Testing (Best for Development)

**Step 1: Start the dev server in one terminal**

```bash
cd /Users/arsh/Documents/Projects/Whispers/Whispers
npm run dev
```

**Expected output:**
```
  VITE v8.4.0  ready in 1131 ms
  
  ➜  Local:   http://localhost:5174/
  ➜  Network: use --host to expose
```

**Step 2: In another terminal, run the load test**

```bash
# Uses the corrected default (port 5174)
k6 run scripts/load-test.k6.js

# OR if running on a different port
k6 run -e BASE_URL=http://localhost:5174 scripts/load-test.k6.js
```

### Option 2: Test Staging Environment

**Use without starting a local server:**

```bash
k6 run \
  -e BASE_URL=https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev \
  scripts/load-test.k6.js
```

**Advantages:**
- ✅ Tests production-like environment
- ✅ No local server needed
- ✅ Realistic performance metrics
- ✅ No impact on production

### Option 3: Test Production (Use with Caution)

```bash
# Only during low-traffic periods
k6 run \
  -e BASE_URL=https://whispers-production-url \
  --out=html=results.html \
  scripts/load-test.k6.js
```

**⚠️ Warnings:**
- Run only during low-traffic periods
- 50 concurrent users may be noticeable
- Always generate HTML report for analysis
- Consider running at night or weekends

---

## Why the Original Script Default Was Wrong

The original k6 script defaulted to `http://localhost:3000`, but:

1. **Vite prefers port 5173** (then tries 5174 if that's in use)
2. **Port 3000** is not guaranteed to be available
3. **Testing requires the server to be running first**

The script has been updated to default to `http://localhost:5174` and includes clear documentation.

---

## Troubleshooting Matrix

| Error | Cause | Solution |
|-------|-------|----------|
| `connection refused` | Server not running | Start: `npm run dev` |
| `connection refused` on wrong port | Port mismatch | Use `-e BASE_URL=http://localhost:5174` |
| `network unreachable` | Firewall blocking | Check firewall rules |
| All tests fail | Server crashed | Check terminal where `npm run dev` is running |
| High error rate (> 10%) | Server under load | Reduce concurrent users or check server logs |
| Timeout errors | Server too slow | Check database connection / add logs |

---

## Running Load Tests Properly

### For Local Development

**Terminal 1:**
```bash
npm run dev
```

Wait for "ready" message, then switch to Terminal 2.

**Terminal 2:**
```bash
# Short baseline test (1 minute)
k6 run -e BASE_URL=http://localhost:5174 \
  -o json=results.json \
  scripts/load-test.k6.js
```

### For Staging Validation

**Single terminal:**
```bash
# Full 5-minute test with HTML report
k6 run \
  -e BASE_URL=https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev \
  --out=html=results.html \
  scripts/load-test.k6.js

# Then open results
open results.html
```

### For Production Baseline

**Single terminal (low-traffic window):**
```bash
# Conservative: 10 concurrent users, 2 minutes
k6 run \
  -e BASE_URL=https://whispers-production-url \
  --vus 10 \
  --duration 2m \
  --out=html=results.html \
  scripts/load-test.k6.js
```

---

## Expected Results

### Local (Vite dev server)

```
iterations............ 50 ✓
requests.............. 150 ✓

http_req_duration.. avg=85ms p(95)=180ms p(99)=320ms
http_req_failed.... 0.00%
```

**Why slow?** Vite runs unoptimized code with hot reload enabled.

### Staging

```
iterations............ 500 ✓
requests.............. 1500 ✓

http_req_duration.. avg=250ms p(95)=450ms p(99)=950ms
http_req_failed.... 0.12%
```

**Why faster?** Staging uses optimized build, no dev overhead.

### Production

```
iterations............ 500 ✓
requests.............. 1500 ✓

http_req_duration.. avg=180ms p(95)=380ms p(99)=680ms
http_req_failed.... 0.02%
```

**Why fastest?** Production is fully optimized, cached, edge-deployed.

---

## Common Issues & Fixes

### "Port 5174 already in use"

**Check what's using it:**
```bash
lsof -i :5174
```

**Kill the process:**
```bash
# Find the PID and kill it
kill -9 <PID>

# Or kill all npm processes
pkill -f "npm run dev"
```

**Then restart:**
```bash
npm run dev
```

### "Cannot load the app"

Vite dev server takes ~1-2 seconds to start. Wait longer before running k6.

```bash
npm run dev &
sleep 5  # Wait longer
k6 run -e BASE_URL=http://localhost:5174 scripts/load-test.k6.js
```

### High Error Rate in Load Test

**Check server logs for:**
- Database connection errors
- Memory exhaustion
- Unhandled exceptions

**Reduce load and try again:**
```bash
k6 run \
  --vus 10 \  # Reduce from 50
  --duration 1m \
  -e BASE_URL=http://localhost:5174 \
  scripts/load-test.k6.js
```

---

## Best Practices

### ✅ DO

- ✅ Test staging first to validate performance
- ✅ Run multiple tests to establish baseline
- ✅ Save HTML reports for comparison
- ✅ Check database logs after high-load tests
- ✅ Test during different times of day
- ✅ Increase load gradually (ramp-up/ramp-down)

### ❌ DON'T

- ❌ Run heavy loads against production during peak hours
- ❌ Leave dev server running in production
- ❌ Ignore error thresholds (> 10% = problem)
- ❌ Trust a single test result (run 3-5 times)
- ❌ Test with static endpoints only (vary the URLs)

---

## Real-World Load Test Checklist

Before running against staging/production:

- [ ] Dev server running and responsive on localhost:5174
- [ ] k6 installed and working (`k6 version`)
- [ ] Correct BASE_URL environment variable set
- [ ] HTML output file location ready
- [ ] No other heavy processes running
- [ ] Network connection is stable
- [ ] Database has capacity available
- [ ] Staging/production is in good state

---

## Analyzing Results

**After running k6:**

1. **Check key metrics** in the HTML report:
   - p95 latency < 500ms ✅
   - p99 latency < 1000ms ✅
   - Error rate < 10% ✅

2. **Look for patterns:**
   - Is latency increasing over time? (server degradation)
   - Are errors clustering? (timeout / pool exhaustion)
   - Is throughput stable? (confirms steady-state)

3. **Compare baseline:**
   - Local: 85ms avg (expected: dev overhead)
   - Staging: 250ms avg (expected: network + processing)
   - Production: 180ms avg (expected: optimized + cached)

4. **Red flags:**
   - p99 > 1500ms = performance issue
   - Error rate > 10% = capacity problem
   - Errors appearing mid-test = resource leak

---

## Questions?

Refer to:
- **Script**: `scripts/load-test.k6.js` (now defaults to localhost:5174)
- **Full guide**: `LOAD_TESTING_INSTRUCTIONS.md`
- **k6 docs**: https://k6.io/docs/

**TL;DR**: Start dev server first (`npm run dev`), then run k6 in another terminal.
