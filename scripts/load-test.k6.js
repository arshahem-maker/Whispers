/**
 * Load testing script for Whispers API
 * Run with: k6 run scripts/load-test.k6.js
 *
 * Test configuration:
 * - 10-50 concurrent users
 * - 5 minute duration
 * - Gradual ramp-up and ramp-down
 *
 * Requirements:
 * npm install -g k6
 * or
 * brew install k6
 *
 * Before running:
 * 1. Start dev server: npm run dev
 * 2. Run test: k6 run scripts/load-test.k6.js
 *
 * OR target staging/production:
 * k6 run -e BASE_URL=https://staging-url scripts/load-test.k6.js
 */

import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "1m", target: 10 }, // Ramp up to 10 users
    { duration: "2m", target: 50 }, // Ramp up to 50 users
    { duration: "1m", target: 50 }, // Stay at 50 users
    { duration: "1m", target: 10 }, // Ramp down to 10 users
  ],
  thresholds: {
    http_req_duration: ["p(95)<500", "p(99)<1000"], // 95% of requests under 500ms
    http_req_failed: ["rate<0.1"], // Error rate under 10%
  },
};

// Default to common Vite dev ports. Customize with: k6 run -e BASE_URL=http://localhost:5174 ...
const BASE_URL = __ENV.BASE_URL || "http://localhost:5174";

export default function () {
  // Test 1: Health check / home page
  let res = http.get(`${BASE_URL}/`);
  check(res, {
    "home page status is 200": (r) => r.status === 200,
    "home page load time < 1s": (r) => r.timings.duration < 1000,
  });
  sleep(1);

  // Test 2: Report submission (simulated - adjust endpoint as needed)
  res = http.get(`${BASE_URL}/report`);
  check(res, {
    "report page status is 200": (r) => r.status === 200,
    "report page load time < 1s": (r) => r.timings.duration < 1000,
  });
  sleep(1);

  // Test 3: Database connectivity check
  // This should be replaced with actual API endpoints
  res = http.get(`${BASE_URL}/api/health`);
  check(res, {
    "health check status is 200": (r) => r.status === 200,
  });
  sleep(1);
}

/**
 * Usage:
 *
 * # Prerequisites: start dev server in another terminal
 * npm run dev
 *
 * # Then run load test (uses default http://localhost:5174)
 * k6 run scripts/load-test.k6.js
 *
 * # Run against specific port (if dev server on different port)
 * k6 run -e BASE_URL=http://localhost:3000 scripts/load-test.k6.js
 *
 * # Run against staging
 * k6 run -e BASE_URL=https://staging-neon-whispers-neon-pilot.whispers-by-arsh.workers.dev scripts/load-test.k6.js
 *
 * # Run against production (use with caution - only during low traffic)
 * k6 run -e BASE_URL=https://whispers-production-url scripts/load-test.k6.js
 *
 * # Run with custom VU and duration
 * k6 run --vus 100 --duration 10m scripts/load-test.k6.js
 *
 * # Generate HTML report
 * k6 run --out=html=results.html scripts/load-test.k6.js
 *
 * # Troubleshooting:
 * - "connection refused": Dev server not running. Run: npm run dev
 * - Port 5174 in use: Check netstat or start dev server on another port
 * - High latency: Check if server is under load; reduce concurrent users
 */
