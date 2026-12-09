const crypto = require('crypto');
const ipaddr = require('ipaddr.js');
const { getLocalLanIp } = require('./qrService');

const FACE_TOKEN_TTL_MS = 3 * 60 * 1000;

function normalizeIpString(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let ip = raw.split(',')[0].trim();
  if (!ip) return '';
  if (ip === '::1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  try {
    const parsed = ipaddr.parse(ip);
    if (parsed.kind() === 'ipv6' && parsed.isIPv4MappedAddress()) {
      return parsed.toIPv4Address().toString();
    }
    return parsed.toString();
  } catch {
    return ip;
  }
}

function normalizeClientIp(req) {
  const xff = req.headers && req.headers['x-forwarded-for'];
  const raw = (typeof xff === 'string' && xff.trim()) ? xff : (req.ip || (req.socket && req.socket.remoteAddress) || '');
  return normalizeIpString(raw);
}

function getIpv4Subnet(ip) {
  try {
    const parsed = ipaddr.parse(ip);
    if (parsed.kind() !== 'ipv4') return null;
    const range = parsed.range();
    if (range !== 'private' && range !== 'loopback') return null;
    const parts = parsed.toString().split('.');
    return parts.slice(0, 3).join('.');
  } catch {
    return null;
  }
}

function captureLecturerNetwork(req) {
  const clientIp = normalizeClientIp(req);
  let subnet = getIpv4Subnet(clientIp);
  let effectiveIp = clientIp;
  if (clientIp === '127.0.0.1') {
    const lanIp = getLocalLanIp();
    if (lanIp) {
      effectiveIp = lanIp;
      subnet = getIpv4Subnet(lanIp);
    }
  }
  return { lecturerIp: effectiveIp || clientIp, lecturerSubnet: subnet };
}

function isSameWifiNetwork(req, session) {
  if (!session || (!session.lecturerIp && !session.lecturerSubnet)) return true;
  const clientIp = normalizeClientIp(req);
  if (!clientIp) return false;
  if (clientIp === session.lecturerIp) return true;
  if (clientIp === '127.0.0.1' && session.lecturerSubnet) {
    const lanIp = getLocalLanIp();
    if (lanIp && getIpv4Subnet(lanIp) === session.lecturerSubnet) return true;
  }
  const clientSubnet = getIpv4Subnet(clientIp);
  if (clientSubnet && session.lecturerSubnet && clientSubnet === session.lecturerSubnet) {
    return true;
  }
  return false;
}

function verifyMotionLiveness(frames, options = {}) {
  if (!Array.isArray(frames) || frames.length < 2) {
    const err = new Error('Cần ít nhất 2 khung hình chuyển động để xác thực khuôn mặt.');
    err.statusCode = 400;
    throw err;
  }
  const buffers = [];
  for (const raw of frames.slice(0, 3)) {
    if (typeof raw !== 'string') {
      const err = new Error('Dữ liệu ảnh không hợp lệ.');
      err.statusCode = 400;
      throw err;
    }
    const clean = raw.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    if (clean.length < 100 || clean.length > 2 * 1024 * 1024) {
      const err = new Error('Khung hình không hợp lệ hoặc quá lớn.');
      err.statusCode = 400;
      throw err;
    }
    buffers.push(Buffer.from(clean, 'base64'));
  }
  if (buffers[0].equals(buffers[buffers.length - 1])) {
    const err = new Error('Phát hiện ảnh tĩnh (không có chuyển động). Vui lòng cử động nhẹ khuôn mặt trước camera.');
    err.statusCode = 400;
    throw err;
  }
  if (options.expectedChallenge && options.challengeCode && options.expectedChallenge !== options.challengeCode) {
    const err = new Error('Thử thách sinh trắc học không khớp. Vui lòng thực hiện lại.');
    err.statusCode = 400;
    throw err;
  }
  if (options.expectedChallenge && !options.challengePassed) {
    const err = new Error('Chưa hoàn thành thử thách chuyển động khuôn mặt.');
    err.statusCode = 400;
    throw err;
  }
  const engine = options.engine === 'mediapipe-face-landmarker'
    ? 'Edge AI (MediaPipe FaceLandmarker)'
    : 'Liveness-Motion';
  return {
    verified: true,
    model: engine,
    reason: 'Đã xác thực sinh trắc học khuôn mặt thực thành công.'
  };
}

