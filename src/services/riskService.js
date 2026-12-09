const BOT_UA_RE = /(headless|selenium|puppeteer|playwright|phantomjs|curl|wget|python-requests|httpclient)/i;

/**
 * Computes a Fraud Risk Score (0-100) for an attendance submission based on
 * velocity, network/fingerprint clustering, geofence edge proximity, QR slot lag,
 * and client integrity signals.
 */
async function evaluateAttendanceRisk({
  db,
  session,
  clientIp = '',
  userAgent = '',
  screenRes = '',
  fillDurationMs = null,
  distanceMeters = null,
  qrSlotLag = 0,
}) {
  let score = 0;
  const reasons = [];

  // 1. Velocity anomaly (too fast for human form completion or near expiry)
  if (typeof fillDurationMs === 'number' && Number.isFinite(fillDurationMs)) {
    if (fillDurationMs >= 0 && fillDurationMs < 1500) {
      score += 35;
      reasons.push('Phản hồi quá nhanh (< 1.5s)');
    } else if (fillDurationMs > 75000) {
      score += 10;
      reasons.push('Gửi sát ngưỡng hết hạn phiên quét');
    }
  }

  // 2. Client integrity check
  if (!userAgent || BOT_UA_RE.test(userAgent)) {
    score += 40;
    reasons.push('Nghi ngờ trình duyệt tự động hoặc công cụ giả lập');
  }
  if (!screenRes) {
    score += 10;
    reasons.push('Thiếu thông tin độ phân giải màn hình thiết bị');
  }

  // 3. QR grace slot lag
  if (qrSlotLag > 0) {
    score += 10;
    reasons.push('Quét mã QR ở chu kỳ trễ');
  }

  // 4. Geo-fence boundary proximity
  const radius = session && session.geoFence && session.geoFence.enabled
    ? (session.geoFence.radiusMeters || 100)
    : 0;
  if (radius > 0 && typeof distanceMeters === 'number' && Number.isFinite(distanceMeters)) {
    if (distanceMeters > radius * 0.8) {
      score += 15;
      reasons.push(`Vị trí ở sát rìa vùng lớp (${distanceMeters}m/${radius}m)`);
    }
  }

  // 5. Same IP + identical device fingerprint burst (proxy attendance pattern)
  if (db && session && session._id && clientIp) {
    try {
      const windowStart = new Date(Date.now() - 30 * 1000);
      const recentSameIp = await db.collection('attendance')
        .find(
          { sessionId: session._id, clientIp, scannedAt: { $gte: windowStart } },
          { projection: { userAgent: 1, screenRes: 1 } }
        )
        .limit(20)
        .toArray();

      const sameFingerprint = recentSameIp.filter(
        r => r.userAgent && r.userAgent === userAgent && r.screenRes && r.screenRes === screenRes
      );
      if (sameFingerprint.length >= 1) {
        score += 35;
        reasons.push('Cùng IP và cấu hình thiết bị vừa điểm danh trong 30s');
      } else if (recentSameIp.length >= 8) {
        score += 15;
        reasons.push('Lưu lượng đột biến từ cùng 1 IP');
      }
    } catch {
      // Non-fatal: skip clustering check if query fails
    }
  }

  const riskScore = Math.max(0, Math.min(100, score));
  let riskLevel = 'low';
  if (riskScore >= 55) riskLevel = 'high';
  else if (riskScore >= 25) riskLevel = 'medium';

  return { riskScore, riskLevel, riskReasons: reasons };
}

module.exports = { evaluateAttendanceRisk };
