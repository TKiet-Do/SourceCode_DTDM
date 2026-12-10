const test = require('node:test');
const assert = require('node:assert/strict');
const {
  generateSecret,
  getCurrentSlot,
  createToken,
  verifyToken
} = require('./src/services/qrService');
const {
  createScanToken,
  verifyScanToken,
  createFaceToken,
  verifyFaceToken
} = require('./src/services/securityService');

const INTERVAL_SEC = 15;
const ITERATIONS = 1000;

function makeSession(id = '675800000000000000000001', startedAtMs = 1700000000000) {
  return {
    _id: id,
    secret: generateSecret(),
    startedAt: new Date(startedAtMs)
  };
}

test('QR token at current slot is accepted across 1,000 iterations (slotLag = 0)', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000 + i * 1000;
    const session = makeSession(`67580000000000000000${String(i).padStart(4, '0')}`, startedAtMs);
    const slot = 1 + (i % 20);
    const nowMs = startedAtMs + slot * INTERVAL_SEC * 1000 + 3000;
    const token = createToken(session._id, session.secret, slot);
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, true);
    assert.equal(res.slot, slot);
    assert.equal(res.slotLag, 0);
  }
});

test('QR token at previous slot (current - 1) is accepted across 1,000 iterations (slotLag = 1)', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000 + i * 1000;
    const session = makeSession(`67580000000000000001${String(i).padStart(4, '0')}`, startedAtMs);
    const currentSlot = 2 + (i % 20);
    const prevSlot = currentSlot - 1;
    const nowMs = startedAtMs + currentSlot * INTERVAL_SEC * 1000 + 2000;
    const token = createToken(session._id, session.secret, prevSlot);
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, true);
    assert.equal(res.slot, prevSlot);
    assert.equal(res.slotLag, 1);
  }
});

