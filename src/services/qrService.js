const crypto = require('crypto');
const os = require('os');
const { execSync } = require('child_process');
const QRCode = require('qrcode');

const VIRTUAL_IFACE_RE = /vmware|virtualbox|vbox|vethernet|hyper-v|wsl|loopback|bluetooth|docker|npcap|tailscale|zerotier/i;
let cachedLanIp = { ip: null, expiresAt: 0 };

function getWindowsActiveGatewayIp() {
  if (process.platform !== 'win32') return null;
  try {
    const out = execSync('ipconfig', { encoding: 'utf8', timeout: 1500, windowsHide: true });
    const blocks = out.split(/\r?\n(?=\S)/);
    const matches = [];
    for (const block of blocks) {
      if (VIRTUAL_IFACE_RE.test(block)) continue;
      const ipMatch = block.match(/IPv4 Address[^:]*:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)/i);
      const gwMatch = block.match(/Default Gateway[^:]*:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)/i);
      if (!ipMatch || !gwMatch) continue;
      const ip = ipMatch[1].trim();
      if (ip.startsWith('169.254.')) continue;
      const isWifi = /wireless|wi-?fi|wlan/i.test(block);
      matches.push({ ip, priority: isWifi ? 0 : 1 });
    }
    matches.sort((a, b) => a.priority - b.priority);
    return matches.length ? matches[0].ip : null;
  } catch {
    return null;
  }
}

function getLocalLanIp() {
  const now = Date.now();
  if (cachedLanIp.ip && now < cachedLanIp.expiresAt) return cachedLanIp.ip;

  const activeGwIp = getWindowsActiveGatewayIp();
  if (activeGwIp) {
    cachedLanIp = { ip: activeGwIp, expiresAt: now + 15000 };
    return activeGwIp;
  }

  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, addrs] of Object.entries(ifaces)) {
    if (VIRTUAL_IFACE_RE.test(name)) continue;
    for (const addr of addrs || []) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (addr.address.startsWith('169.254.')) continue;
      const isHostOnlyLike = /^192\.168\.(56|137)\.1$/.test(addr.address);
      const priority = /wi-?fi|wlan|wireless/i.test(name) ? 0 : (/ethernet/i.test(name) ? (isHostOnlyLike ? 3 : 1) : 2);
      candidates.push({ address: addr.address, priority });
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  const picked = candidates.length ? candidates[0].address : null;
  cachedLanIp = { ip: picked, expiresAt: now + 15000 };
  return picked;
}

function getAppBaseUrl(req, config) {
  const host = req && req.get && req.get('host');
  if (host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) {
    const protoHeader = req.headers && req.headers['x-forwarded-proto'];
    const proto = (typeof protoHeader === 'string' && protoHeader.split(',')[0].trim()) || req.protocol || 'https';
    return `${proto}://${host}`;
  }
  if (config.isProduction && !/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.)/.test(config.appUrl)) {
    return config.appUrl;
  }
  const lanIp = getLocalLanIp();
  if (lanIp) return `http://${lanIp}:${config.port}`;
  return config.appUrl;
}

function generateSecret() {
  return crypto.randomBytes(32).toString('hex');
}

function getCurrentSlot(intervalSeconds, startedAtMs = 0, nowMs = Date.now()) {
  if (startedAtMs > 0) {
    return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000 / intervalSeconds));
  }
  return Math.floor(nowMs / 1000 / intervalSeconds);
}

function createToken(sessionId, secret, slot) {
  const payload = `${sessionId}.${slot}`;
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token, session, intervalSeconds, nowMs = Date.now()) {
  if (!token || typeof token !== 'string') return { valid: false, message: 'Mã QR không hợp lệ.' };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, message: 'Mã QR không hợp lệ.' };
  let payload;
  try {
    payload = Buffer.from(parts[0], 'base64url').toString('utf8');
  } catch {
    return { valid: false, message: 'Mã QR không hợp lệ.' };
  }
  const lastDot = payload.lastIndexOf('.');
  if (lastDot <= 0) return { valid: false, message: 'Mã QR không hợp lệ.' };
  const sessionId = payload.slice(0, lastDot);
  const slotStr = payload.slice(lastDot + 1);
  if (!/^\d+$/.test(slotStr)) return { valid: false, message: 'Mã QR không hợp lệ.' };
  if (sessionId !== String(session._id)) return { valid: false, message: 'Mã QR không khớp buổi điểm danh.' };
  const expectedSig = crypto.createHmac('sha256', session.secret).update(payload).digest('base64url');
  const aBuf = Buffer.from(parts[1], 'utf8');
  const eBuf = Buffer.from(expectedSig, 'utf8');
  if (aBuf.length !== eBuf.length || !crypto.timingSafeEqual(aBuf, eBuf)) {
    return { valid: false, message: 'Chữ ký mã QR không hợp lệ.' };
  }
  const slot = parseInt(slotStr, 10);
  const startedAtMs = session && session.startedAt ? new Date(session.startedAt).getTime() : 0;
  const current = getCurrentSlot(intervalSeconds, startedAtMs, nowMs);
  if (slot !== current && slot !== current - 1) {
    return { valid: false, message: 'Mã QR đã hết hạn, hãy quét mã mới trên màn hình.' };
  }
  return { valid: true, slot, slotLag: Math.max(0, current - slot) };
}

async function generateQrDataUrl(url) {
  return QRCode.toDataURL(url, { errorCorrectionLevel: 'M', margin: 2, width: 320 });
}

module.exports = { generateSecret, getCurrentSlot, createToken, verifyToken, generateQrDataUrl, getAppBaseUrl, getLocalLanIp };
