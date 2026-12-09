const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { getDb } = require('../config/db');
const {
  normalizeEmail,
  isValidEmail,
  isAdminEmail,
  resolveLecturerPermission,
  buildPublicUser,
  getCookieOptions,
  hashPassword,
  comparePassword,
  signToken
} = require('../services/authService');
const { sendOtpEmail } = require('../services/mailService');
const { COOKIE, requireAuth, requireLecturerEdit } = require('../middleware/auth');
const { logAudit } = require('../services/auditService');
const config = require('../config/env');

const OTP_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Chỉ chấp nhận file ảnh.'));
    cb(null, true);
  }
});

function fileToDataUrl(file) {
  if (!file || !file.buffer) return null;
  const mime = file.mimetype || 'image/jpeg';
  return `data:${mime};base64,${file.buffer.toString('base64')}`;
}

function handleAvatarUpload(req, res, next) {
  upload.single('avatar')(req, res, err => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'Ảnh đại diện phải nhỏ hơn 2MB.' });
    return res.status(400).json({ message: err.message || 'Lỗi tải ảnh đại diện.' });
  });
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau 15 phút.' }
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Bạn đã gửi quá nhiều yêu cầu OTP. Vui lòng thử lại sau 15 phút.' }
});

async function checkOtpRecord(db, email, otp) {
  const cleanOtp = String(otp || '').trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    return { ok: false, status: 400, message: 'Mã OTP phải gồm đúng 6 chữ số.' };
  }
  const record = await db.collection('password_resets').findOne({ email });
  if (!record || !record.expiresAt || record.expiresAt < new Date()) {
    if (record) await db.collection('password_resets').deleteOne({ email });
    return { ok: false, status: 400, message: 'Mã OTP không tồn tại hoặc đã hết hạn. Vui lòng gửi lại mã mới.' };
  }
  if ((record.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    await db.collection('password_resets').deleteOne({ email });
    return { ok: false, status: 429, message: 'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã mới.' };
  }
  if (hashOtp(cleanOtp) !== record.otpHash) {
    const nextAttempts = (record.attempts || 0) + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await db.collection('password_resets').deleteOne({ email });
      return { ok: false, status: 429, message: 'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng yêu cầu mã mới.' };
    }
    await db.collection('password_resets').updateOne({ email }, { $inc: { attempts: 1 } });
    return {
      ok: false,
      status: 400,
      message: `Mã OTP không chính xác (còn ${MAX_OTP_ATTEMPTS - nextAttempts} lần thử).`
    };
  }
  return { ok: true, record };
}

const router = express.Router();

router.post('/register', authLimiter, handleAvatarUpload, async (req, res) => {
  try {
    const { name, email: rawEmail, password } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName || !rawEmail || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
    }
    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ message: 'Họ và tên phải từ 2 đến 100 ký tự.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Định dạng email không hợp lệ.' });
    }
    if (isAdminEmail(email)) {
      return res.status(409).json({ message: 'Email này đã thuộc tài khoản Quản trị viên.' });
    }
    const db = getDb();
    const existing = await db.collection('users').findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email này đã được đăng ký.' });
    }
    const hashed = await hashPassword(String(password));
    const avatarUrl = fileToDataUrl(req.file);
    const now = new Date();
    const doc = {
      email,
      role: 'lecturer',
      permission: 'none',
      name: cleanName,
      avatarUrl,
      password: hashed,
      disabled: false,
      createdAt: now,
      lastLoginAt: now
    };
    const result = await db.collection('users').insertOne(doc);
    const userId = String(result.insertedId);
    const token = signToken(
      {
        id: userId,
        email: doc.email,
        role: doc.role,
        permission: doc.permission,
        remember: false,
        name: doc.name,
        avatarUrl: null
      },
      '8h'
    );
    res.cookie(COOKIE, token, getCookieOptions(8 * 3600 * 1000));
    await logAudit(db, {
      req,
      actorEmail: doc.email,
      actorRole: doc.role,
      action: 'REGISTER',
      target: doc.email,
      details: 'permission=none'
    });
    res.status(201).json({ user: buildPublicUser(doc) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email: rawEmail, password, remember } = req.body || {};
    if (!rawEmail || !password) return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    const db = getDb();
    let user = await db.collection('users').findOne({ email });
    if (!user) {
      if (!isAdminEmail(email)) {
        return res.status(401).json({ message: 'Email hoặc mật khẩu chưa đúng, hoặc tài khoản chưa được đăng ký.' });
      }
      const hashed = await hashPassword(config.defaultPassword);
      const doc = {
        email,
        role: 'admin',
        permission: 'edit',
        name: 'Quản trị viên',
        avatarUrl: null,
        password: hashed,
        disabled: false,
        createdAt: new Date(),
        lastLoginAt: null
      };
      const result = await db.collection('users').insertOne(doc);
      user = { ...doc, _id: result.insertedId };
    }
    if (user.disabled) {
      await logAudit(db, { req, actorEmail: email, actorRole: user.role, action: 'LOGIN_BLOCKED', target: email, details: 'Account disabled' });
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.' });
    }
    const ok = await comparePassword(String(password), user.password);
    if (!ok) {
      await logAudit(db, { req, actorEmail: email, actorRole: user.role, action: 'LOGIN_FAILED', target: email });
      return res.status(401).json({ message: 'Mật khẩu không đúng.' });
    }
    const resolvedRole = isAdminEmail(email) ? 'admin' : (user.role === 'admin' ? 'admin' : 'lecturer');
    const resolvedPermission = resolvedRole === 'admin' ? 'edit' : resolveLecturerPermission(user);
    const loginTime = new Date();
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { lastLoginAt: loginTime, role: resolvedRole, permission: resolvedPermission } }
    );
    const isRemember = Boolean(remember);
    const maxAge = isRemember ? 30 * 24 * 3600 * 1000 : 8 * 3600 * 1000;
    const expiresIn = isRemember ? '30d' : '8h';
    const token = signToken(
      {
        id: String(user._id),
        email: user.email,
        role: resolvedRole,
        permission: resolvedPermission,
        remember: isRemember,
        name: user.name,
        avatarUrl: null
      },
      expiresIn
    );
    res.cookie(COOKIE, token, getCookieOptions(maxAge));
    await logAudit(db, { req, actorEmail: user.email, actorRole: resolvedRole, action: 'LOGIN_SUCCESS', target: user.email });
    res.json({
      user: buildPublicUser({ ...user, role: resolvedRole, permission: resolvedPermission, lastLoginAt: loginTime })
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE, getCookieOptions());
  res.json({ ok: true });
});