const SCAN_TOKEN_TTL_MS = 90 * 1000;
const EARTH_RADIUS_METERS = 6371000;

const LIVENESS_CHALLENGES = [
  { code: 'BLINK', label: 'Chớp mắt 2 lần' },
  { code: 'TURN_LEFT', label: 'Quay nhẹ đầu sang trái' },
  { code: 'TURN_RIGHT', label: 'Quay nhẹ đầu sang phải' },
];

function pickRandomChallenge() {
  return LIVENESS_CHALLENGES[crypto.randomInt(0, LIVENESS_CHALLENGES.length)];
}

function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createScopedToken(sessionId, deviceId, secret, ttlMs, extraParts = [], nowMs = Date.now()) {
  const exp = nowMs + ttlMs;
  const payload = [sessionId, deviceId, exp, ...extraParts].join('.');
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyScopedToken(tok, sessionId, deviceId, secret, nowMs, missingMsg, expiredMsg) {
  if (!tok || typeof tok !== 'string') {
    return { valid: false, message: missingMsg };
  }
  const parts = tok.split('.');
  if (parts.length !== 2) return { valid: false, message: 'Mã xác thực không hợp lệ.' };
  let payload;
  try {
    payload = Buffer.from(parts[0], 'base64url').toString('utf8');
  } catch {
    return { valid: false, message: 'Mã xác thực không hợp lệ.' };
  }
  const segments = payload.split('.');
  if (segments.length < 3) return { valid: false, message: 'Mã xác thực không hợp lệ.' };
  const [tokSessionId, tokDeviceId, expStr, ...rest] = segments;
  if (tokSessionId !== String(sessionId) || tokDeviceId !== String(deviceId)) {
    return { valid: false, message: 'Mã xác thực không khớp thiết bị hoặc buổi học.' };
  }
  const exp = parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp < nowMs) {
    return { valid: false, message: expiredMsg };
  }
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const aBuf = Buffer.from(parts[1], 'utf8');
  const eBuf = Buffer.from(expectedSig, 'utf8');
  if (aBuf.length !== eBuf.length || !crypto.timingSafeEqual(aBuf, eBuf)) {
    return { valid: false, message: 'Chữ ký xác thực không hợp lệ.' };
  }
  return { valid: true, extra: rest };
}

function createFaceToken(sessionId, deviceId, secret, nowMs = Date.now()) {
  return createScopedToken(sessionId, deviceId, secret, FACE_TOKEN_TTL_MS, [], nowMs);
}

function verifyFaceToken(faceToken, sessionId, deviceId, secret, nowMs = Date.now()) {
  return verifyScopedToken(
    faceToken,
    sessionId,
    deviceId,
    secret,
    nowMs,
    'Buổi học yêu cầu xác thực khuôn mặt trước khi điểm danh.',
    'Xác thực khuôn mặt đã hết hạn, vui lòng quét lại khuôn mặt.'
  );
}

function createScanToken(sessionId, deviceId, secret, challengeCode = '', issuedAtMs = Date.now(), slotLag = 0) {
  return createScopedToken(
    sessionId,
    deviceId,
    secret,
    SCAN_TOKEN_TTL_MS,
    [challengeCode || 'MOTION', String(issuedAtMs), String(slotLag)],
    issuedAtMs
  );
}

function verifyScanToken(scanToken, sessionId, deviceId, secret, nowMs = Date.now()) {
  const res = verifyScopedToken(
    scanToken,
    sessionId,
    deviceId,
    secret,
    nowMs,
    'Phiên quét QR không hợp lệ.',
    'Phiên điền form đã hết hạn (quá 90 giây). Vui lòng quét lại mã QR mới.'
  );
  if (!res.valid) return res;
  const extra = res.extra || [];
  return {
    valid: true,
    challengeCode: extra[0] || '',
    issuedAtMs: extra[1] ? parseInt(extra[1], 10) : null,
    slotLag: extra[2] ? parseInt(extra[2], 10) : 0,
  };
}

module.exports = {
  normalizeClientIp,
  getIpv4Subnet,
  captureLecturerNetwork,
  isSameWifiNetwork,
  haversineDistanceMeters,
  pickRandomChallenge,
  verifyMotionLiveness,
  createFaceToken,
  verifyFaceToken,
  createScanToken,
  verifyScanToken
};
