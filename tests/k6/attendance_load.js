import http from 'k6/http';
import crypto from 'k6/crypto';
import encoding from 'k6/encoding';
import exec from 'k6/execution';
import { check } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:4000').replace(/\/+$/, '');
const QR_TOKEN = __ENV.QR_TOKEN || '';
const SESSION_ID = __ENV.SESSION_ID || '';
const SESSION_SECRET = __ENV.SESSION_SECRET || '';
const SESSION_STARTED_AT_MS = Number(__ENV.SESSION_STARTED_AT_MS || 0);
const QR_INTERVAL_SECONDS = Number(__ENV.QR_INTERVAL_SECONDS || 15);
const SIMULATE_UNIQUE_IP = __ENV.SIMULATE_UNIQUE_IP === 'true';

const createdCount = new Counter('attendance_201_created');
const duplicateCount = new Counter('attendance_409_duplicate');
const rateLimitedCount = new Counter('attendance_429_ratelimited');
const otherErrorCount = new Counter('attendance_other_errors');
const submitDurationMs = new Trend('attendance_submit_duration_ms', true);

export const options = {
  scenarios: {
    classroom_burst: {
      executor: 'constant-arrival-rate',
      rate: Number(__ENV.TARGET_REQUESTS || 1000),
      timeUnit: __ENV.DURATION || '60s',
      duration: __ENV.DURATION || '60s',
      preAllocatedVUs: Number(__ENV.PRE_ALLOCATED_VUS || 30),
      maxVUs: Number(__ENV.MAX_VUS || 120)
    }
  },
  thresholds: {
    http_req_failed: ['rate<0.05']
  }
};

function buildDynamicQrToken() {
  if (QR_TOKEN) return QR_TOKEN;
  if (!SESSION_ID || !SESSION_SECRET) {
    throw new Error('Provide either QR_TOKEN or (SESSION_ID + SESSION_SECRET) via -e flags.');
  }
  const nowMs = Date.now();
  const slot = SESSION_STARTED_AT_MS > 0
    ? Math.max(0, Math.floor((nowMs - SESSION_STARTED_AT_MS) / 1000 / QR_INTERVAL_SECONDS))
    : Math.floor(nowMs / 1000 / QR_INTERVAL_SECONDS);
  const payload = `${SESSION_ID}.${slot}`;
  const encoded = encoding.b64encode(payload, 'rawurl');
  const sig = crypto.hmac('sha256', SESSION_SECRET, payload, 'base64rawurl');
  return `${encoded}.${sig}`;
}

function buildSimulatedIp(iter) {
  const third = Math.floor(iter / 250) % 250;
  const fourth = (iter % 250) + 1;
  return `198.51.${third}.${fourth}`;
}

export default function () {
  const iter = exec.scenario.iterationInTest;
  const token = buildDynamicQrToken();
  const mssv = `232480${String(1000000 + iter).slice(-7)}`;
  const deviceId = `k6-device-${iter}-${Date.now()}`;
  const headers = {
    Cookie: `tdmu_device=${deviceId}`
  };
  if (SIMULATE_UNIQUE_IP) {
    headers['X-Forwarded-For'] = buildSimulatedIp(iter);
  }

  const infoRes = http.get(`${BASE_URL}/api/attendance/info?t=${encodeURIComponent(token)}`, {
    headers,
    tags: { step: 'info' }
  });

  const infoOk = check(infoRes, {
    'GET /api/attendance/info returns 200': r => r.status === 200
  });

  if (!infoOk) {
    otherErrorCount.add(1);
    return;
  }

  let scanToken = '';
  try {
    scanToken = JSON.parse(infoRes.body).scanToken || '';
  } catch {
    otherErrorCount.add(1);
    return;
  }

  const submitPayload = JSON.stringify({
    token,
    scanToken,
    deviceId,
    name: `Sinh vien K6 ${iter}`,
    mssv,
    email: `${mssv}@student.tdmu.edu.vn`,
    screenRes: '390x844'
  });

  const submitRes = http.post(`${BASE_URL}/api/attendance/submit`, submitPayload, {
    headers: {
      ...headers,
      'Content-Type': 'application/json'
    },
    tags: { step: 'submit' }
  });

  submitDurationMs.add(submitRes.timings.duration);

  if (submitRes.status === 201) {
    createdCount.add(1);
  } else if (submitRes.status === 409) {
    duplicateCount.add(1);
  } else if (submitRes.status === 429) {
    rateLimitedCount.add(1);
  } else {
    otherErrorCount.add(1);
  }

  check(submitRes, {
    'POST /api/attendance/submit returns 201': r => r.status === 201
  });
}
