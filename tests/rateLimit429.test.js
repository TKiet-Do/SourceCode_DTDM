const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

function createMockDb() {
  const stores = {
    system_settings: [{ _id: 'global', maintenanceMode: false, announcement: '' }],
    users: [
      {
        _id: 'u-lecturer-1',
        email: 'gv@tdmu.edu.vn',
        name: 'Giang Vien Test',
        role: 'lecturer',
        permission: 'edit',
        disabled: false
      }
    ],
    password_resets: [
      {
        email: 'gv@tdmu.edu.vn',
        otpHash: '0'.repeat(64),
        lastSentAt: new Date(Date.now() - 10 * 1000),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 0
      },
      {
        email: 'gv-attempts@tdmu.edu.vn',
        otpHash: '0'.repeat(64),
        lastSentAt: new Date(Date.now() - 120 * 1000),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 4
      }
    ]
  };

  function getRows(name) {
    if (!stores[name]) stores[name] = [];
    return stores[name];
  }

  function matches(doc, query) {
    return Object.entries(query || {}).every(([k, v]) => doc[k] === v);
  }

  return {
    collection(name) {
      const rows = getRows(name);
      return {
        async findOne(query) {
          return rows.find(doc => matches(doc, query)) || null;
        },
        async deleteOne(query) {
          const idx = rows.findIndex(doc => matches(doc, query));
          if (idx >= 0) {
            rows.splice(idx, 1);
            return { deletedCount: 1 };
          }
          return { deletedCount: 0 };
        },
        async updateOne(query, update) {
          const doc = rows.find(item => matches(item, query));
          if (!doc) return { matchedCount: 0, modifiedCount: 0 };
          if (update && update.$set) Object.assign(doc, update.$set);
          if (update && update.$inc) {
            for (const [k, delta] of Object.entries(update.$inc)) {
              doc[k] = (doc[k] || 0) + delta;
            }
          }
          return { matchedCount: 1, modifiedCount: 1 };
        },
        async insertOne(doc) {
          rows.push(doc);
          return { insertedId: doc._id || `mock-${rows.length}` };
        }
      };
    }
  };
}

function postJson(port, path, payload, forwardedIp) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload || {});
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          'X-Forwarded-For': forwardedIp
        }
      },
      res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch {}
          resolve({ status: res.statusCode, headers: res.headers, body: json, raw });
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

let server;
let port;

test.before(async () => {
  globalThis._tdmuMongo = {
    client: null,
    database: createMockDb(),
    connectPromise: null,
    indexesCreated: true
  };
  const app = require('../src/app');
  await new Promise(resolve => {
    server = app.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise(resolve => server.close(resolve));
  }
});

test('submitLimiter returns HTTP 429 after 30 requests per IP on POST /api/attendance/submit', async () => {
  const ip = '198.51.100.10';
  for (let i = 1; i <= 30; i++) {
    const res = await postJson(port, '/api/attendance/submit', {}, ip);
    assert.equal(res.status, 400, `Request #${i} within limit should not be rate-limited`);
  }

  const blocked = await postJson(port, '/api/attendance/submit', {}, ip);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body && blocked.body.message, 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ít phút.');

  const otherIpRes = await postJson(port, '/api/attendance/submit', {}, '198.51.100.11');
  assert.equal(otherIpRes.status, 400, 'Rate limit should be isolated per client IP');
});

test('authLimiter returns HTTP 429 after 30 requests per IP on POST /api/auth/login', async () => {
  const ip = '198.51.100.20';
  for (let i = 1; i <= 30; i++) {
    const res = await postJson(port, '/api/auth/login', {}, ip);
    assert.equal(res.status, 400, `Login request #${i} within limit should return 400`);
  }

  const blocked = await postJson(port, '/api/auth/login', {}, ip);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body && blocked.body.message, 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau 15 phút.');
});

test('otpLimiter returns HTTP 429 after 12 requests per IP on POST /api/auth/forgot-password', async () => {
  const ip = '198.51.100.30';
  for (let i = 1; i <= 12; i++) {
    const res = await postJson(port, '/api/auth/forgot-password', {}, ip);
    assert.equal(res.status, 400, `OTP request #${i} within limit should return 400`);
  }

  const blocked = await postJson(port, '/api/auth/forgot-password', {}, ip);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body && blocked.body.message, 'Bạn đã gửi quá nhiều yêu cầu OTP. Vui lòng thử lại sau 15 phút.');
});

test('forgot-password returns HTTP 429 during 60-second OTP resend cooldown', async () => {
  const res = await postJson(
    port,
    '/api/auth/forgot-password',
    { email: 'gv@tdmu.edu.vn' },
    '198.51.100.40'
  );
  assert.equal(res.status, 429);
  assert.ok(Number.isFinite(res.body && res.body.retryAfterSeconds) && res.body.retryAfterSeconds > 0);
});

test('verify-otp returns HTTP 429 after 5 failed OTP attempts', async () => {
  const res = await postJson(
    port,
    '/api/auth/verify-otp',
    { email: 'gv-attempts@tdmu.edu.vn', otp: '123456' },
    '198.51.100.50'
  );
  assert.equal(res.status, 429);
  assert.equal(res.body && res.body.message, 'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã mới.');
});
