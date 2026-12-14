const assert = require('assert');
const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');
const attendanceRoutes = require('../src/routes/attendanceRoutes');
const { evaluateAttendanceRisk } = require('../src/services/riskService');

async function runRateLimitAndRiskTests() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());
  app.use(cookieParser());

  // Mount exact rate-limiter middlewares exported from attendanceRoutes without requiring live DB
  app.post(
    '/test-submit',
    attendanceRoutes.ipBurstLimiter,
    attendanceRoutes.deviceSubmitLimiter,
    (req, res) => res.status(200).json({ ok: true })
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Classroom scenario (Question 4): 60 distinct students sharing 1 campus Wi-Fi NAT public IP
    const schoolNatIp = '203.113.152.10';
    let passed60 = 0;
    for (let i = 1; i <= 60; i++) {
      const res = await fetch(`${baseUrl}/test-submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': schoolNatIp,
          Cookie: `tdmu_device=student-device-${String(i).padStart(4, '0')}`
        },
        body: JSON.stringify({ deviceId: `student-device-${String(i).padStart(4, '0')}` })
      });
      if (res.status === 200) passed60++;
    }
    assert.strictEqual(passed60, 60, `Expected all 60 students behind campus NAT IP to pass rate limit, got ${passed60}/60`);

    // 2. Single-device spam scenario: 1 device sending 18 requests from same IP -> 15 pass, 3 rejected with 429
    const spamIp = '203.113.152.99';
    const spamDev = 'spammer-device-9999';
    const statuses = [];
    for (let i = 1; i <= 18; i++) {
      const res = await fetch(`${baseUrl}/test-submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': spamIp,
          Cookie: `tdmu_device=${spamDev}`
        },
        body: JSON.stringify({ deviceId: spamDev })
      });
      statuses.push(res.status);
    }
    const okCount = statuses.filter((s) => s === 200).length;
    const blockedCount = statuses.filter((s) => s === 429).length;
    assert.strictEqual(okCount, 15, `Expected 15 allowed per device, got ${okCount}`);
    assert.strictEqual(blockedCount, 3, `Expected 3 blocked (429) per device, got ${blockedCount}`);

    // 3. Risk scoring sanity checks (matches Bảng 2.9 weights)
    const mockDb = {
      collection() {
        return {
          find() {
            return {
              limit() {
                return {
                  async toArray() {
                    return [];
                  }
                };
              }
            };
          }
        };
      }
    };
    const lowRisk = await evaluateAttendanceRisk({
      db: mockDb,
      session: { _id: 's1', geoFence: { enabled: true, radiusMeters: 100 } },
      clientIp: '192.168.1.5',
      userAgent: 'Mozilla/5.0 (iPhone)',
      screenRes: '390x844',
      fillDurationMs: 6500,
      distanceMeters: 20,
      qrSlotLag: 0
    });
    assert.strictEqual(lowRisk.riskScore, 0);
    assert.strictEqual(lowRisk.riskLevel, 'low');

    const highRisk = await evaluateAttendanceRisk({
      db: mockDb,
      session: { _id: 's1', geoFence: { enabled: true, radiusMeters: 100 } },
      clientIp: '192.168.1.5',
      userAgent: 'curl/8.0',
      screenRes: '',
      fillDurationMs: 500,
      distanceMeters: 90,
      qrSlotLag: 1
    });
    // 35 (<1.5s) + 40 (bot UA) + 10 (no screenRes) + 10 (slotLag) + 15 (GPS>80%) = 110 -> clamped to 100
    assert.strictEqual(highRisk.riskScore, 100);
    assert.strictEqual(highRisk.riskLevel, 'high');

    return {
      campusWifi60StudentsPassed: `${passed60}/60`,
      singleDeviceSpamAllowed: okCount,
      singleDeviceSpamBlocked429: blockedCount,
      riskLowScore: lowRisk.riskScore,
      riskHighScore: highRisk.riskScore
    };
  } finally {
    server.close();
  }
}

if (require.main === module) {
  runRateLimitAndRiskTests()
    .then((out) => console.log(JSON.stringify(out, null, 2)))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { runRateLimitAndRiskTests };
