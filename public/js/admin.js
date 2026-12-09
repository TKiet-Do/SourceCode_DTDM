(function () {
  const loadingState = document.getElementById('loadingState');
  const adminApp = document.getElementById('adminApp');
  const globalAlert = document.getElementById('globalAlert');

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showAlert(msg, type) {
    globalAlert.textContent = msg;
    globalAlert.className = 'rounded-xl p-3.5 text-sm font-medium ' +
      (type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200');
    globalAlert.classList.remove('hidden');
    setTimeout(() => globalAlert.classList.add('hidden'), 5000);
  }

  function fmtDate(d) {
    if (!d) return '-';
    return new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  }

  async function api(url, opts) {
    const res = await fetch(url, Object.assign({ credentials: 'include' }, opts || {}));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Thao tác thất bại.');
    return data;
  }

  function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === name);
    });
    ['overview', 'users', 'sessions', 'settings'].forEach(t => {
      document.getElementById('tab-' + t).classList.toggle('hidden', t !== name);
    });
    if (name === 'overview') loadOverview();
    if (name === 'users') loadUsers();
    if (name === 'sessions') { loadSessions(); loadRiskAlerts(); }
    if (name === 'settings') { loadOverview(); loadLogs(); }
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  async function loadOverview() {
    try {
      const data = await api('/api/admin/overview');
      const s = data.stats;
      document.getElementById('statUsers').textContent = s.usersTotal;
      document.getElementById('statUsersSub').textContent =
        `${s.adminsCount} Admin · ${s.lecturersCount} GV (${s.editLecturersCount || 0} Thay đổi, ${s.viewLecturersCount || 0} Chỉ xem, ${s.noneLecturersCount || 0} Không quyền)`;
      document.getElementById('statSessions').textContent = s.sessionsTotal;
      document.getElementById('statSessionsSub').textContent = `${s.openSessions} buổi đang mở`;
      document.getElementById('statAttendance').textContent = s.attendanceTotal;
      document.getElementById('statHosting').textContent = data.system.hosting;
      document.getElementById('statDb').textContent = `MongoDB Atlas: Kết nối (${data.system.nodeVersion})`;
      const mailEl = document.getElementById('statMail');
      if (mailEl && data.system.mail) {
        mailEl.textContent = `Email OTP: ${data.system.mail.message}`;
        mailEl.className = data.system.mail.configured
          ? 'text-xs text-emerald-600 font-medium mt-1'
          : 'text-xs text-amber-600 font-medium mt-1';
      }
      const highR = s.highRiskCount || 0;
      const medR = s.mediumRiskCount || 0;
      if (document.getElementById('statRiskAlerts')) {
        document.getElementById('statRiskAlerts').textContent = String(highR + medR);
        document.getElementById('statRiskAlertsSub').textContent = `Cao: ${highR} · Trung bình: ${medR}`;
      }
      if (document.getElementById('statAdminLatency')) {
        document.getElementById('statAdminLatency').textContent = s.avgLivenessLatencyMs != null ? `${s.avgLivenessLatencyMs} ms` : '—';
      }
      document.getElementById('maintenanceToggle').checked = Boolean(data.settings.maintenanceMode);
      document.getElementById('announcementInput').value = data.settings.announcement || '';
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  async function loadUsers() {
    const role = document.getElementById('filterRole').value;
    const permission = document.getElementById('filterPermission').value;
    const q = document.getElementById('searchUsersInput').value.trim();
    const params = new URLSearchParams();
    if (role) params.set('role', role);
    if (permission) params.set('permission', permission);
    if (q) params.set('q', q);
    try {
      const data = await api('/api/admin/users?' + params.toString());
      const tbody = document.getElementById('usersTableBody');
      if (!data.users.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-6 text-center text-gray-500">Không có tài khoản nào.</td></tr>';
        return;
      }
      tbody.innerHTML = data.users.map(u => {
        const isAdmin = u.role === 'admin';
        const perm = isAdmin ? 'edit' : (u.permission || 'edit');
        const permCell = isAdmin
          ? '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#F3EFFB] text-[#6B46A8]">Toàn quyền (Admin)</span>'
          : `<select data-uid="${esc(u._id)}" class="perm-select px-2 py-1 border border-gray-300 rounded text-xs bg-white">
              <option value="edit" ${perm === 'edit' ? 'selected' : ''}>Thay đổi</option>
              <option value="view" ${perm === 'view' ? 'selected' : ''}>Chỉ xem</option>
              <option value="none" ${perm === 'none' ? 'selected' : ''}>Không có quyền</option>
            </select>`;
        const statusBadge = u.disabled
          ? '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">Đã khóa</span>'
          : '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">Hoạt động</span>';
        return `
          <tr>
            <td class="px-3 py-2.5 font-medium text-gray-900">${esc(u.name)}</td>
            <td class="px-3 py-2.5 text-gray-700">${esc(u.email)}</td>
            <td class="px-3 py-2.5">
              <select data-uid="${esc(u._id)}" class="role-select px-2 py-1 border border-gray-300 rounded text-xs bg-white">
                <option value="admin" ${isAdmin ? 'selected' : ''}>Admin</option>
                <option value="lecturer" ${!isAdmin ? 'selected' : ''}>Giảng viên</option>
              </select>
            </td>
            <td class="px-3 py-2.5">${permCell}</td>
            <td class="px-3 py-2.5">${statusBadge}</td>
            <td class="px-3 py-2.5 text-right space-x-2">
              <button type="button" data-uid="${esc(u._id)}" data-disabled="${u.disabled ? '1' : '0'}" class="toggle-lock-btn text-xs font-semibold px-2.5 py-1 rounded border ${u.disabled ? 'border-emerald-300 text-emerald-700' : 'border-amber-300 text-amber-700'}">${u.disabled ? 'Mở khóa' : 'Khóa'}</button>
              <button type="button" data-uid="${esc(u._id)}" class="reset-pwd-btn text-xs font-semibold px-2.5 py-1 rounded border border-gray-300 text-gray-700">Đặt lại MK</button>
              <button type="button" data-uid="${esc(u._id)}" class="del-user-btn text-xs font-semibold px-2.5 py-1 rounded border border-red-200 text-red-600">Xóa</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.role-select').forEach(sel => {
        sel.addEventListener('change', async () => {
          try {
            await api(`/api/admin/users/${sel.dataset.uid}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ role: sel.value })
            });
            showAlert('Đã cập nhật vai trò người dùng.');
            loadUsers();
          } catch (err) {
            showAlert(err.message, 'error');
            loadUsers();
          }
        });
      });

      tbody.querySelectorAll('.perm-select').forEach(sel => {
        sel.addEventListener('change', async () => {
          try {
            await api(`/api/admin/users/${sel.dataset.uid}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ permission: sel.value })
            });
            const labels = { edit: 'Thay đổi', view: 'Chỉ xem', none: 'Không có quyền' };
            showAlert(`Đã cập nhật quyền giảng viên thành "${labels[sel.value] || sel.value}".`);
          } catch (err) {
            showAlert(err.message, 'error');
            loadUsers();
          }
        });
      });

      tbody.querySelectorAll('.toggle-lock-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const nextDisabled = btn.dataset.disabled !== '1';
          try {
            await api(`/api/admin/users/${btn.dataset.uid}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ disabled: nextDisabled })
            });
            showAlert(nextDisabled ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
            loadUsers();
          } catch (err) {
            showAlert(err.message, 'error');
          }
        });
      });

      tbody.querySelectorAll('.reset-pwd-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pwd = window.prompt('Nhập mật khẩu mới (tối thiểu 6 ký tự):');
          if (!pwd) return;
          try {
            await api(`/api/admin/users/${btn.dataset.uid}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ newPassword: pwd })
            });
            showAlert('Đã đặt lại mật khẩu thành công.');
          } catch (err) {
            showAlert(err.message, 'error');
          }
        });
      });

      tbody.querySelectorAll('.del-user-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Bạn chắc chắn muốn xóa tài khoản này?')) return;
          try {
            await api(`/api/admin/users/${btn.dataset.uid}`, { method: 'DELETE' });
            showAlert('Đã xóa tài khoản.');
            loadUsers();
          } catch (err) {
            showAlert(err.message, 'error');
          }
        });
      });
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  async function loadSessions() {
    try {
      const data = await api('/api/admin/sessions');
      const tbody = document.getElementById('sessionsTableBody');
      if (!data.sessions.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-6 text-center text-gray-500">Chưa có buổi điểm danh nào.</td></tr>';
        return;
      }
      tbody.innerHTML = data.sessions.map(s => {
        const isOpen = s.status === 'open' && (!s.endsAt || new Date(s.endsAt) > new Date());
        const badge = isOpen
          ? '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">Đang mở</span>'
          : '<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">Đã đóng</span>';
        return `
          <tr>
            <td class="px-3 py-2.5 font-medium text-gray-900">${esc(s.classCode)} - ${esc(s.className)}</td>
            <td class="px-3 py-2.5 text-gray-600">${esc(s.lecturerName)}<div class="text-xs text-gray-400">${esc(s.lecturerEmail)}</div></td>
            <td class="px-3 py-2.5 text-gray-600">${fmtDate(s.startedAt)}</td>
            <td class="px-3 py-2.5 font-semibold">${s.attendanceCount || 0}</td>
            <td class="px-3 py-2.5">${badge}</td>
            <td class="px-3 py-2.5 text-right space-x-2">
              <a href="/api/sessions/${esc(s._id)}/export" class="text-xs font-semibold px-2.5 py-1 rounded border border-[#6B46A8] text-[#6B46A8] hover:bg-[#F3EFFB]">Xuất CSV</a>
              <button type="button" data-sid="${esc(s._id)}" data-next="${s.status === 'open' ? 'closed' : 'open'}" class="toggle-sess-btn text-xs font-semibold px-2.5 py-1 rounded border border-gray-300 text-gray-700">${s.status === 'open' ? 'Đóng' : 'Mở lại'}</button>
              <button type="button" data-sid="${esc(s._id)}" class="del-sess-btn text-xs font-semibold px-2.5 py-1 rounded border border-red-200 text-red-600">Xóa</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.toggle-sess-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await api(`/api/admin/sessions/${btn.dataset.sid}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: btn.dataset.next })
            });
            showAlert('Đã cập nhật trạng thái buổi điểm danh.');
            loadSessions();
          } catch (err) {
            showAlert(err.message, 'error');
          }
        });
      });

      tbody.querySelectorAll('.del-sess-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!window.confirm('Xóa buổi này sẽ xóa toàn bộ lượt điểm danh của buổi. Tiếp tục?')) return;
          try {
            await api(`/api/admin/sessions/${btn.dataset.sid}`, { method: 'DELETE' });
            showAlert('Đã xóa buổi điểm danh.');
            loadSessions();
          } catch (err) {
            showAlert(err.message, 'error');
          }
        });
      });
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  async function loadRiskAlerts() {
    const tbody = document.getElementById('riskAlertsTableBody');
    if (!tbody) return;
    try {
      const data = await api('/api/admin/risk-alerts');
      if (!data.alerts || !data.alerts.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-6 text-center text-gray-500">Không có cảnh báo rủi ro nào.</td></tr>';
        return;
      }
      tbody.innerHTML = data.alerts.map(a => {
        const badge = a.riskLevel === 'high'
          ? `<span class="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">Cao (${a.riskScore})</span>`
          : `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">TB (${a.riskScore})</span>`;
        return `
          <tr>
            <td class="px-3 py-2 text-gray-500 whitespace-nowrap">${fmtDate(a.scannedAt)}</td>
            <td class="px-3 py-2 font-medium text-gray-800">${esc(a.name)} (${esc(a.mssv)})</td>
            <td class="px-3 py-2 text-gray-700">${esc(a.classCode || '-')}</td>
            <td class="px-3 py-2">${badge}</td>
            <td class="px-3 py-2 text-gray-600">${esc((a.riskReasons || []).join('; '))}</td>
            <td class="px-3 py-2 text-gray-500">${esc(a.clientIp || '-')}</td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  async function loadLogs() {
    try {
      const data = await api('/api/admin/audit-logs');
      const tbody = document.getElementById('logsTableBody');
      if (!data.logs.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-3 py-6 text-center text-gray-500">Chưa có nhật ký.</td></tr>';
        return;
      }
      tbody.innerHTML = data.logs.map(l => `
        <tr>
          <td class="px-3 py-2 text-gray-500 whitespace-nowrap">${fmtDate(l.createdAt)}</td>
          <td class="px-3 py-2 font-medium text-gray-800">${esc(l.actorEmail)}</td>
          <td class="px-3 py-2 font-mono text-[#6B46A8]">${esc(l.action)}</td>
          <td class="px-3 py-2 text-gray-700">${esc(l.target)}</td>
          <td class="px-3 py-2 text-gray-500">${esc(l.details)}</td>
          <td class="px-3 py-2 text-gray-500">${esc(l.ip)}</td>
        </tr>
      `).join('');
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  const newUserRoleEl = document.getElementById('newUserRole');
  const newUserPermEl = document.getElementById('newUserPermission');
  if (newUserRoleEl && newUserPermEl) {
    const syncPermSelect = () => {
      const isAdmin = newUserRoleEl.value === 'admin';
      newUserPermEl.disabled = isAdmin;
      if (isAdmin) newUserPermEl.value = 'edit';
    };
    newUserRoleEl.addEventListener('change', syncPermSelect);
    syncPermSelect();
  }

  document.getElementById('createUserForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const role = document.getElementById('newUserRole').value;
      const permission = role === 'admin' ? 'edit' : document.getElementById('newUserPermission').value;
      await api('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('newUserName').value.trim(),
          email: document.getElementById('newUserEmail').value.trim(),
          role,
          permission,
          password: document.getElementById('newUserPass').value
        })
      });
      e.target.reset();
      if (newUserPermEl) { newUserPermEl.disabled = false; newUserPermEl.value = 'edit'; }
      showAlert('Đã tạo tài khoản mới.');
      loadUsers();
    } catch (err) {
      showAlert(err.message, 'error');
    }
  });

  document.getElementById('settingsForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      await api('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maintenanceMode: document.getElementById('maintenanceToggle').checked,
          announcement: document.getElementById('announcementInput').value.trim()
        })
      });
      showAlert('Đã lưu cấu hình vận hành.');
    } catch (err) {
      showAlert(err.message, 'error');
    }
  });

  document.getElementById('searchUsersBtn').addEventListener('click', loadUsers);
  document.getElementById('filterRole').addEventListener('change', loadUsers);
  document.getElementById('filterPermission').addEventListener('change', loadUsers);
  document.getElementById('refreshSessionsBtn').addEventListener('click', loadSessions);
  document.getElementById('refreshLogsBtn').addEventListener('click', loadLogs);
  if (document.getElementById('refreshRiskBtn')) {
    document.getElementById('refreshRiskBtn').addEventListener('click', loadRiskAlerts);
  }

  document.getElementById('logoutBtn').addEventListener('click', () => {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
      .finally(() => window.location.replace('/login'));
  });

  fetch('/api/me', { credentials: 'include' })
    .then(r => (r.ok ? r.json() : null))
    .then(d => {
      if (!d || !d.user || d.user.role !== 'admin') {
        window.location.replace('/login');
        return;
      }
      document.getElementById('adminIdentity').textContent = `${d.user.name} (${d.user.email})`;
      loadingState.classList.add('hidden');
      adminApp.classList.remove('hidden');
      loadOverview();
    })
    .catch(() => window.location.replace('/login'));
})();