router.get('/me', async (req, res) => {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return res.json({ user: null });
  try {
    const u = jwt.verify(token, config.jwtSecret);
    const dbUser = await getDb().collection('users').findOne({ email: u.email }, { projection: { password: 0 } });
    if (!dbUser || dbUser.disabled) {
      return res.json({ user: null });
    }
    return res.json({ user: buildPublicUser(dbUser) });
  } catch {
    res.json({ user: null });
  }
});

router.patch('/profile', requireAuth, handleAvatarUpload, async (req, res) => {
  try {
    const db = getDb();
    const user = await db.collection('users').findOne({ email: req.user.email });
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });

    const rawName = req.body && req.body.name;
    const nextName = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : user.name;
    if (typeof rawName === 'string' && !rawName.trim()) {
      return res.status(400).json({ message: 'Họ và tên không được để trống.' });
    }
    const nextAvatarUrl = req.file ? fileToDataUrl(req.file) : (user.avatarUrl || null);

    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { name: nextName, avatarUrl: nextAvatarUrl } }
    );
    if (nextName !== user.name) {
      await db.collection('sessions').updateMany(
        { lecturerEmail: user.email },
        { $set: { lecturerName: nextName } }
      );
    }

    const role = user.role === 'admin' ? 'admin' : 'lecturer';
    const permission = role === 'admin' ? 'edit' : resolveLecturerPermission(user);
    const isRemember = Boolean(req.user.remember);
    const maxAge = isRemember ? 30 * 24 * 3600 * 1000 : 8 * 3600 * 1000;
    const token = signToken(
      {
        id: String(user._id),
        email: user.email,
        role,
        permission,
        remember: isRemember,
        name: nextName,
        avatarUrl: null
      },
      isRemember ? '30d' : '8h'
    );
    res.cookie(COOKIE, token, getCookieOptions(maxAge));
    res.json({
      ok: true,
      message: 'Đã cập nhật thông tin cá nhân.',
      user: buildPublicUser({ ...user, name: nextName, avatarUrl: nextAvatarUrl, role, permission })
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body || {};
    if (!oldPassword || !newPassword) return res.status(400).json({ message: 'Vui lòng nhập đầy đủ.' });
    if (String(newPassword).length < 6) return res.status(400).json({ message: 'Mật khẩu mới phải ít nhất 6 ký tự.' });
    if (String(oldPassword) === String(newPassword)) {
      return res.status(400).json({ message: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });
    }
    const db = getDb();
    const user = await db.collection('users').findOne({ email: req.user.email });
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    const ok = await comparePassword(String(oldPassword), user.password);
    if (!ok) return res.status(401).json({ message: 'Mật khẩu hiện tại không đúng.' });
    const hashed = await hashPassword(String(newPassword));
    await db.collection('users').updateOne({ email: req.user.email }, { $set: { password: hashed } });
    await logAudit(db, { req, actorEmail: req.user.email, actorRole: req.user.role, action: 'CHANGE_PASSWORD', target: req.user.email });
    res.json({ ok: true, message: 'Đổi mật khẩu thành công.' });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/forgot-password', otpLimiter, async (req, res) => {
  try {
    const rawEmail = req.body && req.body.email;
    if (!rawEmail) return res.status(400).json({ message: 'Vui lòng nhập email đã đăng ký.' });
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    const db = getDb();
    const user = await db.collection('users').findOne({ email }, { projection: { name: 1, disabled: 1, role: 1 } });
    if (!user) {
      return res.status(404).json({ message: 'Email này chưa được đăng ký tài khoản.' });
    }
    if (user.disabled) {
      return res.status(403).json({ message: 'Tài khoản này đã bị khóa. Vui lòng liên hệ Quản trị viên.' });
    }

    const existingReset = await db.collection('password_resets').findOne({ email });
    const now = new Date();
    if (existingReset && existingReset.lastSentAt && (now.getTime() - new Date(existingReset.lastSentAt).getTime() < OTP_COOLDOWN_MS)) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now.getTime() - new Date(existingReset.lastSentAt).getTime())) / 1000);
      return res.status(429).json({
        message: `Vui lòng đợi ${waitSec} giây trước khi gửi lại mã OTP.`,
        retryAfterSeconds: waitSec
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresMinutes = config.otpExpiresMinutes;
    const expiresAt = new Date(now.getTime() + expiresMinutes * 60 * 1000);
    await db.collection('password_resets').updateOne(
      { email },
      {
        $set: {
          email,
          otpHash: hashOtp(otp),
          expiresAt,
          attempts: 0,
          verified: false,
          lastSentAt: now,
          createdAt: now
        }
      },
      { upsert: true }
    );
    try {
      await sendOtpEmail(email, otp, expiresMinutes, user.name);
    } catch (mailErr) {
      await db.collection('password_resets').deleteOne({ email });
      console.error('OTP mail error:', mailErr);
      return res.status(mailErr.statusCode || 502).json({
        message: mailErr.message || 'Không thể gửi email OTP. Vui lòng kiểm tra lại cấu hình SMTP.'
      });
    }
    await logAudit(db, { req, actorEmail: email, actorRole: user.role, action: 'OTP_SENT', target: email });
    res.json({
      ok: true,
      message: `Mã OTP gồm 6 chữ số đã được gửi về ${email} (hiệu lực ${expiresMinutes} phút).`,
      expiresInSeconds: expiresMinutes * 60,
      resendAfterSeconds: Math.round(OTP_COOLDOWN_MS / 1000)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/verify-otp', otpLimiter, async (req, res) => {
  try {
    const { email: rawEmail, otp } = req.body || {};
    if (!rawEmail || !otp) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mã OTP.' });
    }
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    const db = getDb();
    const check = await checkOtpRecord(db, email, otp);
    if (!check.ok) {
      return res.status(check.status).json({ message: check.message });
    }
    await db.collection('password_resets').updateOne({ email }, { $set: { verified: true } });
    res.json({ ok: true, message: 'Mã OTP hợp lệ. Vui lòng đặt mật khẩu mới.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.post('/reset-password', otpLimiter, async (req, res) => {
  try {
    const { email: rawEmail, otp, newPassword } = req.body || {};
    if (!rawEmail || !otp || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ email, mã OTP và mật khẩu mới.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }
    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    const db = getDb();
    const check = await checkOtpRecord(db, email, otp);
    if (!check.ok) {
      return res.status(check.status).json({ message: check.message });
    }
    const user = await db.collection('users').findOne({ email }, { projection: { role: 1, disabled: 1 } });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    }
    if (user.disabled) {
      return res.status(403).json({ message: 'Tài khoản này đã bị khóa.' });
    }
    const hashed = await hashPassword(String(newPassword));
    await db.collection('users').updateOne({ email }, { $set: { password: hashed } });
    await db.collection('password_resets').deleteOne({ email });
    await logAudit(db, { req, actorEmail: email, actorRole: user.role, action: 'PASSWORD_RESET_OTP', target: email });
    res.json({ ok: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.patch('/security-settings', requireAuth, requireLecturerEdit, async (req, res) => {
  try {
    const level = parseInt(req.body && req.body.defaultSecurityLevel, 10);
    if (![1, 2, 3].includes(level)) {
      return res.status(400).json({ message: 'Mức độ bảo mật phải là 1, 2 hoặc 3.' });
    }
    await getDb().collection('users').updateOne(
      { email: req.user.email },
      { $set: { defaultSecurityLevel: level } }
    );
    res.json({ ok: true, defaultSecurityLevel: level, message: 'Đã lưu cài đặt bảo mật mặc định.' });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

module.exports = router;
