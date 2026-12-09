const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_PERMISSIONS = ['edit', 'view', 'none'];

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

function isValidEmail(email) {
  return EMAIL_RE.test(normalizeEmail(email));
}

function isDefaultAdminEmail(email) {
  const clean = normalizeEmail(email);
  return Boolean(clean && clean === (config.defaultAdminEmail || 'admin@gmail.com'));
}

function isAdminEmail(email) {
  const clean = normalizeEmail(email);
  if (!clean) return false;
  return isDefaultAdminEmail(clean) || config.adminEmails.includes(clean);
}

function resolveLecturerPermission(userDoc) {
  if (!userDoc) return 'none';
  if (userDoc.role === 'admin') return 'edit';
  if (VALID_PERMISSIONS.includes(userDoc.permission)) return userDoc.permission;
  // Backward compatibility for legacy lecturer docs created before RBAC permissions were introduced
  return 'edit';
}

function buildPublicUser(dbUser) {
  if (!dbUser) return null;
  const role = dbUser.role === 'admin' ? 'admin' : 'lecturer';
  const permission = role === 'admin' ? 'edit' : resolveLecturerPermission(dbUser);
  return {
    email: dbUser.email,
    role,
    permission,
    name: dbUser.name,
    avatarUrl: dbUser.avatarUrl || null,
    defaultSecurityLevel: dbUser.defaultSecurityLevel || 1,
    createdAt: dbUser.createdAt || null,
    lastLoginAt: dbUser.lastLoginAt || null
  };
}

function getCookieOptions(maxAgeMs) {
  const opts = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/'
  };
  if (typeof maxAgeMs === 'number' && maxAgeMs > 0) {
    opts.maxAge = maxAgeMs;
  }
  return opts;
}

async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

async function comparePassword(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

function signToken(payload, expiresIn = '8h') {
  return jwt.sign(payload, config.jwtSecret, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

module.exports = {
  VALID_PERMISSIONS,
  normalizeEmail,
  isValidEmail,
  isDefaultAdminEmail,
  isAdminEmail,
  resolveLecturerPermission,
  buildPublicUser,
  getCookieOptions,
  hashPassword,
  comparePassword,
  signToken,
  verifyToken
};
