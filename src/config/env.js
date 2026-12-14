const dotenv = require('dotenv');
dotenv.config();

function parseCsvList(val) {
  return String(val || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
}

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '';
const defaultAppUrl = vercelHost ? `https://${vercelHost}` : 'http://localhost:4000';

const config = {
  nodeEnv: process.env.NODE_ENV || (process.env.VERCEL ? 'production' : 'development'),
  isVercel: process.env.VERCEL === '1',
  port: parseInt(process.env.PORT || '4000', 10),
  appUrl: (process.env.APP_URL || defaultAppUrl).replace(/\/+$/, ''),
  vercelUrl: process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_change_me',
  defaultAdminEmail: (process.env.DEFAULT_ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase(),
  defaultPassword: process.env.DEFAULT_PASSWORD || 'Admin@123',
  adminEmails: parseCsvList(process.env.ADMIN_EMAILS || 'admin@gmail.com'),
  qrIntervalSeconds: parseInt(process.env.QR_INTERVAL_SECONDS || '15', 10),
  smtpHost: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass: (process.env.SMTP_PASS || '').trim(),
  smtpFrom: (process.env.SMTP_FROM || '').trim(),
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  otpExpiresMinutes: Math.max(1, Math.min(30, parseInt(process.env.OTP_EXPIRES_MINUTES || '5', 10) || 5)),
  submitRateLimitWindowMinutes: Math.max(1, Math.min(60, parseInt(process.env.SUBMIT_RATE_LIMIT_WINDOW_MINUTES || '5', 10) || 5)),
  submitRateLimitIpMax: Math.max(30, parseInt(process.env.SUBMIT_RATE_LIMIT_IP_MAX || '300', 10) || 300),
  submitRateLimitDeviceMax: Math.max(3, parseInt(process.env.SUBMIT_RATE_LIMIT_DEVICE_MAX || '15', 10) || 15),
  disableSubmitRateLimit: process.env.DISABLE_SUBMIT_RATE_LIMIT === 'true' && (process.env.NODE_ENV || (process.env.VERCEL ? 'production' : 'development')) !== 'production',
};

config.isProduction = config.nodeEnv === 'production';
config.isDevelopment = config.nodeEnv === 'development';

module.exports = config;
