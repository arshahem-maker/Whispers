/**
 * Load test for the public Whispers pages.
 *
 * Requests the home page and the report page, with a ramp to 50 virtual users
 * over about 5 minutes. Thresholds: p95 under 500 ms, p99 under 1000 ms, and a
 * failure rate under 10%.
 *
 * Run it against a URL you choose with BASE_URL:
 *   k6 run -e BASE_URL=https://<staging-preview-host> scripts/load-test.k6.js
 *
 * Local run: start Vite on IPv4 and a fixed port first, then point k6 at it.
 * k6 resolves "localhost" to IPv4 only, and Vite on macOS may listen on IPv6
 * only, so use 127.0.0.1 explicitly:
 *   npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
 *   k6 run scripts/load-test.k6.js        (defaults to http://127.0.0.1:5173)
 *
 * Do not run this against production unless the owner has approved it for that
 * window (see docs/load-testing.md).
 */

import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "1m", target: 10 },
    { duration: "2m", target: 50 },
    { duration: "1m", target: 50 },
    { duration: "1m", target: 10 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<500", "p(99)<1000"],
    http_req_failed: ["rate<0.1"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:5173";

export default function () {
  let res = http.get(`${BASE_URL}/`);
  check(res, {
    "home page status is 200": (r) => r.status === 200,
    "home page load time < 1s": (r) => r.timings.duration < 1000,
  });
  sleep(1);

  res = http.get(`${BASE_URL}/report`);
  check(res, {
    "report page status is 200": (r) => r.status === 200,
    "report page load time < 1s": (r) => r.timings.duration < 1000,
  });
  sleep(1);
}
