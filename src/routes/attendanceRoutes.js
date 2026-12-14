const express = require('express');
const crypto = require('crypto');
const { ObjectId } = require('mongodb');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const { getDb } = require('../config/db');
const { verifyToken } = require('../services/qrService');
const {
  normalizeClientIp,
  isSameWifiNetwork,
  haversineDistanceMeters,
  pickRandomChallenge,
  verifyMotionLiveness,
  createFaceToken,
  verifyFaceToken,
  createScanToken,
  verifyScanToken
} = require('../services/securityService');
const { evaluateAttendanceRisk } = require('../services/riskService');
const config = require('../config/env');
const multer = require('multer');

const DEVICE_COOKIE = 'tdmu_device';

function resolveDeviceId(req, res) {
  let deviceId = req.cookies && req.cookies[DEVICE_COOKIE];
  if (!deviceId || typeof deviceId !== 'string' || deviceId.length < 8) {
    const clientDeviceId = req.body && req.body.deviceId;
    deviceId = (clientDeviceId && typeof clientDeviceId === 'string' && clientDeviceId.length >= 8)
      ? clientDeviceId.slice(0, 64)
      : crypto.randomUUID();
    res.cookie(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: 'lax',
      maxAge: 365 * 24 * 3600 * 1000
    });
  }
  return deviceId;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Chỉ chấp nhận file ảnh.'));
    cb(null, true);
  }
});

function handleProofUpload(req, res, next) {
  upload.single('proofImage')(req, res, err => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ảnh minh chứng sau nén phải nhỏ hơn 4MB.' });
    return res.status(400).json({ message: err.message || 'Lỗi tải ảnh minh chứng.' });
  });
}

function getClientIpKey(req) {
  return ipKeyGenerator(req.ip || normalizeClientIp(req) || '127.0.0.1');
}

function submitDeviceKey(req) {
  const cookieId = req.cookies && typeof req.cookies[DEVICE_COOKIE] === 'string'
    ? req.cookies[DEVICE_COOKIE].trim()
    : '';
  const bodyId = req.body && typeof req.body.deviceId === 'string'
    ? req.body.deviceId.trim()
    : '';
  const rawDevId = cookieId.length >= 8 ? cookieId : (bodyId.length >= 8 ? bodyId : '');
  const devId = rawDevId.slice(0, 64);
  const ipKey = getClientIpKey(req);
  return devId ? `${ipKey}:${devId}` : ipKey;
}

function buildSubmitLimiter(max, keyGenerator, message) {
  return rateLimit({
    windowMs: config.submitRateLimitWindowMinutes * 60 * 1000,
    max,
    keyGenerator,
    skip: () => config.disableSubmitRateLimit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message }
  });
}

// Raised per-IP threshold accommodates shared campus Wi-Fi NAT classrooms while per-device limits curb spam.
const ipBurstLimiter = buildSubmitLimiter(
  config.submitRateLimitIpMax,
  getClientIpKey,
  'Lưu lượng gửi từ mạng này quá cao. Vui lòng thử lại sau ít phút.'
);

const deviceSubmitLimiter = buildSubmitLimiter(
  config.submitRateLimitDeviceMax,
  submitDeviceKey,
  'Thiết bị này gửi yêu cầu quá nhanh. Vui lòng thử lại sau ít phút.'
);

const router = express.Router();

