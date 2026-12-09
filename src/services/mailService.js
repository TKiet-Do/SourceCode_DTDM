const dns = require('dns').promises;
const nodemailer = require('nodemailer');
const config = require('../config/env');

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getMailStatus() {
  if (config.resendApiKey) {
    return {
      configured: true,
      provider: 'Resend API',
      message: 'Sẵn sàng gửi OTP (Resend HTTPS API)'
    };
  }
  if (config.smtpUser && config.smtpPass) {
    return {
      configured: true,
      provider: 'SMTP',
      message: `Sẵn sàng gửi OTP (${config.smtpHost}:${config.smtpPort} • ${config.smtpUser})`
    };
  }
  return {
    configured: false,
    provider: 'none',
    message: 'Chưa cấu hình SMTP_USER / SMTP_PASS hoặc RESEND_API_KEY'
  };
}

function buildOtpMailData(toEmail, otp, expiresMinutes, recipientName) {
  const safeName = escapeHtml(recipientName || toEmail);
  const safeEmail = escapeHtml(toEmail);
  const safeOtp = escapeHtml(otp);
  return {
    subject: `[TDMU Điểm danh] Mã OTP đặt lại mật khẩu: ${otp}`,
    text: [
      `Xin chào ${recipientName || toEmail},`,
      '',
      `Mã OTP đặt lại mật khẩu cho tài khoản ${toEmail} là: ${otp}`,
      `Mã OTP có hiệu lực trong ${expiresMinutes} phút. Không chia sẻ mã này cho bất kỳ ai.`,
      '',
      'Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.'
    ].join('\n'),
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:14px;background:#ffffff;color:#111827;">
        <div style="font-size:13px;font-weight:700;color:#6B46A8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">Hệ thống Điểm danh QR TDMU</div>
        <h2 style="margin:0 0 12px;font-size:20px;color:#111827;">Mã xác nhận đặt lại mật khẩu</h2>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#374151;">Xin chào <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#374151;">Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản <strong>${safeEmail}</strong>. Vui lòng nhập mã OTP 6 chữ số bên dưới:</p>
        <div style="font-size:32px;font-weight:800;letter-spacing:8px;color:#6B46A8;background:#F3EFFB;border:1px solid #DDD6FE;padding:16px 12px;text-align:center;border-radius:10px;margin:18px 0;">${safeOtp}</div>
        <p style="margin:0 0 8px;font-size:13px;color:#4B5563;">Mã OTP có hiệu lực trong <strong>${expiresMinutes} phút</strong>. Tuyệt đối không chia sẻ mã này cho người khác.</p>
        <p style="margin:0;font-size:12px;color:#9CA3AF;">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.</p>
      </div>
    `
  };
}

async function sendViaResend(toEmail, mailData) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const fromAddress = config.smtpFrom || 'TDMU Diem Danh <onboarding@resend.dev>';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [toEmail],
        subject: mailData.subject,
        text: mailData.text,
        html: mailData.html
      })
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const err = new Error(body.message || `Resend từ chối gửi email (HTTP ${res.status}).`);
      err.statusCode = 502;
      throw err;
    }
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Kết nối tới dịch vụ gửi email Resend quá thời gian.');
      timeoutErr.statusCode = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaSmtp(toEmail, mailData) {
  const isGmail = /gmail\.com$/i.test(config.smtpHost);
  const rawPass = config.smtpPass;
  const normalizedPass = isGmail ? rawPass.replace(/\s+/g, '') : rawPass;

  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpPort === 465,
    auth: {
      user: config.smtpUser,
      pass: normalizedPass
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  });

  const fromAddress = config.smtpFrom || `"Hệ thống Điểm danh QR TDMU" <${config.smtpUser}>`;
  try {
    await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: mailData.subject,
      text: mailData.text,
      html: mailData.html
    });
  } catch (err) {
    if (err && (err.code === 'EAUTH' || err.responseCode === 535)) {
      const authErr = new Error('Xác thực SMTP thất bại (sai SMTP_USER hoặc App Password SMTP_PASS).');
      authErr.statusCode = 502;
      authErr.cause = err;
      throw authErr;
    }
    const netErr = new Error('Không thể gửi email qua máy chủ SMTP. Vui lòng kiểm tra cấu hình SMTP.');
    netErr.statusCode = 502;
    netErr.cause = err;
    throw netErr;
  }
}

async function sendDirectMxEmail(toEmail, mailData) {
  const domain = toEmail.split('@')[1];
  const mxRecords = await dns.resolveMx(domain);
  if (!mxRecords || !mxRecords.length) {
    const err = new Error('Không tìm thấy máy chủ nhận thư (MX) cho email này.');
    err.statusCode = 502;
    throw err;
  }
  mxRecords.sort((a, b) => a.priority - b.priority);

  let lastErr = null;
  for (const mx of mxRecords.slice(0, 2)) {
    const transporter = nodemailer.createTransport({
      host: mx.exchange,
      port: 25,
      secure: false,
      tls: { rejectUnauthorized: false },
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 5000
    });
    try {
      await transporter.sendMail({
        from: '"Điểm danh QR TDMU" <noreply@tdmu-diemdanh.local>',
        to: toEmail,
        subject: mailData.subject,
        text: mailData.text,
        html: mailData.html
      });
      return;
    } catch (err) {
      lastErr = err;
    }
  }
  const err = new Error('Máy chủ chưa cấu hình SMTP_USER / SMTP_PASS nên không thể gửi email trực tiếp qua cổng 25.');
  err.statusCode = 503;
  err.cause = lastErr;
  throw err;
}

async function sendOtpEmail(toEmail, otp, expiresMinutes, recipientName) {
  const mailData = buildOtpMailData(toEmail, otp, expiresMinutes, recipientName);
  if (config.resendApiKey) {
    await sendViaResend(toEmail, mailData);
    return 'Resend API';
  }
  if (config.smtpUser && config.smtpPass) {
    await sendViaSmtp(toEmail, mailData);
    return 'SMTP';
  }
  if (config.isVercel) {
    const err = new Error(
      'Chưa cấu hình dịch vụ gửi email (SMTP_USER / SMTP_PASS hoặc RESEND_API_KEY) trên Vercel. Vui lòng cấu hình biến môi trường hoặc liên hệ Quản trị viên đặt lại mật khẩu tại /admin.'
    );
    err.statusCode = 503;
    throw err;
  }
  await sendDirectMxEmail(toEmail, mailData);
  return 'Direct MX';
}

module.exports = { getMailStatus, buildOtpMailData, sendOtpEmail };
