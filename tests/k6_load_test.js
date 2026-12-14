/**
 * Reproducible Grafana k6 load test script (1,000 scans in 60 seconds, Level 1).
 *
 * Important environment notes:
 * - Each VU clears its cookie jar per iteration and passes a unique deviceId + X-Forwarded-For
 *   so simulated students represent independent devices/IPs rather than one student repeating.
 * - On Vercel production, the edge proxy overwrites X-Forwarded-For with the caller's real IP.
 *   To benchmark 1,000 requests from a single load-generator machine against a local or staging
 *   server without hitting ipBurstLimiter (300/5m/IP), either raise SUBMIT_RATE_LIMIT_IP_MAX or
 *   set DISABLE_SUBMIT_RATE_LIMIT=true (non-production only) and record that setting in Table 3.4.
 * - QR_HELPER_URL should serve the latest valid QR token for an open Level-1 session (10 min)
 *   refreshed every <=10s so scans after second 30 do not fail with expired slot errors.
 */
import http from 'k6/http';
import { check } from 'k6';
import { Counter, Trend } from 'k6/metrics';

export const options = {
  scenarios: {
    attendance_1000_in_60s: {
      executor: 'constant-arrival-rate',
      rate: 1000,
      timeUnit: '60s',
      duration: '60s',
      preAllocatedVUs: 40,
      maxVUs: 200,
    },
  },
};

const status201 = new Counter('att_status_201');
const status409 = new Counter('att_status_409');
const status429 = new Counter('att_status_429');
const statusOther = new Counter('att_status_other');
const submitDuration = new Trend('att_submit_duration_ms', true);

const BASE_URL = __ENV.BASE_URL || 'http://localhost:4000';
const QR_HELPER_URL = __ENV.QR_HELPER_URL || '';
const STATIC_QR_TOKEN = __ENV.QR_TOKEN || '';
const RUN_PREFIX = __ENV.RUN_PREFIX || '2324';

export default function () {
  const jar = http.cookieJar();
  jar.clear(BASE_URL);

  const ip = `10.${(__VU % 200) + 1}.${Math.floor(__ITER / 200) % 250}.${(__ITER % 250) + 1}`;
  const seq = ((__VU * 100000) + __ITER) % 1000000000;
  const mssv = `${RUN_PREFIX}${String(seq).padStart(9, '0')}`;
  const deviceId = `k6-${RUN_PREFIX}-${__VU}-${__ITER}`;

  const qrToken = QR_HELPER_URL ? http.get(QR_HELPER_URL).body.trim() : STATIC_QR_TOKEN;
  const infoRes = http.get(`${BASE_URL}/api/attendance/info?t=${encodeURIComponent(qrToken)}`, {
    headers: { 'X-Forwarded-For': ip },
  });

  if (infoRes.status !== 200) {
    if (infoRes.status === 429) status429.add(1);
    else statusOther.add(1);
    return;
  }

  let scanToken = '';
  try {
    scanToken = infoRes.json('scanToken') || '';
  } catch {
    statusOther.add(1);
    return;
  }

  const submitRes = http.post(
    `${BASE_URL}/api/attendance/submit`,
    JSON.stringify({
      token: qrToken,
      scanToken,
      email: `${mssv}@student.tdmu.edu.vn`,
      name: `Sinh Vien ${mssv}`,
      mssv,
      deviceId,
      screenRes: '390x844',
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': ip,
      },
    }
  );

  submitDuration.add(submitRes.timings.duration);

  if (submitRes.status === 201) status201.add(1);
  else if (submitRes.status === 409) status409.add(1);
  else if (submitRes.status === 429) status429.add(1);
  else statusOther.add(1);

  check(submitRes, {
    'submit succeeded (201)': (r) => r.status === 201,
  });
}