router.get('/info', async (req, res) => {
  try {
    const { t } = req.query;
    if (!t) return res.status(400).json({ message: 'Thiếu mã QR.' });
    let sessionId;
    try {
      const payload = Buffer.from(t.split('.')[0], 'base64url').toString('utf8');
      sessionId = payload.slice(0, payload.lastIndexOf('.'));
    } catch { return res.status(400).json({ message: 'Mã QR không hợp lệ.' }); }
    if (!ObjectId.isValid(sessionId)) return res.status(400).json({ message: 'Mã QR không hợp lệ.' });
    const session = await getDb().collection('sessions').findOne({ _id: new ObjectId(sessionId) });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    const intervalSec = session.qrIntervalSeconds || config.qrIntervalSeconds;
    const result = verifyToken(t, session, intervalSec);
    if (!result.valid) return res.status(400).json({ message: result.message });
    if (session.status !== 'open' || (session.endsAt && new Date(session.endsAt) <= new Date())) {
      return res.status(400).json({ message: 'Buổi điểm danh đã hết thời gian hoặc đã đóng.' });
    }
    const securityLevel = session.securityLevel || 1;
    if (securityLevel >= 2 && !isSameWifiNetwork(req, session)) {
      return res.status(403).json({ message: 'Buổi học yêu cầu kết nối cùng mạng WiFi với giảng viên để điểm danh.' });
    }
    const deviceId = resolveDeviceId(req, res);
    const existingDevice = await getDb().collection('attendance').findOne({ sessionId: session._id, deviceId });
    if (existingDevice) {
      return res.status(409).json({ message: 'Thiết bị này đã điểm danh cho buổi học này rồi. Không thể điểm danh hộ sinh viên khác.' });
    }
    const livenessChallenge = securityLevel >= 3 ? pickRandomChallenge() : null;
    const scanToken = createScanToken(
      String(session._id),
      deviceId,
      session.secret,
      livenessChallenge ? livenessChallenge.code : '',
      Date.now(),
      result.slotLag || 0
    );
    const requiresGeo = Boolean(session.geoFence && session.geoFence.enabled);
    res.json({
      sessionId: String(session._id),
      classCode: session.classCode,
      className: session.className,
      lecturerName: session.lecturerName,
      securityLevel,
      requiresGeo,
      geoRadiusMeters: requiresGeo ? (session.geoFence.radiusMeters || 100) : 0,
      livenessChallenge,
      scanToken
    });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.post('/verify-face', express.json({ limit: '4mb' }), async (req, res) => {
  try {
    const { token, frames, imageBase64, challengeCode, challengePassed, engine, latencyMs } = req.body || {};
    if (!token) return res.status(400).json({ message: 'Thiếu mã QR.' });
    let sessionId;
    try {
      const payload = Buffer.from(token.split('.')[0], 'base64url').toString('utf8');
      sessionId = payload.slice(0, payload.lastIndexOf('.'));
    } catch { return res.status(400).json({ message: 'Mã QR không hợp lệ.' }); }
    if (!ObjectId.isValid(sessionId)) return res.status(400).json({ message: 'Mã QR không hợp lệ.' });

    const session = await getDb().collection('sessions').findOne({ _id: new ObjectId(sessionId) });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    const deviceId = resolveDeviceId(req, res);
    const intervalSec = session.qrIntervalSeconds || config.qrIntervalSeconds;
    const scanCheck = req.body && req.body.scanToken
      ? verifyScanToken(req.body.scanToken, String(session._id), deviceId, session.secret)
      : verifyToken(token, session, intervalSec);
    if (!scanCheck.valid) return res.status(400).json({ message: scanCheck.message });
    if (session.status !== 'open' || (session.endsAt && new Date(session.endsAt) <= new Date())) {
      return res.status(400).json({ message: 'Buổi điểm danh đã hết thời gian hoặc đã đóng.' });
    }
    if ((session.securityLevel || 1) < 3) {
      return res.status(400).json({ message: 'Buổi học này không yêu cầu xác thực khuôn mặt.' });
    }
    if (!isSameWifiNetwork(req, session)) {
      return res.status(403).json({ message: 'Buổi học yêu cầu kết nối cùng mạng WiFi với giảng viên để điểm danh.' });
    }
    const existingDevice = await getDb().collection('attendance').findOne({ sessionId: session._id, deviceId });
    if (existingDevice) {
      return res.status(409).json({ message: 'Thiết bị này đã điểm danh cho buổi học này rồi.' });
    }

    const inputFrames = Array.isArray(frames) ? frames : (imageBase64 ? [imageBase64] : []);
    const aiRes = verifyMotionLiveness(inputFrames, {
      expectedChallenge: scanCheck.challengeCode || '',
      challengeCode: challengeCode || '',
      challengePassed: Boolean(challengePassed),
      engine: engine || 'canvas-motion'
    });
    const faceVerifyToken = createFaceToken(String(session._id), deviceId, session.secret);
    const cleanLatency = Number.isFinite(Number(latencyMs)) ? Math.max(0, Math.min(30000, Math.round(Number(latencyMs)))) : null;
    res.json({
      ok: true,
      faceVerifyToken,
      model: aiRes.model,
      reason: aiRes.reason,
      livenessEngine: engine || 'canvas-motion',
      livenessLatencyMs: cleanLatency
    });
  } catch (err) {
    const code = err && err.statusCode ? err.statusCode : 500;
    res.status(code).json({ message: (err && err.message) || 'Lỗi xác thực khuôn mặt AI.' });
  }
});

router.post('/submit', ipBurstLimiter, handleProofUpload, deviceSubmitLimiter, async (req, res) => {
  try {
    const { token, name, mssv, email } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanMssv = String(mssv || '').trim();
    if (!token || !cleanName || !cleanMssv || !email) return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin.' });
    if (!/^\d{13}$/.test(cleanMssv)) return res.status(400).json({ message: 'MSSV phải là 13 chữ số.' });
    const normalEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalEmail)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    let sessionId;
    try {
      const payload = Buffer.from(token.split('.')[0], 'base64url').toString('utf8');
      sessionId = payload.slice(0, payload.lastIndexOf('.'));
    } catch { return res.status(400).json({ message: 'Mã QR không hợp lệ.' }); }
    if (!ObjectId.isValid(sessionId)) return res.status(400).json({ message: 'Mã QR không hợp lệ.' });
    const session = await getDb().collection('sessions').findOne({ _id: new ObjectId(sessionId) });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    const deviceId = resolveDeviceId(req, res);
    const intervalSec = session.qrIntervalSeconds || config.qrIntervalSeconds;
    const scanCheck = req.body && req.body.scanToken
      ? verifyScanToken(req.body.scanToken, String(session._id), deviceId, session.secret)
      : verifyToken(token, session, intervalSec);
    if (!scanCheck.valid) return res.status(400).json({ message: scanCheck.message });
    if (session.status !== 'open' || (session.endsAt && new Date(session.endsAt) <= new Date())) {
      return res.status(400).json({ message: 'Buổi điểm danh đã hết thời gian hoặc đã đóng.' });
    }
    const securityLevel = session.securityLevel || 1;
    if (securityLevel >= 2 && !isSameWifiNetwork(req, session)) {
      return res.status(403).json({ message: 'Buổi học yêu cầu kết nối cùng mạng WiFi với giảng viên để điểm danh.' });
    }

    let distanceMeters = null;
    if (session.geoFence && session.geoFence.enabled) {
      const sLat = parseFloat(req.body && req.body.studentLat);
      const sLng = parseFloat(req.body && req.body.studentLng);
      if (!Number.isFinite(sLat) || !Number.isFinite(sLng)) {
        return res.status(400).json({ message: 'Buổi học yêu cầu bật định vị GPS để xác nhận khoảng cách lớp học.' });
      }
      distanceMeters = Math.round(
        haversineDistanceMeters(session.geoFence.lat, session.geoFence.lng, sLat, sLng)
      );
      const maxRadius = session.geoFence.radiusMeters || 100;
      if (distanceMeters > maxRadius) {
        return res.status(403).json({
          message: `Vị trí của bạn cách phòng học ${distanceMeters}m (vượt quá bán kính ${maxRadius}m cho phép).`
        });
      }
    }

    if (securityLevel >= 3) {
      const faceCheck = verifyFaceToken(req.body && req.body.faceVerifyToken, String(session._id), deviceId, session.secret);
      if (!faceCheck.valid) {
        return res.status(403).json({ message: faceCheck.message });
      }
    }
    const db = getDb();
    const existingByDevice = await db.collection('attendance').findOne({ sessionId: session._id, deviceId });
    if (existingByDevice) {
      return res.status(409).json({ message: 'Thiết bị này đã điểm danh cho buổi học này rồi. Không thể điểm danh hộ sinh viên khác.' });
    }

    const now = new Date();
    const clientIp = normalizeClientIp(req);
    const userAgent = String(req.get('user-agent') || '').slice(0, 240);
    const screenRes = String((req.body && req.body.screenRes) || '').slice(0, 32);
    const fillDurationMs = (scanCheck && typeof scanCheck.issuedAtMs === 'number')
      ? Math.max(0, Date.now() - scanCheck.issuedAtMs)
      : null;

    const sessionDurationMs = (session.endsAt && session.startedAt)
      ? Math.max(60000, new Date(session.endsAt).getTime() - new Date(session.startedAt).getTime())
      : 600000;
    const elapsedSinceStartMs = session.startedAt
      ? Math.max(0, now.getTime() - new Date(session.startedAt).getTime())
      : 0;
    const punctuality = elapsedSinceStartMs <= Math.max(120000, sessionDurationMs * 0.6) ? 'on_time' : 'late';

    const risk = await evaluateAttendanceRisk({
      db,
      session,
      clientIp,
      userAgent,
      screenRes,
      fillDurationMs,
      distanceMeters,
      qrSlotLag: (scanCheck && scanCheck.slotLag) || 0,
    });

    const livenessEngine = String((req.body && req.body.livenessEngine) || '').slice(0, 48) || null;
    const rawLatency = parseInt(req.body && req.body.livenessLatencyMs, 10);
    const livenessLatencyMs = Number.isFinite(rawLatency) && rawLatency >= 0 ? rawLatency : null;

    const record = {
      sessionId: session._id,
      mssv: cleanMssv,
      name: cleanName,
      email: normalEmail,
      deviceId,
      clientIp,
      userAgent,
      screenRes,
      fillDurationMs,
      distanceMeters,
      punctuality,
      riskScore: risk.riskScore,
      riskLevel: risk.riskLevel,
      riskReasons: risk.riskReasons,
      livenessEngine,
      livenessLatencyMs,
      scannedAt: now
    };
    if (req.file && req.file.buffer) {
      const mime = req.file.mimetype || 'image/jpeg';
      record.proofImageUrl = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
    }
    try {
      await db.collection('attendance').insertOne(record);
    } catch (err) {
      if (err && err.code === 11000) {
        const msg = err.keyPattern && err.keyPattern.deviceId
          ? 'Thiết bị này đã điểm danh cho buổi học này rồi. Không thể điểm danh hộ sinh viên khác.'
          : 'Bạn đã điểm danh buổi học này rồi.';
        return res.status(409).json({ message: msg });
      }
      throw err;
    }
    res.status(201).json({
      ok: true,
      message: 'Điểm danh thành công!',
      name: cleanName,
      mssv: cleanMssv,
      classCode: session.classCode,
      className: session.className,
      scannedAt: record.scannedAt,
      distanceMeters,
      punctuality,
      riskLevel: risk.riskLevel,
      riskScore: risk.riskScore
    });
  } catch (err) {
    if (err.message === 'Chỉ chấp nhận file ảnh.') return res.status(400).json({ message: err.message });
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ảnh minh chứng sau nén phải nhỏ hơn 4MB.' });
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.ipBurstLimiter = ipBurstLimiter;
router.deviceSubmitLimiter = deviceSubmitLimiter;
router.submitDeviceKey = submitDeviceKey;
router.getClientIpKey = getClientIpKey;

module.exports = router;
