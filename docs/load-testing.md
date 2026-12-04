# Load testing

`scripts/load-test.k6.js` requests the home page and the report page in a ramp to 50 virtual users over about 5 minutes. Thresholds: p95 under 500 ms, p99 under 1000 ms, failure rate under 10%.

## Run it

Against staging (the default for approved runs):

```bash
k6 run -e BASE_URL=https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev scripts/load-test.k6.js
```

Locally: k6 resolves `localhost` to IPv4 only, and Vite on macOS may listen on IPv6 only. Use 127.0.0.1 explicitly:

```bash
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
k6 run scripts/load-test.k6.js   # defaults to http://127.0.0.1:5173
```

Production is not a default target. Run it there only with the owner's approval for that window.

## Results

| Date | Target | VUs | Duration | Iterations | p95 | p99 | Failure rate | Notes |
|---|---|---|---|---|---|---|---|---|
| 2026-12-04 | staging preview | 5 | 30 s | 74 | 91 ms | not recorded | 0.00% | smoke run |
| 2026-12-04 | staging preview | 10 to 50 | 5 min | 4,118 | 103.55 ms | 197.6 ms | 0.00% (0 of 8,236 requests) | 11 of 16,472 checks missed the 1 s load-time target; one request took 7.72 s |

Summary file for the full run: `scratchpad` in the session that produced it (not committed). Each run should replace this table's row with the k6 summary values.
