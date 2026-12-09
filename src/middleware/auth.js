const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { getDb } = require('../config/db');
const { resolveLecturerPermission } = require('../services/authService');

const COOKIE = 'tdmu_auth';

async function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE];
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập.' });
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const dbUser = await getDb().collection('users').findOne(
      { email: decoded.email },
      { projection: { role: 1, permission: 1, disabled: 1, name: 1 } }
    );
    if (!dbUser) {
      return res.status(401).json({ message: 'Tài khoản không tồn tại hoặc đã bị xóa.' });
    }
    if (dbUser.disabled) {
      return res.status(403).json({ message: 'Tài khoản đã bị khóa bởi quản trị viên.' });
    }
    const role = dbUser.role === 'admin' ? 'admin' : 'lecturer';
    const permission = role === 'admin' ? 'edit' : resolveLecturerPermission(dbUser);
    req.user = {
      ...decoded,
      role,
      permission,
      remember: Boolean(decoded.remember),
      name: dbUser.name || decoded.name,
    };
    next();
  } catch {
    res.status(401).json({ message: 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Chỉ quản trị viên (Admin) mới có quyền thực hiện thao tác này.' });
  }
  next();
}

function requireLecturerView(req, res, next) {
  if (!req.user || (req.user.role !== 'lecturer' && req.user.role !== 'admin')) {
    return res.status(403).json({ message: 'Bạn không có quyền truy cập chức năng giảng viên.' });
  }
  if (req.user.role === 'lecturer' && req.user.permission === 'none') {
    return res.status(403).json({ message: 'Tài khoản chưa được Quản trị viên cấp quyền sử dụng.' });
  }
  next();
}

function requireLecturerEdit(req, res, next) {
  if (!req.user || (req.user.role !== 'lecturer' && req.user.role !== 'admin')) {
    return res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
  }
  if (req.user.role === 'lecturer') {
    if (req.user.permission === 'none') {
      return res.status(403).json({ message: 'Tài khoản chưa được Quản trị viên cấp quyền sử dụng.' });
    }
    if (req.user.permission !== 'edit') {
      return res.status(403).json({ message: 'Tài khoản đang ở chế độ Chỉ xem, không có quyền thay đổi dữ liệu.' });
    }
  }
  next();
}

module.exports = {
  COOKIE,
  requireAuth,
  requireAdmin,
  requireLecturer: requireLecturerView,
  requireLecturerView,
  requireLecturerEdit
};
