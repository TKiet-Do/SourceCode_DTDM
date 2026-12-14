const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/db');
const { requireAuth, requireLecturerView, requireLecturerEdit } = require('../middleware/auth');
const { generateSecret, getCurrentSlot, createToken, generateQrDataUrl, getAppBaseUrl } = require('../services/qrService');
const { captureLecturerNetwork } = require('../services/securityService');
const config = require('../config/env');

const router = express.Router();
router.use(requireAuth, requireLecturerView);

function csvCell(val) {
  let s = String(val == null ? '' : val).replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function getDefaultTerm(now = new Date()) {
  const vnParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit'
  }).format(now).split('-');
  const y = parseInt(vnParts[0], 10);
  const m = parseInt(vnParts[1], 10);
  if (m >= 8) return { academicYear: `${y}-${y + 1}`, semester: 'HK1' };
  if (m >= 6) return { academicYear: `${y - 1}-${y}`, semester: 'HK Hè' };
  return { academicYear: `${y - 1}-${y}`, semester: 'HK2' };
}

function isSessionExpired(session) {
  return !!(session && session.endsAt && new Date(session.endsAt) <= new Date());
}

function canReadAll(user) {
  return Boolean(user && (user.role === 'admin' || user.permission === 'view'));
}

function canModifySession(user, session) {
  if (!user || !session) return false;
  if (user.role === 'admin') return true;
  return user.permission === 'edit' && session.lecturerEmail === user.email;
}

function canReadSession(user, session) {
  if (!user || !session) return false;
  if (canReadAll(user)) return true;
  return session.lecturerEmail === user.email;
}

async function resolveClassOwnerEmail(db, user, classCode) {
  if (!canReadAll(user)) return user.email;
  const latest = await db.collection('sessions').findOne({ classCode }, { sort: { startedAt: -1 }, projection: { lecturerEmail: 1 } });
  return latest ? latest.lecturerEmail : user.email;
}

async function buildSummaryData(db, user, classCode) {
  const ownerEmail = await resolveClassOwnerEmail(db, user, classCode);
  const query = ownerEmail ? { lecturerEmail: ownerEmail, classCode } : { classCode };
  const sessions = await db.collection('sessions')
    .find(query, { projection: { secret: 0 } })
    .sort({ startedAt: 1 })
    .toArray();
  if (!sessions.length) return { sessions: [], students: [], totalSessions: 0 };

  const sessionIds = sessions.map(s => s._id);
  const allRecords = await db.collection('attendance')
    .find({ sessionId: { $in: sessionIds } })
    .toArray();

  const cfg = await db.collection('classConfig').findOne({ classCode, lecturerEmail: sessions[0].lecturerEmail });
  const roster = (cfg && Array.isArray(cfg.roster)) ? cfg.roster : [];

  const studentMap = new Map();
  for (const stu of roster) {
    if (!stu || !stu.mssv) continue;
    studentMap.set(stu.mssv, {
      mssv: stu.mssv,
      name: stu.name || stu.mssv,
      email: stu.email || '',
      attendance: {}
    });
  }
  for (const r of allRecords) {
    const key = r.mssv;
    if (!studentMap.has(key)) {
      studentMap.set(key, { mssv: r.mssv, name: r.name, email: r.email || '', attendance: {} });
    }
    studentMap.get(key).attendance[String(r.sessionId)] = {
      scannedAt: r.scannedAt,
      proofImageUrl: r.proofImageUrl || null,
      manualByLecturer: Boolean(r.manualByLecturer)
    };
  }

  const totalSessions = cfg ? (cfg.totalSessions || 0) : 0;
  const denominator = totalSessions > 0 ? totalSessions : sessions.length;

  const students = Array.from(studentMap.values()).map(s => {
    const absentCount = sessions.filter(sess => !s.attendance[String(sess._id)]).length;
    const absentRate = denominator > 0 ? Math.round((absentCount / denominator) * 100) : 0;
    let warningLevel = 'ok';
    if (absentRate >= 20 || (totalSessions === 0 && absentCount >= 3)) warningLevel = 'danger';
    else if (absentRate >= 15 || (totalSessions === 0 && absentCount === 2)) warningLevel = 'warning';
    return { ...s, absentCount, absentRate, warningLevel };
  });

  students.sort((a, b) => {
    if (b.absentCount !== a.absentCount) return b.absentCount - a.absentCount;
    return a.name.localeCompare(b.name, 'vi');
  });

  return { sessions, students, totalSessions };
}

