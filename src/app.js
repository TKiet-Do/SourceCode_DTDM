const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const config = require('./config/env');
const { connectDb, getDb } = require('./config/db');
const { COOKIE } = require('./middleware/auth');

const authRoutes = require('./routes/authRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const statsRoutes = require('./routes/statsRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", 'https://cdn.tailwindcss.com', 'https://cdn.jsdelivr.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      connectSrc: ["'self'", 'https://cdn.jsdelivr.net', 'https://storage.googleapis.com'],
      workerSrc: ["'self'", 'blob:'],
      imgSrc: ["'self'", 'data:'],
      upgradeInsecureRequests: config.isProduction ? [] : null,
    }
  }
}));

const allowedOrigins = [config.appUrl, config.vercelUrl].filter(Boolean);
app.use(cors({
  origin: config.isProduction
    ? (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        return cb(null, false);
      }
    : true,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

const pub = path.join(__dirname, '..', 'public');
app.use(express.static(pub));

app.get('/health', async (req, res) => {
  try {
    await connectDb(config.mongodbUri);
    res.json({ ok: true, db: 'connected', hosting: config.isVercel ? 'vercel' : 'node' });
  } catch (err) {
    res.status(503).json({ ok: false, db: 'disconnected', message: err.message });
  }
});

app.use('/api', async (req, res, next) => {
  try {
    await connectDb(config.mongodbUri);
    next();
  } catch (err) {
    console.error('DB connection error:', err.message);
    res.status(503).json({ message: 'Không thể kết nối cơ sở dữ liệu MongoDB Atlas.' });
  }
});

app.use('/api', async (req, res, next) => {
  const openPaths = ['/auth/login', '/auth/logout', '/auth/me'];
  if (openPaths.includes(req.path) || req.path.startsWith('/admin')) {
    return next();
  }
  try {
    const settings = await getDb().collection('system_settings').findOne({ _id: 'global' });
    if (settings && settings.maintenanceMode) {
      const token = req.cookies && req.cookies[COOKIE];
      if (token) {
        try {
          const decoded = jwt.verify(token, config.jwtSecret);
          if (decoded && decoded.role === 'admin') return next();
        } catch {}
      }
      return res.status(503).json({ message: 'Hệ thống đang bảo trì. Vui lòng quay lại sau.' });
    }
    next();
  } catch {
    next();
  }
});

app.get('/api/system-status', async (req, res) => {
  try {
    const doc = await getDb().collection('system_settings').findOne({ _id: 'global' });
    res.json({
      maintenanceMode: Boolean(doc && doc.maintenanceMode),
      announcement: (doc && doc.announcement) || ''
    });
  } catch {
    res.json({ maintenanceMode: false, announcement: '' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', statsRoutes);

app.get('/login', (req, res) => res.sendFile(path.join(pub, 'login.html')));
app.get('/lecturer', (req, res) => res.redirect('/'));
app.get('/admin', (req, res) => res.sendFile(path.join(pub, 'admin.html')));
app.get('/scan', (req, res) => res.sendFile(path.join(pub, 'scan.html')));
app.get('/change-password', (req, res) => res.sendFile(path.join(pub, 'change-password.html')));
app.use((req, res) => res.sendFile(path.join(pub, 'index.html')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Lỗi hệ thống.' });
});

module.exports = app;
