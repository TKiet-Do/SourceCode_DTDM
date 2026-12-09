(function() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const forgotContainer = document.getElementById('forgotContainer');
  const forgotStep1Form = document.getElementById('forgotStep1Form');
  const forgotStep2Form = document.getElementById('forgotStep2Form');
  const forgotStep3Form = document.getElementById('forgotStep3Form');

  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const emailInput = document.getElementById('emailInput');
  const alertBox = document.getElementById('alertBox');
  const alertText = document.getElementById('alertText');
  const loginBtn = document.getElementById('loginBtn');
  const regBtn = document.getElementById('regBtn');
  const sendOtpBtn = document.getElementById('sendOtpBtn');
  const verifyOtpBtn = document.getElementById('verifyOtpBtn');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const resetPwdBtn = document.getElementById('resetPwdBtn');

  let forgotState = { email: '', otp: '' };
  let resendCountdownTimer = null;
  let expiryCountdownTimer = null;

  function showAlert(msg, type = 'error') {
    alertText.textContent = msg;
    alertBox.className = `alert alert-${type === 'success' ? 'success' : 'error'}`;
  }
  function hideAlert() { alertBox.classList.add('hidden'); }

  function clearOtpTimers() {
    if (resendCountdownTimer) { clearInterval(resendCountdownTimer); resendCountdownTimer = null; }
    if (expiryCountdownTimer) { clearInterval(expiryCountdownTimer); expiryCountdownTimer = null; }
  }

  function startResendCooldown(seconds) {
    if (resendCountdownTimer) clearInterval(resendCountdownTimer);
    let rem = Math.max(0, parseInt(seconds, 10) || 60);
    const updateBtn = () => {
      if (!resendOtpBtn) return;
      if (rem > 0) {
        resendOtpBtn.disabled = true;
        resendOtpBtn.style.opacity = '0.5';
        resendOtpBtn.style.cursor = 'not-allowed';
        resendOtpBtn.textContent = `Gửi lại OTP (${rem}s)`;
      } else {
        resendOtpBtn.disabled = false;
        resendOtpBtn.style.opacity = '1';
        resendOtpBtn.style.cursor = 'pointer';
        resendOtpBtn.textContent = 'Gửi lại OTP';
      }
    };
    updateBtn();
    resendCountdownTimer = setInterval(() => {
      rem -= 1;
      updateBtn();
      if (rem <= 0 && resendCountdownTimer) {
        clearInterval(resendCountdownTimer);
        resendCountdownTimer = null;
      }
    }, 1000);
  }

  function startOtpExpiryTimer(seconds) {
    if (expiryCountdownTimer) clearInterval(expiryCountdownTimer);
    let rem = Math.max(0, parseInt(seconds, 10) || 300);
    const el = document.getElementById('otpExpiryText');
    const render = () => {
      if (!el) return;
      if (rem <= 0) {
        el.textContent = 'OTP đã hết hạn';
        el.style.color = '#C62828';
        return;
      }
      const m = String(Math.floor(rem / 60)).padStart(2, '0');
      const s = String(rem % 60).padStart(2, '0');
      el.textContent = `${m}:${s}`;
      el.style.color = rem <= 60 ? '#C62828' : '#4C36A1';
    };
    render();
    expiryCountdownTimer = setInterval(() => {
      rem -= 1;
      render();
      if (rem <= 0 && expiryCountdownTimer) {
        clearInterval(expiryCountdownTimer);
        expiryCountdownTimer = null;
      }
    }, 1000);
  }

  function setForgotStep(step) {
    forgotStep1Form.classList.toggle('hidden', step !== 1);
    forgotStep2Form.classList.toggle('hidden', step !== 2);
    forgotStep3Form.classList.toggle('hidden', step !== 3);
    if (step === 1) {
      authSubtitle.textContent = 'Bước 1/3: Nhập email đã đăng ký để nhận mã OTP';
      setTimeout(() => document.getElementById('forgotEmail').focus(), 20);
    } else if (step === 2) {
      authSubtitle.textContent = 'Bước 2/3: Nhập mã OTP 6 chữ số từ hộp thư của bạn';
      document.getElementById('otpTargetEmail').textContent = forgotState.email;
      setTimeout(() => document.getElementById('forgotOtp').focus(), 20);
    } else if (step === 3) {
      authSubtitle.textContent = 'Bước 3/3: Thiết lập mật khẩu mới';
      document.getElementById('resetTargetEmail').textContent = forgotState.email;
      setTimeout(() => document.getElementById('forgotNewPwd').focus(), 20);
    }
  }

  function redirectByRole(user) {
    if (!user) return;
    if (user.role === 'admin') { window.location.href = '/admin'; return; }
    window.location.href = '/';
  }

  function switchMode(mode) {
    loginForm.classList.toggle('hidden', mode !== 'login');
    registerForm.classList.toggle('hidden', mode !== 'register');
    forgotContainer.classList.toggle('hidden', mode !== 'forgot');
    if (mode !== 'forgot') {
      clearOtpTimers();
    }
    if (mode === 'login') {
      authTitle.textContent = 'Chào mừng trở lại';
      authSubtitle.textContent = 'Đăng nhập bằng tài khoản Quản trị viên hoặc Giảng viên';
    } else if (mode === 'register') {
      authTitle.textContent = 'Đăng ký tài khoản Giảng viên';
      authSubtitle.textContent = 'Tự tạo tài khoản bằng bất kỳ email hợp lệ nào';
    } else {
      authTitle.textContent = 'Quên mật khẩu';
      setForgotStep(1);
    }
    hideAlert();
  }

  document.getElementById('toRegisterLink').addEventListener('click', e => {
    e.preventDefault();
    switchMode('register');
  });
  document.getElementById('toLoginLink').addEventListener('click', e => {
    e.preventDefault();
    switchMode('login');
  });
  document.getElementById('toForgotLink').addEventListener('click', e => {
    e.preventDefault();
    const typedEmail = emailInput.value.trim();
    if (typedEmail) document.getElementById('forgotEmail').value = typedEmail;
    switchMode('forgot');
  });
  ['backToLoginLink1', 'backToLoginLink2', 'backToLoginLink3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', e => { e.preventDefault(); switchMode('login'); });
  });
  document.getElementById('changeForgotEmailBtn').addEventListener('click', e => {
    e.preventDefault();
    hideAlert();
    clearOtpTimers();
    forgotState = { email: '', otp: '' };
    document.getElementById('forgotOtp').value = '';
    setForgotStep(1);
  });

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    hideAlert();
    loginBtn.disabled = true;
    loginBtn.textContent = 'Đang đăng nhập...';
    const email = emailInput.value.trim();
    const password = document.getElementById('passwordInput').value;
    const remember = document.getElementById('rememberInput').checked;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember })
      });
      const data = await res.json();
      if (!res.ok) { showAlert(data.message || 'Đăng nhập thất bại.'); return; }
      redirectByRole(data.user);
    } catch { showAlert('Không thể kết nối server.'); }
    finally { loginBtn.disabled = false; loginBtn.textContent = 'Đăng nhập'; }
  });

  async function compressAvatarFile(file) {
    if (!file || !file.type.startsWith('image/') || file.size <= 300 * 1024) return file;
    return new Promise(resolve => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => {
          resolve(blob ? new File([blob], 'avatar.jpg', { type: 'image/jpeg' }) : file);
        }, 'image/jpeg', 0.8);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    hideAlert();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirm').value;
    const avatarInput = document.getElementById('regAvatar');
    const rawAvatar = avatarInput && avatarInput.files && avatarInput.files[0];

    if (name.length < 2) {
      showAlert('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (password.length < 6) {
      showAlert('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (password !== confirm) {
      showAlert('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (rawAvatar && rawAvatar.size > 20 * 1024 * 1024) {
      showAlert('Ảnh đại diện gốc quá lớn (tối đa 20MB).');
      return;
    }

    regBtn.disabled = true;
    regBtn.textContent = 'Đang đăng ký...';
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      if (rawAvatar) {
        const compressed = await compressAvatarFile(rawAvatar);
        if (compressed.size > 2 * 1024 * 1024) {
          showAlert('Ảnh đại diện sau nén phải nhỏ hơn 2MB.');
          return;
        }
        formData.append('avatar', compressed);
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) { showAlert(data.message || 'Đăng ký thất bại.'); return; }
      redirectByRole(data.user);
    } catch { showAlert('Không thể kết nối server.'); }
    finally { regBtn.disabled = false; regBtn.textContent = 'Đăng ký'; }
  });

  async function requestOtpForEmail(email, triggerBtn, idleLabel) {
    hideAlert();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('Vui lòng nhập địa chỉ email hợp lệ đã đăng ký.');
      return;
    }
    triggerBtn.disabled = true;
    triggerBtn.textContent = 'Đang gửi OTP...';
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 && data.retryAfterSeconds) {
          startResendCooldown(data.retryAfterSeconds);
        }
        showAlert(data.message || 'Không thể gửi mã OTP.');
        return;
      }
      forgotState.email = email;
      forgotState.otp = '';
      document.getElementById('forgotOtp').value = '';
      setForgotStep(2);
      startResendCooldown(data.resendAfterSeconds || 60);
      startOtpExpiryTimer(data.expiresInSeconds || 300);
      showAlert(data.message || 'Mã OTP đã được gửi về email của bạn.', 'success');
    } catch {
      showAlert('Không thể kết nối server.');
    } finally {
      if (triggerBtn === sendOtpBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = idleLabel;
      } else if (!resendCountdownTimer) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = idleLabel;
      }
    }
  }

  forgotStep1Form.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
    requestOtpForEmail(email, sendOtpBtn, 'Gửi mã OTP');
  });

  resendOtpBtn.addEventListener('click', () => {
    if (!forgotState.email || resendOtpBtn.disabled) return;
    requestOtpForEmail(forgotState.email, resendOtpBtn, 'Gửi lại OTP');
  });

  const forgotOtpInput = document.getElementById('forgotOtp');
  forgotOtpInput.addEventListener('input', () => {
    forgotOtpInput.value = forgotOtpInput.value.replace(/\D+/g, '').slice(0, 6);
  });

  forgotStep2Form.addEventListener('submit', async e => {
    e.preventDefault();
    hideAlert();
    const otp = forgotOtpInput.value.trim();
    if (!/^\d{6}$/.test(otp)) {
      showAlert('Mã OTP phải gồm đúng 6 chữ số.');
      return;
    }
    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = 'Đang xác thực...';
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotState.email, otp })
      });
      const data = await res.json();
      if (!res.ok) { showAlert(data.message || 'Mã OTP không chính xác.'); return; }
      forgotState.otp = otp;
      clearOtpTimers();
      setForgotStep(3);
    } catch {
      showAlert('Không thể kết nối server.');
    } finally {
      verifyOtpBtn.disabled = false;
      verifyOtpBtn.textContent = 'Xác nhận mã OTP';
    }
  });

  forgotStep3Form.addEventListener('submit', async e => {
    e.preventDefault();
    hideAlert();
    const newPassword = document.getElementById('forgotNewPwd').value;
    const confirm = document.getElementById('forgotConfirmPwd').value;
    if (newPassword.length < 6) {
      showAlert('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirm) {
      showAlert('Mật khẩu xác nhận không khớp.');
      return;
    }
    resetPwdBtn.disabled = true;
    resetPwdBtn.textContent = 'Đang lưu mật khẩu...';
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotState.email,
          otp: forgotState.otp,
          newPassword
        })
      });
      const data = await res.json();
      if (!res.ok) { showAlert(data.message || 'Đặt lại mật khẩu thất bại.'); return; }
      const savedEmail = forgotState.email;
      forgotStep1Form.reset();
      forgotStep2Form.reset();
      forgotStep3Form.reset();
      forgotState = { email: '', otp: '' };
      clearOtpTimers();
      switchMode('login');
      document.getElementById('emailInput').value = savedEmail;
      document.getElementById('passwordInput').focus();
      showAlert(data.message || 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập.', 'success');
    } catch {
      showAlert('Không thể kết nối server.');
    } finally {
      resetPwdBtn.disabled = false;
      resetPwdBtn.textContent = 'Hoàn tất đặt lại mật khẩu';
    }
  });

  const eyeOpenSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeClosedSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.innerHTML = eyeOpenSvg;
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden ? eyeClosedSvg : eyeOpenSvg;
      btn.setAttribute('aria-label', isHidden ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu');
    });
  });

  fetch('/api/auth/me', { credentials: 'include' })
    .then(r => r.json())
    .then(d => { if (d.user) redirectByRole(d.user); })
    .catch(() => {});

  const urlMode = new URLSearchParams(window.location.search).get('mode');
  if (urlMode === 'register' || urlMode === 'forgot') {
    switchMode(urlMode);
  }
})();
