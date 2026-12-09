const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const {
  VALID_PERMISSIONS,
  normalizeEmail,
  isValidEmail,
  isDefaultAdminEmail,
  resolveLecturerPermission,
  hashPassword
} = require('../services/authService');
const { logAudit } = require('../services/auditService');
const { getMailStatus } = require('../services/mailService');
const config = require('../config/env');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/overview', async (req, res) => {
  try {
    const db = getDb();
    const now = new Date();
    const [
      usersTotal,
      adminsCount,
      lecturersCount,
      editLecturersCount,
      viewLecturersCount,
      noneLecturersCount,
      disabledUsersCount,
      sessionsTotal,
      openSessions,
      attendanceTotal,
      highRiskCount,
      mediumRiskCount,
      settingsDoc
    ] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('users').countDocuments({ role: 'admin' }),
      db.collection('users').countDocuments({ role: 'lecturer' }),
      db.collection('users').countDocuments({ role: 'lecturer', permission: 'edit' }),
      db.collection('users').countDocuments({ role: 'lecturer', permission: 'view' }),
      db.collection('users').countDocuments({ role: 'lecturer', permission: 'none' }),
      db.collection('users').countDocuments({ disabled: true }),
      db.collection('sessions').countDocuments(),
      db.collection('sessions').countDocuments({ status: 'open', endsAt: { $gt: now } }),
      db.collection('attendance').countDocuments(),
      db.collection('attendance').countDocuments({ riskLevel: 'high' }),
      db.collection('attendance').countDocuments({ riskLevel: 'medium' }),
      db.collection('system_settings').findOne({ _id: 'global' })
    ]);

    const latencyAgg = await db.collection('attendance').aggregate([
      { $match: { livenessLatencyMs: { $type: 'number' } } },
      { $group: { _id: null, avgMs: { $avg: '$livenessLatencyMs' } } }
    ]).toArray();
    const avgLivenessLatencyMs = latencyAgg[0] && typeof latencyAgg[0].avgMs === 'number'
      ? Math.round(latencyAgg[0].avgMs)
      : null;

    res.json({
      system: {
        dbConnected: true,
        environment: config.nodeEnv,
        hosting: config.isVercel ? 'Vercel Serverless' : 'Node.js Server',
        nodeVersion: process.version,
        mail: getMailStatus(),
      },
      stats: {
        usersTotal,
        adminsCount,
        lecturersCount,
        editLecturersCount,
        viewLecturersCount,
        noneLecturersCount,
        disabledUsersCount,
        sessionsTotal,
        openSessions,
        attendanceTotal,
        highRiskCount,
        mediumRiskCount,
        avgLivenessLatencyMs,
      },
      settings: {
        maintenanceMode: Boolean(settingsDoc && settingsDoc.maintenanceMode),
        announcement: (settingsDoc && settingsDoc.announcement) || '',
        updatedAt: (settingsDoc && settingsDoc.updatedAt) || null,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const db = getDb();
    const { role, permission, q } = req.query || {};
    const filter = {};
    if (role && ['admin', 'lecturer'].includes(role)) {
      filter.role = role;
    }
    if (permission && VALID_PERMISSIONS.includes(permission)) {
      filter.permission = permission;
    }
    if (q && String(q).trim()) {
      const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ email: rx }, { name: rx }];
    }
    const rawUsers = await db.collection('users')
      .find(filter, { projection: { password: 0, avatarUrl: 0 } })
      .sort({ createdAt: -1 })
      .limit(300)
      .toArray();
    const users = rawUsers.map(u => {
      const cleanRole = u.role === 'admin' ? 'admin' : 'lecturer';
      return {
        ...u,
        role: cleanRole,
        permission: cleanRole === 'admin' ? 'edit' : resolveLecturerPermission(u)
      };
    });
    res.json({ users });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/users', async (req, res) => {
  try {
    const { name, email: rawEmail, password, role, permission } = req.body || {};
    if (!name || !rawEmail || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Định dạng email không hợp lệ.' });
    }
    const cleanRole = role === 'admin' ? 'admin' : 'lecturer';
    const cleanPermission = cleanRole === 'admin'
      ? 'edit'
      : (VALID_PERMISSIONS.includes(permission) ? permission : 'edit');

    const db = getDb();
    const existing = await db.collection('users').findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email này đã tồn tại trong hệ thống.' });
    }
    const hashed = await hashPassword(String(password));
    const doc = {
      email,
      role: cleanRole,
      permission: cleanPermission,
      name: String(name).trim(),
      avatarUrl: null,
      password: hashed,
      disabled: false,
      createdAt: new Date(),
      lastLoginAt: null
    };
    const result = await db.collection('users').insertOne(doc);
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_CREATE_USER',
      target: email,
      details: `role=${cleanRole}, permission=${cleanPermission}`
    });
    const { password: _, ...safe } = doc;
    res.status(201).json({ user: { ...safe, _id: result.insertedId } });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.patch('/users/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'ID không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const target = await db.collection('users').findOne({ _id: oid });
    if (!target) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

    const { role, permission, disabled, name, newPassword } = req.body || {};
    const update = {};
    const changes = [];

    if (role !== undefined) {
      if (!['admin', 'lecturer'].includes(role)) {
        return res.status(400).json({ message: 'Vai trò không hợp lệ.' });
      }
      if ((target.email === req.user.email || isDefaultAdminEmail(target.email)) && role !== 'admin') {
        return res.status(400).json({ message: 'Không thể hạ quyền Admin mặc định hoặc của chính mình.' });
      }
      update.role = role;
      if (role === 'admin') {
        update.permission = 'edit';
      }
      changes.push(`role=${role}`);
    }
    if (permission !== undefined) {
      if (!VALID_PERMISSIONS.includes(permission)) {
        return res.status(400).json({ message: 'Quyền hạn không hợp lệ.' });
      }
      const effectiveRole = update.role || (target.role === 'admin' ? 'admin' : 'lecturer');
      if (effectiveRole !== 'admin') {
        update.permission = permission;
        changes.push(`permission=${permission}`);
      }
    }
    if (typeof disabled === 'boolean') {
      if ((target.email === req.user.email || isDefaultAdminEmail(target.email)) && disabled) {
        return res.status(400).json({ message: 'Không thể khóa tài khoản Admin mặc định hoặc của chính mình.' });
      }
      update.disabled = disabled;
      changes.push(`disabled=${disabled}`);
    }
    if (typeof name === 'string' && name.trim()) {
      update.name = name.trim();
      changes.push('name_updated');
    }
    if (newPassword) {
      if (String(newPassword).length < 6) {
        return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      }
      update.password = await hashPassword(String(newPassword));
      changes.push('password_reset');
    }

    if (!Object.keys(update).length) {
      return res.status(400).json({ message: 'Không có thông tin cần cập nhật.' });
    }

    await db.collection('users').updateOne({ _id: oid }, { $set: update });
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_UPDATE_USER',
      target: target.email,
      details: changes.join(', ')
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'ID không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const target = await db.collection('users').findOne({ _id: oid });
    if (!target) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
    if (target.email === req.user.email || isDefaultAdminEmail(target.email)) {
      return res.status(400).json({ message: 'Không thể xóa tài khoản Admin mặc định hoặc của chính mình.' });
    }
    await db.collection('users').deleteOne({ _id: oid });
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_DELETE_USER',
      target: target.email
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/sessions', async (req, res) => {
  try {
    const db = getDb();
    const sessions = await db.collection('sessions').aggregate([
      { $sort: { startedAt: -1 } },
      { $limit: 200 },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      {
        $project: {
          secret: 0,
          'att.proofImageUrl': 0
        }
      },
      {
        $addFields: {
          attendanceCount: { $size: '$att' }
        }
      },
      {
        $project: { att: 0 }
      }
    ]).toArray();
    res.json({ sessions });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.patch('/sessions/:id/status', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const { status } = req.body || {};
    if (status !== 'open' && status !== 'closed') {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
    }
    const db = getDb();
    const upd = await db.collection('sessions').updateOne({ _id: oid }, { $set: { status } });
    if (!upd.matchedCount) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_SESSION_STATUS',
      target: req.params.id,
      details: `status=${status}`
    });
    res.json({ ok: true, status });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.delete('/sessions/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Mã buổi không hợp lệ.' });
    const oid = new ObjectId(req.params.id);
    const db = getDb();
    const session = await db.collection('sessions').findOne({ _id: oid });
    if (!session) return res.status(404).json({ message: 'Không tìm thấy buổi điểm danh.' });
    await db.collection('attendance').deleteMany({ sessionId: oid });
    await db.collection('sessions').deleteOne({ _id: oid });
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_DELETE_SESSION',
      target: `${session.classCode} (${req.params.id})`
    });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/settings', async (req, res) => {
  try {
    const doc = await getDb().collection('system_settings').findOne({ _id: 'global' });
    res.json({
      maintenanceMode: Boolean(doc && doc.maintenanceMode),
      announcement: (doc && doc.announcement) || '',
      updatedAt: (doc && doc.updatedAt) || null
    });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.patch('/settings', async (req, res) => {
  try {
    const { maintenanceMode, announcement } = req.body || {};
    const update = {
      maintenanceMode: Boolean(maintenanceMode),
      announcement: typeof announcement === 'string' ? announcement.trim().slice(0, 500) : '',
      updatedAt: new Date(),
      updatedBy: req.user.email
    };
    const db = getDb();
    await db.collection('system_settings').updateOne(
      { _id: 'global' },
      { $set: update },
      { upsert: true }
    );
    await logAudit(db, {
      req,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'ADMIN_UPDATE_SETTINGS',
      target: 'global',
      details: `maintenanceMode=${update.maintenanceMode}`
    });
    res.json({ ok: true, settings: update });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/audit-logs', async (req, res) => {
  try {
    const logs = await getDb().collection('audit_logs')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    res.json({ logs });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/risk-alerts', async (req, res) => {
  try {
    const alerts = await getDb().collection('attendance').aggregate([
      { $match: { riskLevel: { $in: ['high', 'medium'] } } },
      { $sort: { scannedAt: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: 'sessions',
          localField: 'sessionId',
          foreignField: '_id',
          as: 'session'
        }
      },
      { $unwind: { path: '$session', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          mssv: 1,
          name: 1,
          email: 1,
          clientIp: 1,
          distanceMeters: 1,
          riskScore: 1,
          riskLevel: 1,
          riskReasons: 1,
          scannedAt: 1,
          classCode: '$session.classCode',
          className: '$session.className',
          lecturerName: '$session.lecturerName'
        }
      }
    ]).toArray();
    res.json({ alerts });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

module.exports = router;