async function buildSessionCsv(db, sessionId) {
  const records = await db.collection('attendance').find({ sessionId }).sort({ scannedAt: 1 }).toArray();
  const rows = ['\uFEFFSTT,MSSV,Họ tên,Email,Thời gian điểm danh,Hình thức,Đúng giờ,Khoảng cách (m),Điểm rủi ro,Mức rủi ro'];
  records.forEach((r, i) => {
    const time = new Date(r.scannedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    const methodLabel = r.manualByLecturer ? 'Thủ công' : 'Quét QR';
    const puncLabel = r.manualByLecturer ? 'Thủ công' : (r.punctuality === 'late' ? 'Đi trễ' : 'Đúng giờ');
    const dist = r.distanceMeters != null ? String(r.distanceMeters) : '';
    const riskScore = r.riskScore != null ? String(r.riskScore) : '0';
    const riskLevel = r.riskLevel === 'high' ? 'Cao' : (r.riskLevel === 'medium' ? 'Trung bình' : 'Thấp');
    rows.push([i + 1, r.mssv || '', r.name || '', r.email || '', time, methodLabel, puncLabel, dist, riskScore, riskLevel].map(csvCell).join(','));
  });
  return rows.join('\r\n');
}

router.get('/', async (req, res) => {
  try {
    const matchStage = canReadAll(req.user) ? {} : { lecturerEmail: req.user.email };
    const sessions = await getDb().collection('sessions').aggregate([
      { $match: matchStage },
      { $sort: { startedAt: -1 } },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      { $addFields: { attendanceCount: { $size: '$att' } } },
      { $project: { secret: 0, att: 0 } }
    ]).toArray();
    const enriched = sessions.map(s => {
      if (s.academicYear && s.semester) return s;
      const def = getDefaultTerm(s.startedAt ? new Date(s.startedAt) : new Date());
      return {
        ...s,
        academicYear: s.academicYear || def.academicYear,
        semester: s.semester || def.semester
      };
    });
    res.json({ sessions: enriched });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.post('/', requireLecturerEdit, async (req, res) => {
  try {
    const {
      classCode,
      className,
      durationMinutes,
      securityLevel,
      academicYear,
      semester,
      geoEnabled,
      geoLat,
      geoLng,
      geoRadiusMeters
    } = req.body || {};
    if (!classCode || !className) return res.status(400).json({ message: 'Vui lòng nhập mã lớp và tên lớp.' });
    const cleanCode = classCode.trim();
    const cleanName = className.trim();
    const dur = parseInt(durationMinutes, 10);
    if (isNaN(dur) || dur <= 0 || dur > 10) return res.status(400).json({ message: 'Thời lượng phải từ 1 đến 10 phút.' });

    const db = getDb();
    let resolvedLevel = parseInt(securityLevel, 10);
    if (![1, 2, 3].includes(resolvedLevel)) {
      const dbUser = await db.collection('users').findOne({ email: req.user.email }, { projection: { defaultSecurityLevel: 1 } });
      resolvedLevel = (dbUser && [1, 2, 3].includes(dbUser.defaultSecurityLevel)) ? dbUser.defaultSecurityLevel : 1;
    }

    const cfg = await db.collection('classConfig').findOne({
      classCode: cleanCode,
      lecturerEmail: req.user.email
    });
    if (cfg && cfg.totalSessions > 0) {
      const existingCount = await db.collection('sessions').countDocuments({
        classCode: cleanCode,
        lecturerEmail: req.user.email
      });
      if (existingCount >= cfg.totalSessions) {
        return res.status(400).json({
          message: `Lớp ${cleanCode} đã tạo đủ ${existingCount}/${cfg.totalSessions} buổi. Vui lòng vào Danh sách lớp tăng tổng số buổi nếu muốn tạo thêm.`
        });
      }
    }

    const startedAt = new Date();
    const defaultTerm = getDefaultTerm(startedAt);
    const cleanYear = String(academicYear || '').trim() || defaultTerm.academicYear;
    const cleanSemester = ['HK1', 'HK2', 'HK Hè'].includes(String(semester || '').trim())
      ? String(semester).trim()
      : defaultTerm.semester;
    const qrIntervalSeconds = Math.max(10, Math.min(30, config.qrIntervalSeconds || 15));
    const { lecturerIp, lecturerSubnet } = captureLecturerNetwork(req);

    let geoFence = { enabled: false, lat: null, lng: null, radiusMeters: 100 };
    if (geoEnabled) {
      const lat = parseFloat(geoLat);
      const lng = parseFloat(geoLng);
      const rad = parseInt(geoRadiusMeters, 10);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return res.status(400).json({ message: 'Không lấy được tọa độ GPS phòng học. Vui lòng cấp quyền vị trí hoặc tắt Geofencing.' });
      }
      geoFence = {
        enabled: true,
        lat,
        lng,
        radiusMeters: Number.isFinite(rad) ? Math.max(30, Math.min(1000, rad)) : 100
      };
    }

    const doc = {
      lecturerEmail: req.user.email,
      lecturerName: req.user.name,
      classCode: cleanCode,
      className: cleanName,
      academicYear: cleanYear,
      semester: cleanSemester,
      secret: generateSecret(),
      status: 'open',
      securityLevel: resolvedLevel,
      geoFence,
      lecturerIp,
      lecturerSubnet,
      startedAt,
      endsAt: new Date(Date.now() + dur * 60000),
      qrIntervalSeconds
    };
    const result = await db.collection('sessions').insertOne(doc);
    const { secret, ...safe } = { ...doc, _id: result.insertedId };
    res.status(201).json({ session: safe });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.patch('/:id/status', requireLecturerEdit, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const session = await getDb().collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canModifySession(req.user, session)) return res.status(403).json({ message: 'Bạn không có quyền sửa buổi này.' });
    const { status, durationMinutes } = req.body || {};
    if (status !== 'open' && status !== 'closed') return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
    const update = { status };
    if (status === 'open') {
      const net = captureLecturerNetwork(req);
      update.lecturerIp = net.lecturerIp;
      update.lecturerSubnet = net.lecturerSubnet;
      if (!session.endsAt || isSessionExpired(session)) {
        const parsed = parseInt(durationMinutes, 10);
        const dur = (!isNaN(parsed) && parsed > 0 && parsed <= 10) ? parsed : 10;
        update.endsAt = new Date(Date.now() + dur * 60000);
      }
    }
    await getDb().collection('sessions').updateOne({ _id: oid }, { $set: update });
    res.json({ ok: true, status, endsAt: update.endsAt || session.endsAt });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.delete('/:id', requireLecturerEdit, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const session = await db.collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canModifySession(req.user, session)) return res.status(403).json({ message: 'Bạn không có quyền xóa buổi này.' });
    if (session.status !== 'closed' && !isSessionExpired(session)) {
      return res.status(400).json({ message: 'Vui lòng đóng buổi điểm danh trước khi xóa.' });
    }
    await db.collection('attendance').deleteMany({ sessionId: oid });
    await db.collection('sessions').deleteOne({ _id: oid });
    res.json({ ok: true });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/:id/qr', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const session = await getDb().collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canReadSession(req.user, session)) return res.status(403).json({ message: 'Không có quyền.' });
    if (session.status !== 'open' || isSessionExpired(session)) {
      return res.status(400).json({ message: 'Buổi điểm danh đã hết thời gian hoặc đã đóng.' });
    }
    const intervalSec = session.qrIntervalSeconds || config.qrIntervalSeconds;
    const startedAtMs = session.startedAt ? new Date(session.startedAt).getTime() : Date.now();
    const elapsedSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000));
    const slot = getCurrentSlot(intervalSec, startedAtMs);
    const token = createToken(String(session._id), session.secret, slot);
    const baseUrl = getAppBaseUrl(req, config);
    const scanUrl = `${baseUrl}/scan?t=${encodeURIComponent(token)}`;
    const qrDataUrl = await generateQrDataUrl(scanUrl);
    const expiresInSeconds = intervalSec - (elapsedSec % intervalSec);
    res.json({ qrDataUrl, scanUrl, slot, intervalSeconds: intervalSec, expiresInSeconds });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/:id/attendance', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const session = await getDb().collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canReadSession(req.user, session)) return res.status(403).json({ message: 'Không có quyền.' });
    const records = await getDb().collection('attendance').find({ sessionId: oid }).sort({ scannedAt: -1 }).toArray();
    res.set('Cache-Control', 'no-store');
    res.json({ count: records.length, records });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/class-config/:classCode', async (req, res) => {
  try {
    const db = getDb();
    const ownerEmail = await resolveClassOwnerEmail(db, req.user, req.params.classCode);
    const cfg = await db.collection('classConfig').findOne({
      classCode: req.params.classCode,
      lecturerEmail: ownerEmail
    });
    const roster = (cfg && Array.isArray(cfg.roster)) ? cfg.roster : [];
    res.json({
      totalSessions: cfg ? (cfg.totalSessions || 0) : 0,
      rosterCount: roster.length,
      roster
    });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.put('/class-roster/:classCode', requireLecturerEdit, async (req, res) => {
  try {
    const rawText = String((req.body && req.body.rawText) || '');
    const rosterMap = new Map();
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const m = line.match(/(\d{13})/);
      if (!m) continue;
      const mssv = m[1];
      let name = line.replace(mssv, '').replace(/^[,;\t\-|\s]+|[,;\t\-|\s]+$/g, '').trim();
      name = name.replace(/[,;\t]/g, ' ').replace(/\s+/g, ' ').trim();
      const emailMatch = line.match(/[^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+/);
      rosterMap.set(mssv, {
        mssv,
        name: name || mssv,
        email: emailMatch ? emailMatch[0].toLowerCase() : ''
      });
    }
    const roster = Array.from(rosterMap.values());
    const db = getDb();
    const ownerEmail = await resolveClassOwnerEmail(db, req.user, req.params.classCode);
    await db.collection('classConfig').updateOne(
      { classCode: req.params.classCode, lecturerEmail: ownerEmail },
      { $set: { roster, updatedAt: new Date() } },
      { upsert: true }
    );
    res.json({ ok: true, rosterCount: roster.length, roster });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.patch('/class-config/:classCode', requireLecturerEdit, async (req, res) => {
  try {
    const total = parseInt(req.body.totalSessions, 10);
    if (isNaN(total) || total < 1 || total > 200) return res.status(400).json({ message: 'Số buổi phải từ 1 đến 200.' });
    const db = getDb();
    const ownerEmail = await resolveClassOwnerEmail(db, req.user, req.params.classCode);
    const existingCount = await db.collection('sessions').countDocuments({
      classCode: req.params.classCode,
      lecturerEmail: ownerEmail
    });
    if (total < existingCount) {
      return res.status(400).json({ message: `Tổng số buổi không thể nhỏ hơn số buổi đã tạo (${existingCount}).` });
    }
    await db.collection('classConfig').updateOne(
      { classCode: req.params.classCode, lecturerEmail: ownerEmail },
      { $set: { totalSessions: total, updatedAt: new Date() } },
      { upsert: true }
    );
    res.json({ ok: true, totalSessions: total });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.patch('/class/:classCode', requireLecturerEdit, async (req, res) => {
  try {
    const oldCode = req.params.classCode;
    const newCode = String((req.body && req.body.classCode) || '').trim();
    const newName = String((req.body && req.body.className) || '').trim();
    const nextYear = req.body && req.body.academicYear ? String(req.body.academicYear).trim() : '';
    const nextSemester = req.body && req.body.semester ? String(req.body.semester).trim() : '';
    if (!newCode || !newName) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mã lớp và tên học phần.' });
    }
    const db = getDb();
    const ownerEmail = await resolveClassOwnerEmail(db, req.user, oldCode);
    if (req.user.role !== 'admin' && ownerEmail !== req.user.email) {
      return res.status(403).json({ message: 'Bạn không có quyền sửa lớp học phần này.' });
    }
    if (newCode !== oldCode) {
      const conflict = await db.collection('sessions').findOne({ classCode: newCode, lecturerEmail: ownerEmail });
      if (conflict) {
        return res.status(409).json({ message: `Mã lớp ${newCode} đã tồn tại.` });
      }
    }
    const setFields = { classCode: newCode, className: newName };
    if (nextYear) setFields.academicYear = nextYear;
    if (['HK1', 'HK2', 'HK Hè'].includes(nextSemester)) setFields.semester = nextSemester;
    const upd = await db.collection('sessions').updateMany(
      { classCode: oldCode, lecturerEmail: ownerEmail },
      { $set: setFields }
    );
    if (!upd.matchedCount) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học phần.' });
    }
    await db.collection('classConfig').updateOne(
      { classCode: oldCode, lecturerEmail: ownerEmail },
      { $set: { classCode: newCode, updatedAt: new Date() } }
    );
    res.json({ ok: true, classCode: newCode, className: newName });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.delete('/class/:classCode', requireLecturerEdit, async (req, res) => {
  try {
    const classCode = req.params.classCode;
    const db = getDb();
    const ownerEmail = await resolveClassOwnerEmail(db, req.user, classCode);
    if (req.user.role !== 'admin' && ownerEmail !== req.user.email) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa lớp học phần này.' });
    }
    const sessions = await db.collection('sessions')
      .find({ classCode, lecturerEmail: ownerEmail }, { projection: { _id: 1 } })
      .toArray();
    if (!sessions.length) {
      return res.status(404).json({ message: 'Không tìm thấy lớp học phần.' });
    }
    const sessionIds = sessions.map(s => s._id);
    await db.collection('attendance').deleteMany({ sessionId: { $in: sessionIds } });
    await db.collection('sessions').deleteMany({ _id: { $in: sessionIds } });
    await db.collection('classConfig').deleteOne({ classCode, lecturerEmail: ownerEmail });
    res.json({ ok: true });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.post('/:id/attendance', requireLecturerEdit, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const session = await db.collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canModifySession(req.user, session)) return res.status(403).json({ message: 'Bạn không có quyền.' });

    const { mssv, name, email } = req.body || {};
    const cleanMssv = String(mssv || '').trim();
    const cleanName = String(name || '').trim();
    if (!/^\d{13}$/.test(cleanMssv)) return res.status(400).json({ message: 'MSSV phải gồm đúng 13 chữ số.' });
    if (!cleanName) return res.status(400).json({ message: 'Vui lòng nhập họ và tên sinh viên.' });

    const normalEmail = email ? String(email).trim().toLowerCase() : '';
    if (normalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalEmail)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }

    const existing = await db.collection('attendance').findOne({ sessionId: oid, mssv: cleanMssv });
    if (existing) return res.status(409).json({ message: `Sinh viên ${cleanMssv} đã có trong danh sách điểm danh buổi này.` });

    const record = {
      sessionId: oid,
      mssv: cleanMssv,
      name: cleanName,
      email: normalEmail,
      deviceId: `manual-${cleanMssv}`,
      manualByLecturer: true,
      scannedAt: new Date()
    };
    const result = await db.collection('attendance').insertOne(record);
    res.status(201).json({ ok: true, record: { ...record, _id: result.insertedId } });
  } catch (err) {
    if (err && err.code === 11000) return res.status(409).json({ message: 'Sinh viên này đã điểm danh buổi học này rồi.' });
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.delete('/:id/attendance/:attendanceId', requireLecturerEdit, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.attendanceId)) {
      return res.status(400).json({ message: 'Mã không hợp lệ.' });
    }
    const oid = new ObjectId(req.params.id);
    const attId = new ObjectId(req.params.attendanceId);
    const db = getDb();
    const session = await db.collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canModifySession(req.user, session)) return res.status(403).json({ message: 'Bạn không có quyền.' });

    const rec = await db.collection('attendance').findOne({ _id: attId, sessionId: oid });
    if (!rec) return res.status(404).json({ message: 'Không tìm thấy bản ghi điểm danh.' });
    await db.collection('attendance').deleteOne({ _id: attId, sessionId: oid });
    res.json({ ok: true });
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/summary/:classCode', async (req, res) => {
  try {
    const data = await buildSummaryData(getDb(), req.user, req.params.classCode);
    res.json(data);
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/summary/:classCode/export', async (req, res) => {
  try {
    const { sessions, students } = await buildSummaryData(getDb(), req.user, req.params.classCode);
    const headers = ['STT', 'MSSV', 'Họ tên', 'Email', 'Số buổi vắng', 'Tỷ lệ vắng (%)', 'Cảnh báo'];
    sessions.forEach((s, idx) => {
      const dateStr = new Date(s.startedAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      headers.push(`Buổi ${idx + 1} (${dateStr})`);
    });
    const rows = ['\uFEFF' + headers.map(csvCell).join(',')];
    students.forEach((stu, i) => {
      const warnLabel = stu.warningLevel === 'danger' ? 'Nguy cơ cấm thi' : (stu.warningLevel === 'warning' ? 'Cảnh báo' : 'Bình thường');
      const cols = [i + 1, stu.mssv, stu.name, stu.email, stu.absentCount, stu.absentRate || 0, warnLabel];
      sessions.forEach(s => {
        const rec = stu.attendance[String(s._id)];
        cols.push(rec ? (rec.manualByLecturer ? 'Có mặt (Thủ công)' : 'Có mặt') : 'Vắng');
      });
      rows.push(cols.map(csvCell).join(','));
    });
    const safeCode = (req.params.classCode || 'tongket').replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tongket_${safeCode}.csv"`);
    res.send(rows.join('\r\n'));
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.get('/:id/export', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const session = await db.collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    if (!canReadSession(req.user, session)) return res.status(403).json({ message: 'Không có quyền.' });
    const csv = await buildSessionCsv(db, oid);
    const safeCode = (session.classCode || 'export').replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="diemdanh_${safeCode}.csv"`);
    res.send(csv);
  } catch { res.status(500).json({ message: 'Lỗi hệ thống.' }); }
});

router.buildSessionCsv = buildSessionCsv;
router.isSessionExpired = isSessionExpired;

module.exports = router;
