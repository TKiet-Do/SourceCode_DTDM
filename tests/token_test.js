const assert = require('assert');
const { generateSecret, createToken, verifyToken, getCurrentSlot } = require('../src/services/qrService');
const { createFaceToken, verifyFaceToken, createScanToken, verifyScanToken } = require('../src/services/securityService');

function runTokenTests() {
  const T = 15;
  const start = Date.now() - 600000;
  const session = { _id: '665f1c2a9b1e4a0012345678', secret: generateSecret(), startedAt: new Date(start) };
  const now = Date.now();
  const cur = getCurrentSlot(T, start, now);
  const res = {};

  function run(name, n, fn) {
    let ok = 0;
    for (let i = 0; i < n; i++) {
      if (fn(i)) ok++;
    }
    assert.strictEqual(ok, n, `${name} failed: ${ok}/${n}`);
    res[name] = { n, ok };
  }

  run('valid_current', 1000, () => verifyToken(createToken(session._id, session.secret, cur), session, T, now).valid);
  run('valid_prev', 1000, () => verifyToken(createToken(session._id, session.secret, cur - 1), session, T, now).valid);
  run('expired_reject', 1000, (i) => !verifyToken(createToken(session._id, session.secret, Math.max(0, cur - 2 - (i % 38))), session, T, now).valid);
  run('future_reject', 1000, (i) => !verifyToken(createToken(session._id, session.secret, cur + 1 + (i % 10)), session, T, now).valid);
  run('tamper_sig_reject', 1000, (i) => {
    const t = createToken(session._id, session.secret, cur);
    const [p, s] = t.split('.');
    const k = i % s.length;
    const c = s[k] === 'A' ? 'B' : 'A';
    return !verifyToken(`${p}.${s.slice(0, k)}${c}${s.slice(k + 1)}`, session, T, now).valid;
  });
  run('wrong_key_reject', 1000, () => !verifyToken(createToken(session._id, generateSecret(), cur), session, T, now).valid);
  run('slot_edit_reject', 1000, () => {
    const t = createToken(session._id, session.secret, cur - 5);
    const s = t.split('.')[1];
    const p = Buffer.from(`${session._id}.${cur}`, 'utf8').toString('base64url');
    return !verifyToken(`${p}.${s}`, session, T, now).valid;
  });
  run('other_session_reject', 1000, () => {
    const o = { _id: '665f1c2a9b1e4a00aaaaaaaa', secret: generateSecret(), startedAt: session.startedAt };
    return !verifyToken(createToken(o._id, o.secret, cur), session, T, now).valid;
  });

  const junk = ['', null, undefined, 'abc', 'a.b.c', '....', '%%%.%%%', `${Buffer.from('x.y').toString('base64url')}.zz`];
  run('malformed_reject', junk.length, (i) => !verifyToken(junk[i], session, T, now).valid);

  // Verify 10s proxy-forward case within the 15-30s acceptance window
  const slotStartNow = start + cur * T * 1000;
  const qrAtSlotStart = createToken(session._id, session.secret, cur);
  assert.strictEqual(verifyToken(qrAtSlotStart, session, T, slotStartNow + 10000).valid, true, '10s scan inside slot must be valid at QR layer');

  const acc = [];
  for (let off = 0; off <= 60; off++) {
    const t = createToken(session._id, session.secret, cur);
    acc.push(verifyToken(t, session, T, slotStartNow + off * 1000).valid);
  }
  const firstInvalid = acc.indexOf(false);
  assert.strictEqual(firstInvalid, 30, `Expected expiry at 30s from slot start, got ${firstInvalid}`);

  const dev = 'dev-12345678';
  const st = createScanToken(session._id, dev, session.secret, 'BLINK', now, 0);
  res.scan_valid = verifyScanToken(st, session._id, dev, session.secret, now + 89000).valid;
  res.scan_expired = !verifyScanToken(st, session._id, dev, session.secret, now + 91000).valid;
  res.scan_otherdevice = !verifyScanToken(st, session._id, 'dev-other-999', session.secret, now + 1000).valid;
  assert(res.scan_valid && res.scan_expired && res.scan_otherdevice, 'scanToken assertions failed');

  const ft = createFaceToken(session._id, dev, session.secret, now);
  res.face_valid = verifyFaceToken(ft, session._id, dev, session.secret, now + 179000).valid;
  res.face_expired = !verifyFaceToken(ft, session._id, dev, session.secret, now + 181000).valid;
  assert(res.face_valid && res.face_expired, 'faceVerifyToken assertions failed');

  const toks = [];
  for (let i = 0; i < 20000; i++) toks.push(createToken(session._id, session.secret, cur));
  const t0 = process.hrtime.bigint();
  let verified = 0;
  for (const t of toks) {
    if (verifyToken(t, session, T, now).valid) verified++;
  }
  const t1 = process.hrtime.bigint();
  const perUs = Number(t1 - t0) / 1000 / toks.length;
  assert.strictEqual(verified, 20000);

  return {
    res,
    firstInvalidOffsetSec: firstInvalid,
    verifyMicrosPerToken: perUs.toFixed(1),
    verified,
    tokenLen: createToken(session._id, session.secret, cur).length,
    secretBytes: Buffer.from(session.secret, 'hex').length,
    node: process.version
  };
}

if (require.main === module) {
  const out = runTokenTests();
  console.log(JSON.stringify(out, null, 2));
}

module.exports = { runTokenTests };