test('QR token expired by 2 to 39 slots is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const session = makeSession('675800000000000000000002', startedAtMs);
    const currentSlot = 45 + (i % 15);
    const lag = 2 + (i % 38); // 2..39 slots behind
    const oldSlot = currentSlot - lag;
    const nowMs = startedAtMs + currentSlot * INTERVAL_SEC * 1000 + 5000;
    const token = createToken(session._id, session.secret, oldSlot);
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('QR token from future slot is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const session = makeSession('675800000000000000000003', startedAtMs);
    const currentSlot = i % 20;
    const futureSlot = currentSlot + 1 + (i % 5);
    const nowMs = startedAtMs + currentSlot * INTERVAL_SEC * 1000 + 5000;
    const token = createToken(session._id, session.secret, futureSlot);
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('QR token with 1 modified character in HMAC signature is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const session = makeSession('675800000000000000000004', startedAtMs);
    const slot = i % 20;
    const nowMs = startedAtMs + slot * INTERVAL_SEC * 1000 + 1000;
    const token = createToken(session._id, session.secret, slot);
    const [encoded, sig] = token.split('.');
    const pos = i % sig.length;
    const replacement = sig[pos] === 'A' ? 'B' : 'A';
    const tamperedSig = sig.slice(0, pos) + replacement + sig.slice(pos + 1);
    const res = verifyToken(`${encoded}.${tamperedSig}`, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('QR token signed with another secret is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const session = makeSession('675800000000000000000005', startedAtMs);
    const wrongSecret = generateSecret();
    const slot = i % 20;
    const nowMs = startedAtMs + slot * INTERVAL_SEC * 1000 + 1000;
    const token = createToken(session._id, wrongSecret, slot);
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('QR token with modified slot index and original signature is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const session = makeSession('675800000000000000000006', startedAtMs);
    const slot = i % 20;
    const nowMs = startedAtMs + (slot + 1) * INTERVAL_SEC * 1000 + 1000;
    const token = createToken(session._id, session.secret, slot);
    const [, sig] = token.split('.');
    const forgedEncoded = Buffer.from(`${session._id}.${slot + 1}`, 'utf8').toString('base64url');
    const res = verifyToken(`${forgedEncoded}.${sig}`, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('QR token belonging to a different session is rejected across 1,000 iterations', () => {
  for (let i = 0; i < ITERATIONS; i++) {
    const startedAtMs = 1700000000000;
    const sessionA = makeSession('675800000000000000000007', startedAtMs);
    const sessionB = makeSession('675800000000000000000008', startedAtMs);
    const slot = i % 20;
    const nowMs = startedAtMs + slot * INTERVAL_SEC * 1000 + 1000;
    const tokenA = createToken(sessionA._id, sessionA.secret, slot);
    const res = verifyToken(tokenA, sessionB, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('Malformed and garbage QR token inputs (8 cases) are all rejected', () => {
  const session = makeSession('675800000000000000000009', 1700000000000);
  const nowMs = 1700000005000;
  const garbageInputs = [
    '',
    null,
    undefined,
    'not-a-token',
    'a.b.c',
    '###.sig',
    `${Buffer.from('no_dot_payload', 'utf8').toString('base64url')}.fakesig`,
    `${Buffer.from(`${session._id}.not_a_number`, 'utf8').toString('base64url')}.fakesig`
  ];
  assert.equal(garbageInputs.length, 8);
  for (const input of garbageInputs) {
    const res = verifyToken(input, session, INTERVAL_SEC, nowMs);
    assert.equal(res.valid, false);
  }
});

test('Time boundary check: slot 0 token stays valid through 29s and expires at 30s (2T)', () => {
  const startedAtMs = 1700000000000;
  const session = makeSession('675800000000000000000010', startedAtMs);
  const token = createToken(session._id, session.secret, 0);

  let firstInvalidOffsetSec = null;
  for (let sec = 0; sec <= 35; sec++) {
    const nowMs = startedAtMs + sec * 1000;
    const res = verifyToken(token, session, INTERVAL_SEC, nowMs);
    if (sec < 30) {
      assert.equal(res.valid, true, `Expected token to be valid at offset ${sec}s`);
    } else if (firstInvalidOffsetSec === null && !res.valid) {
      firstInvalidOffsetSec = sec;
    }
  }
  assert.equal(firstInvalidOffsetSec, 30);
  assert.equal(getCurrentSlot(INTERVAL_SEC, startedAtMs, startedAtMs + 30000), 2);
});

test('scanToken checks: valid within 90s, rejected after 90s, rejected for wrong device', () => {
  const sessionId = '675800000000000000000011';
  const deviceA = 'device-aaa';
  const deviceB = 'device-bbb';
  const secret = generateSecret();
  const issuedAtMs = 1700000000000;
  const scanToken = createScanToken(sessionId, deviceA, secret, 'BLINK', issuedAtMs, 1);

  const validRes = verifyScanToken(scanToken, sessionId, deviceA, secret, issuedAtMs + 89000);
  assert.equal(validRes.valid, true);
  assert.equal(validRes.challengeCode, 'BLINK');
  assert.equal(validRes.slotLag, 1);

  const expiredRes = verifyScanToken(scanToken, sessionId, deviceA, secret, issuedAtMs + 90001);
  assert.equal(expiredRes.valid, false);

  const wrongDeviceRes = verifyScanToken(scanToken, sessionId, deviceB, secret, issuedAtMs + 10000);
  assert.equal(wrongDeviceRes.valid, false);
});

test('faceVerifyToken checks: valid within 3 minutes and rejected after 3 minutes', () => {
  const sessionId = '675800000000000000000012';
  const deviceId = 'device-face-1';
  const secret = generateSecret();
  const issuedAtMs = 1700000000000;
  const faceToken = createFaceToken(sessionId, deviceId, secret, issuedAtMs);

  const validRes = verifyFaceToken(faceToken, sessionId, deviceId, secret, issuedAtMs + 179000);
  assert.equal(validRes.valid, true);

  const expiredRes = verifyFaceToken(faceToken, sessionId, deviceId, secret, issuedAtMs + 180001);
  assert.equal(expiredRes.valid, false);
});
