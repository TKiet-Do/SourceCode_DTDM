(function() {
  var authLoadingEl = document.getElementById('authLoadingState');
  var guestLandingEl = document.getElementById('guestLanding');
  var dashboardShellEl = document.getElementById('dashboardShell');
  var sidebarEl = document.getElementById('sidebarDrawer');
  var backdropEl = document.getElementById('sidebarBackdrop');
  var menuBtn = document.getElementById('mobileMenuBtn');
  var closeDrawerBtn = document.getElementById('closeDrawerBtn');
  var topbarTitleEl = document.getElementById('topbarTitle');
  var logoutBtn = document.getElementById('dashLogoutBtn');

  var navButtons = {
    home: document.getElementById('navHome'),
    classes: document.getElementById('navClasses'),
    qr: document.getElementById('navQr'),
    stats: document.getElementById('navStats'),
    profile: document.getElementById('navProfile')
  };

  var views = {
    home: document.getElementById('homeView'),
    classes: document.getElementById('classesView'),
    qr: document.getElementById('qrView'),
    stats: document.getElementById('statsView'),
    profile: document.getElementById('profileView')
  };

  var tabTitles = {
    home: 'Trang chủ',
    classes: 'Danh sách lớp',
    qr: 'Điểm danh QR',
    stats: 'Thống kê',
    profile: 'Thông tin cá nhân'
  };

  var currentUser = null;
  var currentStats = null;
  var allSessions = [];
  var classesViewMode = 'class';
  var selectedClassCode = null;
  var selectedClassSession = null;
  var activeQrSession = null;
  var autoRefreshTimer = null;
  var qrPollTimer = null;
  var qrCountdownTimer = null;
  var qrAttPollTimer = null;
  var qrRemaining = 0;
  var qrIntervalSec = 120;

  function formatVnDateTime(value) {
    if (!value) return '—';
    var d = new Date(value);
    if (isNaN(d.getTime())) return '—';
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(d);
    var map = {};
    parts.forEach(function(p) { map[p.type] = p.value; });
    return map.day + '/' + map.month + '/' + map.year + ' ' + map.hour + ':' + map.minute;
  }

  function formatVnTime(value) {
    if (!value) return '—';
    var d = new Date(value);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  }

  function showAppDialog(opts) {
    return new Promise(function(resolve) {
      var modal = document.getElementById('appDialogModal');
      var titleEl = document.getElementById('appDialogTitle');
      var msgEl = document.getElementById('appDialogMessage');
      var iconEl = document.getElementById('appDialogIcon');
      var cancelBtn = document.getElementById('appDialogCancelBtn');
      var confirmBtn = document.getElementById('appDialogConfirmBtn');
      if (!modal || !titleEl || !msgEl || !cancelBtn || !confirmBtn) {
        resolve(false);
        return;
      }

      var isConfirm = opts && opts.mode === 'confirm';
      var isDanger = !!(opts && opts.isDanger);
      titleEl.textContent = (opts && opts.title) || (isConfirm ? 'Xác nhận' : 'Thông báo');
      msgEl.textContent = (opts && opts.message) || '';
      cancelBtn.classList.toggle('hidden', !isConfirm);
      confirmBtn.textContent = (opts && opts.confirmText) || (isConfirm ? 'Xác nhận' : 'Đóng');

      iconEl.className = 'w-10 h-10 rounded-full flex items-center justify-center shrink-0 ' +
        (isDanger ? 'bg-red-50 text-red-600' : 'bg-[#F3EFFB] text-[#6B46A8]');
      confirmBtn.className = 'h-10 px-4 rounded-lg text-white text-sm font-semibold ' +
        (isDanger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#6B46A8] hover:bg-[#5a3a8a]');

      function cleanup(result) {
        modal.classList.add('hidden');
        cancelBtn.removeEventListener('click', onCancel);
        confirmBtn.removeEventListener('click', onConfirm);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        resolve(result);
      }
      function onCancel() { cleanup(false); }
      function onConfirm() { cleanup(true); }
      function onBackdrop(e) { if (e.target === modal) cleanup(false); }
      function onKey(e) { if (e.key === 'Escape') cleanup(false); }

      cancelBtn.addEventListener('click', onCancel);
      confirmBtn.addEventListener('click', onConfirm);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
      modal.classList.remove('hidden');
      confirmBtn.focus();
    });
  }

  function showConfirmModal(opts) {
    return showAppDialog(Object.assign({}, opts, { mode: 'confirm' }));
  }

  function showNoticeModal(opts) {
    return showAppDialog(Object.assign({}, opts, { mode: 'notice' }));
  }

  function isSessionOpen(s) {
    return !!(s && s.status === 'open' && (!s.endsAt || new Date(s.endsAt).getTime() > Date.now()));
  }

  function getEffectivePermission(user) {
    if (!user) return 'none';
    if (user.role === 'admin') return 'edit';
    return user.permission || 'edit';
  }

  function canEditData() {
    return getEffectivePermission(currentUser) === 'edit';
  }

  function hasNoPermission() {
    return Boolean(currentUser && currentUser.role !== 'admin' && getEffectivePermission(currentUser) === 'none');
  }

  function formatPermissionLabel(user) {
    if (!user) return 'Không có quyền';
    if (user.role === 'admin') return 'Quản trị viên (Toàn quyền)';
    var p = getEffectivePermission(user);
    if (p === 'edit') return 'Thay đổi (Toàn quyền)';
    if (p === 'view') return 'Chỉ xem';
    return 'Không có quyền';
  }

  function applyPermissionUI(user) {
    var noPerm = hasNoPermission();
    var editable = canEditData();
    var isAdmin = Boolean(user && user.role === 'admin');
    var p = getEffectivePermission(user);

    var navAdmin = document.getElementById('navAdminLink');
    if (navAdmin) navAdmin.classList.toggle('hidden', !isAdmin);

    var sidebarRole = document.getElementById('sidebarRoleLabel');
    if (sidebarRole) {
      if (isAdmin) sidebarRole.textContent = 'Quản trị viên';
      else if (p === 'edit') sidebarRole.textContent = 'Giảng viên • Thay đổi';
      else if (p === 'view') sidebarRole.textContent = 'Giảng viên • Chỉ xem';
      else sidebarRole.textContent = 'Giảng viên • Chưa cấp quyền';
    }

    ['home', 'classes', 'stats'].forEach(function(k) {
      if (navButtons[k]) navButtons[k].classList.toggle('hidden', noPerm);
    });
    if (navButtons.qr) navButtons.qr.classList.toggle('hidden', noPerm || !editable);
    if (navButtons.profile) navButtons.profile.classList.remove('hidden');

    var viewBanner = document.getElementById('viewOnlyBanner');
    if (viewBanner) viewBanner.classList.toggle('hidden', noPerm || editable);

    ['homeQuickQrBtn', 'homeOpenAllBtn', 'classesNewSessionBtn', 'profileSecurityCard', 'profileBackHomeBtn'].forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (id === 'profileBackHomeBtn') {
        el.classList.toggle('hidden', noPerm);
      } else {
        el.classList.toggle('hidden', noPerm || !editable);
      }
    });
  }

  function formatSecurityLabel(level) {
    var lv = parseInt(level, 10) || 1;
    if (lv === 2) return 'Bảo mật: Mức 2 (Cùng WiFi)';
    if (lv === 3) return 'Bảo mật: Mức 3 (WiFi + AI Quét mặt)';
    return 'Bảo mật: Mức 1 (QR cơ bản)';
  }

  function getDefaultTerm(dateInput) {
    var d = dateInput ? new Date(dateInput) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit'
    }).format(d).split('-');
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (m >= 8) return { academicYear: y + '-' + (y + 1), semester: 'HK1' };
    if (m >= 6) return { academicYear: (y - 1) + '-' + y, semester: 'HK Hè' };
    return { academicYear: (y - 1) + '-' + y, semester: 'HK2' };
  }

  function getSessionTerm(s) {
    var def = getDefaultTerm(s && s.startedAt);
    return {
      academicYear: (s && s.academicYear) || def.academicYear,
      semester: (s && s.semester) || def.semester
    };
  }

  function formatTermLabel(term) {
    if (!term) return '';
    var parts = [];
    if (term.academicYear) parts.push(term.academicYear);
    if (term.semester) parts.push(term.semester);
    return parts.join(' • ');
  }

  function getAvailableAcademicYears() {
    var def = getDefaultTerm();
    var baseStart = parseInt(def.academicYear.split('-')[0], 10) || new Date().getFullYear();
    var set = new Set();
    for (var offset = -2; offset <= 1; offset++) {
      var y = baseStart + offset;
      set.add(y + '-' + (y + 1));
    }
    allSessions.forEach(function(s) {
      var t = getSessionTerm(s);
      if (t.academicYear) set.add(t.academicYear);
    });
    return Array.from(set).sort().reverse();
  }

  function populateTermSelects(forceDefaultQr) {
    var def = getDefaultTerm();
    var years = getAvailableAcademicYears();

    var qrYearEl = document.getElementById('qrAcademicYear');
    var qrSemEl = document.getElementById('qrSemester');
    if (qrYearEl) {
      var prevQrYear = forceDefaultQr ? '' : qrYearEl.value;
      qrYearEl.innerHTML = '';
      years.forEach(function(y) {
        var opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        qrYearEl.appendChild(opt);
      });
      qrYearEl.value = (prevQrYear && years.indexOf(prevQrYear) !== -1) ? prevQrYear : def.academicYear;
    }
    if (qrSemEl && (forceDefaultQr || !qrSemEl.value)) {
      qrSemEl.value = def.semester;
    }

    var editYearEl = document.getElementById('editClassAcademicYear');
    if (editYearEl) {
      var prevEdit = editYearEl.value;
      editYearEl.innerHTML = '';
      years.forEach(function(y) {
        var opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        editYearEl.appendChild(opt);
      });
      if (prevEdit && years.indexOf(prevEdit) !== -1) editYearEl.value = prevEdit;
    }

    var filterYearEl = document.getElementById('classesYearFilter');
    if (filterYearEl) {
      var prevFilter = filterYearEl.value;
      var sessionYears = new Set();
      allSessions.forEach(function(s) {
        var t = getSessionTerm(s);
        if (t.academicYear) sessionYears.add(t.academicYear);
      });
      if (!sessionYears.size) sessionYears.add(def.academicYear);
      var sortedSessionYears = Array.from(sessionYears).sort().reverse();
      filterYearEl.innerHTML = '<option value="">Tất cả năm học</option>';
      sortedSessionYears.forEach(function(y) {
        var opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        filterYearEl.appendChild(opt);
      });
      if (prevFilter && sortedSessionYears.indexOf(prevFilter) !== -1) {
        filterYearEl.value = prevFilter;
      } else {
        filterYearEl.value = '';
      }
    }
  }

  function setAvatar(imgEl, fallbackEl, user) {
    var name = (user && (user.name || user.email)) || 'G';
    if (user && user.avatarUrl) {
      imgEl.src = user.avatarUrl;
      imgEl.classList.remove('hidden');
      fallbackEl.classList.add('hidden');
    } else {
      fallbackEl.textContent = name.trim().charAt(0).toUpperCase() || 'G';
      fallbackEl.classList.remove('hidden');
      imgEl.classList.add('hidden');
    }
  }

  function applyUserHeader(user) {
    var displayName = user.name || user.email || '';
    document.getElementById('sidebarName').textContent = displayName;
    document.getElementById('topbarGreeting').textContent = 'Xin chào, ' + displayName;
    document.getElementById('homeWelcomeTitle').textContent = 'Xin chào, ' + displayName + '!';
    setAvatar(document.getElementById('sidebarAvatarImg'), document.getElementById('sidebarAvatarFallback'), user);
    setAvatar(document.getElementById('topbarAvatarImg'), document.getElementById('topbarAvatarFallback'), user);
  }

  function openDrawer() {
    sidebarEl.classList.remove('-translate-x-full');
    backdropEl.classList.remove('hidden');
  }

  function closeDrawer() {
    sidebarEl.classList.add('-translate-x-full');
    backdropEl.classList.add('hidden');
  }

  function clearQrTimers() {
    if (qrPollTimer) clearInterval(qrPollTimer);
    if (qrCountdownTimer) clearInterval(qrCountdownTimer);
    if (qrAttPollTimer) clearInterval(qrAttPollTimer);
    qrPollTimer = qrCountdownTimer = qrAttPollTimer = null;
  }

  function switchTab(tab) {
    var noPermView = document.getElementById('noPermissionView');
    if (hasNoPermission() && tab !== 'profile') {
      Object.keys(views).forEach(function(k) {
        views[k].classList.add('hidden');
        navButtons[k].className = 'dash-nav-item focus-ring w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors';
      });
      if (noPermView) noPermView.classList.remove('hidden');
      topbarTitleEl.textContent = 'Thông báo phân quyền';
      closeDrawer();
      clearQrTimers();
      return;
    }
    if (noPermView) noPermView.classList.add('hidden');
    if (!canEditData() && tab === 'qr') tab = 'classes';

    Object.keys(views).forEach(function(k) {
      var active = k === tab;
      views[k].classList.toggle('hidden', !active);
      navButtons[k].className = active
        ? 'dash-nav-item active focus-ring w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors'
        : 'dash-nav-item focus-ring w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors';
    });
    topbarTitleEl.textContent = tabTitles[tab] || 'Trang chủ';
    closeDrawer();

    if (tab !== 'qr') {
      clearQrTimers();
    } else {
      renderQrQuickList();
      if (activeQrSession) openQrSession(activeQrSession);
    }
    if (tab === 'classes') {
      renderClassesView();
    }
  }

  function showGuest() {
    if (autoRefreshTimer) { clearInterval(autoRefreshTimer); autoRefreshTimer = null; }
    clearQrTimers();
    authLoadingEl.classList.add('hidden');
    dashboardShellEl.classList.add('hidden');
    guestLandingEl.classList.remove('hidden');
  }

  function showDashboard(user) {
    currentUser = user;
    authLoadingEl.classList.add('hidden');
    guestLandingEl.classList.add('hidden');
    dashboardShellEl.classList.remove('hidden');
    applyUserHeader(user);
    applyPermissionUI(user);
    renderProfileInfo(user, currentStats);
    populateTermSelects(true);
    if (hasNoPermission()) {
      switchTab('home');
      return;
    }
    switchTab('home');
    loadAllData();
  }

  async function loadAllData(silent) {
    await Promise.all([loadSessions(), loadStats(silent)]);
  }

  async function loadSessions() {
    try {
      var res = await fetch('/api/sessions', { credentials: 'include' });
      if (res.status === 401) { showGuest(); return; }
      if (!res.ok) return;
      var data = await res.json();
      allSessions = Array.isArray(data.sessions) ? data.sessions : [];
      if (selectedClassSession) {
        selectedClassSession = allSessions.find(function(s) { return s._id === selectedClassSession._id; }) || null;
      }
      if (activeQrSession) {
        activeQrSession = allSessions.find(function(s) { return s._id === activeQrSession._id; }) || null;
      }
      populateTermSelects(false);
      renderHomeData();
      renderClassesView();
      renderQrQuickList();
      updateCreateClassDatalist();
    } catch {}
  }

  function updateCreateClassDatalist() {
    var dl = document.getElementById('existingClassCodes');
    if (!dl) return;
    dl.innerHTML = '';
    var seen = new Set();
    allSessions.forEach(function(s) {
      var code = (s.classCode || '').trim();
      if (!code) return;
      var key = code.toUpperCase();
      if (seen.has(key)) return;
      seen.add(key);
      var opt = document.createElement('option');
      opt.value = code;
      if (s.className) opt.label = s.className;
      dl.appendChild(opt);
    });
  }

  function groupSessionsBySubject(sessions) {
    var map = new Map();
    sessions.forEach(function(s) {
      var key = (s.className || 'Chưa đặt tên').trim();
      if (!map.has(key)) {
        map.set(key, { className: key, sessions: [], openCount: 0, latestStartedAt: s.startedAt });
      }
      var g = map.get(key);
      g.sessions.push(s);
      if (isSessionOpen(s)) g.openCount += 1;
    });
    return Array.from(map.values());
  }

  function renderHomeData() {
    var groups = groupSessionsBySubject(allSessions);
    document.getElementById('homeStatSubjects').textContent = String(groups.length);
    document.getElementById('homeStatSessions').textContent = String(allSessions.length);
    var openList = allSessions.filter(isSessionOpen);
    document.getElementById('homeStatOpen').textContent = String(openList.length);

    var openWrap = document.getElementById('homeOpenList');
    openWrap.innerHTML = '';
    if (!openList.length) {
      openWrap.innerHTML = '<p class="text-sm text-gray-500 py-4">Hiện không có buổi điểm danh nào đang mở.</p>';
    } else {
      openList.slice(0, 4).forEach(function(s) {
        var row = document.createElement('div');
        row.className = 'p-3.5 rounded-xl border border-purple-100 bg-[#F3EFFB]/50 flex items-center justify-between gap-3';
        var info = document.createElement('div');
        info.className = 'min-w-0';
        info.innerHTML = '<div class="text-sm font-bold text-gray-900 truncate"></div><div class="text-xs text-gray-500 mt-0.5"></div>';
        info.children[0].textContent = s.classCode + ' — ' + s.className;
        info.children[1].textContent = 'Mở lúc ' + formatVnDateTime(s.startedAt) + (!canEditData() && s.lecturerName ? ' • GV: ' + s.lecturerName : '');
        row.appendChild(info);
        if (canEditData()) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'h-9 px-3.5 rounded-lg bg-[#6B46A8] text-white text-xs font-semibold shrink-0 hover:bg-[#583790]';
          btn.textContent = 'Chiếu QR';
          btn.addEventListener('click', function() {
            activeQrSession = s;
            switchTab('qr');
          });
          row.appendChild(btn);
        }
        openWrap.appendChild(row);
      });
    }

    var codeGroupsMap = new Map();
    allSessions.forEach(function(s) {
      var code = (s.classCode || '').trim() || 'Chưa có mã';
      if (!codeGroupsMap.has(code)) {
        codeGroupsMap.set(code, { classCode: code, className: s.className || 'Chưa đặt tên', sessions: [] });
      }
      codeGroupsMap.get(code).sessions.push(s);
    });
    var codeGroups = Array.from(codeGroupsMap.values());
    var subjWrap = document.getElementById('homeSubjectsList');
    subjWrap.innerHTML = '';
    if (!codeGroups.length) {
      subjWrap.innerHTML = '<p class="text-sm text-gray-500 py-4">Chưa có lớp học phần nào.</p>';
    } else {
      codeGroups.slice(0, 5).forEach(function(g) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'w-full text-left p-3 rounded-xl border border-gray-100 hover:border-purple-200 hover:bg-[#F3EFFB]/40 flex items-center justify-between gap-3 transition-colors';
        var left = document.createElement('div');
        left.className = 'min-w-0';
        left.innerHTML = '<div class="text-sm font-semibold text-gray-900 truncate"></div><div class="text-xs text-gray-500 mt-0.5 truncate"></div>';
        left.children[0].textContent = g.classCode;
        left.children[1].textContent = g.className + ' • ' + g.sessions.length + ' buổi';
        var right = document.createElement('span');
        right.className = 'text-xs font-semibold text-[#6B46A8] shrink-0';
        right.textContent = 'Xem →';
        btn.append(left, right);
        btn.addEventListener('click', function() {
          selectedClassCode = g.classCode;
          selectedClassSession = null;
          switchTab('classes');
        });
        subjWrap.appendChild(btn);
      });
    }
  }

  function createClassCardMenu(group) {
    var classMenuBtn = document.createElement('button');
    classMenuBtn.type = 'button';
    classMenuBtn.className = 'w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700';
    classMenuBtn.title = 'Tùy chọn lớp học phần';
    classMenuBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="4" r="1.5"/><circle cx="10" cy="10" r="1.5"/><circle cx="10" cy="16" r="1.5"/></svg>';

    var classDropdown = document.createElement('div');
    classDropdown.className = 'class-card-dropdown hidden fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[150px] py-1';

    var editClassItem = document.createElement('button');
    editClassItem.type = 'button';
    editClassItem.className = 'w-full text-left px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F3EFFB] hover:text-[#6B46A8]';
    editClassItem.textContent = 'Sửa lớp học phần';
    editClassItem.onclick = function(e) {
      e.stopPropagation();
      classDropdown.classList.add('hidden');
      openEditClassModal(group.classCode, group.className, group.term);
    };

    var delClassItem = document.createElement('button');
    delClassItem.type = 'button';
    delClassItem.className = 'w-full text-left px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50';
    delClassItem.textContent = 'Xóa lớp học phần';
    delClassItem.onclick = async function(e) {
      e.stopPropagation();
      classDropdown.classList.add('hidden');
      var ok = await showConfirmModal({
        title: 'Xóa lớp học phần',
        message: 'Bạn có chắc muốn xóa toàn bộ ' + group.sessions.length + ' buổi và dữ liệu điểm danh của lớp "' + group.classCode + '"?',
        confirmText: 'Xóa lớp',
        isDanger: true
      });
      if (!ok) return;
      var r = await fetch('/api/sessions/class/' + encodeURIComponent(group.classCode), {
        method: 'DELETE',
        credentials: 'include'
      });
      if (r.ok) {
        if (activeQrSession && activeQrSession.classCode === group.classCode) activeQrSession = null;
        if (selectedClassSession && selectedClassSession.classCode === group.classCode) selectedClassSession = null;
        if (selectedClassCode === group.classCode) selectedClassCode = null;
        await loadAllData(true);
      } else {
        var d = await r.json().catch(function() { return {}; });
        await showNoticeModal({ title: 'Không thể xóa', message: d.message || 'Không thể xóa lớp học phần.', isDanger: true });
      }
    };

    classDropdown.append(editClassItem, delClassItem);
    document.body.appendChild(classDropdown);

    classMenuBtn.onclick = function(e) {
      e.stopPropagation();
      var wasOpen = !classDropdown.classList.contains('hidden');
      document.querySelectorAll('.class-card-dropdown').forEach(function(el) { el.classList.add('hidden'); });
      if (wasOpen) return;
      var rect = classMenuBtn.getBoundingClientRect();
      classDropdown.style.top = (rect.bottom + 4) + 'px';
      classDropdown.style.right = (window.innerWidth - rect.right) + 'px';
      classDropdown.style.left = 'auto';
      classDropdown.classList.remove('hidden');
    };

    return classMenuBtn;
  }

  function toVnDateInputKey(d) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date(d));
    } catch {
      return '';
    }
  }

  function renderTimelineView(filtered, bc) {
    var timelineWrap = document.getElementById('classesTimelineWrap');
    var tbody = document.getElementById('timelineTableBody');
    var emptyEl = document.getElementById('timelineEmpty');
    var tableWrap = document.getElementById('timelineTableWrap');
    var countBadge = document.getElementById('timelineCountBadge');
    if (!timelineWrap || !tbody) return;
    timelineWrap.classList.remove('hidden');
    bc.textContent = 'Lịch sử các buổi đã tạo QR theo ngày';

    var sorted = filtered.slice().sort(function(a, b) {
      return new Date(b.startedAt) - new Date(a.startedAt);
    });
    if (countBadge) countBadge.textContent = sorted.length + ' buổi';
    tbody.innerHTML = '';

    if (!sorted.length) {
      tableWrap.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }
    tableWrap.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    sorted.forEach(function(s) {
      var open = isSessionOpen(s);
      var tr = document.createElement('tr');
      tr.className = 'hover:bg-purple-50/30 transition-colors';

      var tdDate = document.createElement('td');
      tdDate.className = 'py-3 px-3 text-gray-700 whitespace-nowrap font-medium';
      tdDate.textContent = formatVnDateTime(s.startedAt);

      var tdClass = document.createElement('td');
      tdClass.className = 'py-3 px-3';
      var codeDiv = document.createElement('div');
      codeDiv.className = 'font-bold text-[#6B46A8]';
      codeDiv.textContent = s.classCode || '';
      var nameDiv = document.createElement('div');
      nameDiv.className = 'text-xs text-gray-500';
      var termLbl = formatTermLabel(getSessionTerm(s));
      nameDiv.textContent = (s.className || '') + (termLbl ? ' • ' + termLbl : '') + (!canEditData() && s.lecturerName ? ' • GV: ' + s.lecturerName : '');
      tdClass.append(codeDiv, nameDiv);

      var tdCount = document.createElement('td');
      tdCount.className = 'py-3 px-3 text-center font-bold text-gray-900';
      tdCount.textContent = String(s.attendanceCount != null ? s.attendanceCount : 0);

      var tdStatus = document.createElement('td');
      tdStatus.className = 'py-3 px-3';
      var badge = document.createElement('span');
      badge.className = open
        ? 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
        : 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
      badge.textContent = open ? 'Đang mở' : 'Đã đóng';
      tdStatus.appendChild(badge);

      var tdAct = document.createElement('td');
      tdAct.className = 'py-3 px-3 text-right whitespace-nowrap space-x-1.5';

      var viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'px-2.5 py-1 rounded-lg border border-[#6B46A8] text-xs font-semibold text-[#6B46A8] hover:bg-[#F3EFFB]';
      viewBtn.textContent = 'Xem DS';
      viewBtn.addEventListener('click', function() {
        selectedClassCode = (s.classCode || '').trim();
        selectedClassSession = s;
        renderClassesView();
      });
      tdAct.appendChild(viewBtn);

      if (open && canEditData()) {
        var qrBtn = document.createElement('button');
        qrBtn.type = 'button';
        qrBtn.className = 'px-2.5 py-1 rounded-lg bg-[#6B46A8] text-white text-xs font-semibold hover:bg-[#583790]';
        qrBtn.textContent = 'Chiếu QR';
        qrBtn.addEventListener('click', function() {
          activeQrSession = s;
          switchTab('qr');
        });
        tdAct.appendChild(qrBtn);
      }

      var csvLink = document.createElement('a');
      csvLink.href = '/api/sessions/' + encodeURIComponent(s._id) + '/export';
      csvLink.className = 'inline-block px-2.5 py-1 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50';
      csvLink.textContent = 'Xuất CSV';
      tdAct.appendChild(csvLink);

      tr.append(tdDate, tdClass, tdCount, tdStatus, tdAct);
      tbody.appendChild(tr);
    });
  }

  function renderClassesView() {
    var query = (document.getElementById('classesSearchInput').value || '').trim().toLowerCase();
    var dateVal = document.getElementById('classesDateFilter') ? document.getElementById('classesDateFilter').value : '';
    var yearVal = document.getElementById('classesYearFilter') ? document.getElementById('classesYearFilter').value : '';
    var semVal = document.getElementById('classesSemesterFilter') ? document.getElementById('classesSemesterFilter').value : '';
    var filtered = allSessions.filter(function(s) {
      if (query) {
        var matchText = (s.className || '').toLowerCase().includes(query) || (s.classCode || '').toLowerCase().includes(query);
        if (!matchText) return false;
      }
      if (dateVal) {
        if (toVnDateInputKey(s.startedAt) !== dateVal) return false;
      }
      var term = getSessionTerm(s);
      if (yearVal && term.academicYear !== yearVal) return false;
      if (semVal && term.semester !== semVal) return false;
      return true;
    });

    var levelSubj = document.getElementById('classesLevelSubjects');
    var levelCodes = document.getElementById('classesLevelCodes');
    var levelDetail = document.getElementById('classesLevelDetail');
    var timelineWrap = document.getElementById('classesTimelineWrap');
    var bc = document.getElementById('classesBreadcrumb');
    var backHomeBtn = document.getElementById('classesBackHomeBtn');
    if (backHomeBtn) backHomeBtn.classList.toggle('hidden', !!(selectedClassSession || selectedClassCode));
    document.querySelectorAll('.class-card-dropdown').forEach(function(el) { el.remove(); });
    if (timelineWrap) timelineWrap.classList.add('hidden');

    if (selectedClassSession) {
      levelSubj.classList.add('hidden');
      levelCodes.classList.add('hidden');
      levelDetail.classList.remove('hidden');
      bc.textContent = 'Danh sách lớp / ' + (selectedClassSession.classCode || '') + ' — ' + (selectedClassSession.className || '');
      renderClassDetail(selectedClassSession);
      return;
    }

    if (selectedClassCode) {
      levelSubj.classList.add('hidden');
      levelCodes.classList.remove('hidden');
      levelDetail.classList.add('hidden');
      var codes = filtered.filter(function(s) { return (s.classCode || '').trim() === selectedClassCode; });
      var grid = document.getElementById('classCodesGrid');
      grid.innerHTML = '';
      if (!codes.length) {
        bc.textContent = 'Danh sách lớp / ' + selectedClassCode;
        grid.innerHTML = '<div class="dash-card p-6 text-sm text-gray-500 col-span-full text-center">Không có buổi nào phù hợp.</div>';
        return;
      }

      var group = { classCode: selectedClassCode, className: codes[0].className || '', sessions: codes, latestSession: codes[0] };
      codes.forEach(function(s) {
        if (new Date(s.startedAt) > new Date(group.latestSession.startedAt)) group.latestSession = s;
      });
      group.term = getSessionTerm(group.latestSession);
      bc.textContent = 'Danh sách lớp / ' + group.classCode + (group.className ? ' — ' + group.className : '');

      var headerWrap = document.getElementById('classCodesHeader');
      if (!headerWrap) {
        headerWrap = document.createElement('div');
        headerWrap.id = 'classCodesHeader';
        grid.parentNode.insertBefore(headerWrap, grid);
      }
      headerWrap.innerHTML = '';

      var open = group.sessions.some(isSessionOpen);
      var card = document.createElement('div');
      card.className = 'dash-card p-5 flex flex-col gap-3 col-span-full';

      var top = document.createElement('div');
      top.className = 'flex items-start justify-between gap-2 w-full';
      var titleWrap = document.createElement('div');
      var codeEl = document.createElement('div');
      codeEl.className = 'text-base font-bold text-[#6B46A8]';
      codeEl.textContent = group.classCode;
      var nameEl = document.createElement('div');
      nameEl.className = 'text-xs text-gray-500 mt-0.5';
      nameEl.textContent = group.className + (group.term ? ' • ' + formatTermLabel(group.term) : '');
      titleWrap.append(codeEl, nameEl);

      var rightTop = document.createElement('div');
      rightTop.className = 'flex items-center gap-1.5 relative';
      var badge = document.createElement('span');
      badge.className = open
        ? 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
        : 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
      badge.textContent = open ? 'Đang mở' : 'Đã đóng';

      if (canEditData()) {
        rightTop.append(badge, createClassCardMenu(group));
      } else {
        rightTop.appendChild(badge);
      }
      top.append(titleWrap, rightTop);

      var meta = document.createElement('div');
      meta.className = 'text-xs text-gray-500';

      var totalRow = document.createElement('div');
      totalRow.className = 'flex flex-wrap items-center gap-2 mt-1';
      var sessionCountEl = document.createElement('span');
      sessionCountEl.className = 'text-xs text-gray-500';
      sessionCountEl.textContent = 'Đã tạo: ' + group.sessions.length + ' buổi';
      var totalLabel = document.createElement('span');
      totalLabel.className = 'text-xs text-gray-400 ml-2';
      totalLabel.textContent = '/ Tổng:';
      var totalInput = document.createElement('input');
      totalInput.type = 'number';
      totalInput.min = '1';
      totalInput.max = '200';
      totalInput.placeholder = 'Số buổi';
      totalInput.className = 'w-20 border border-gray-200 rounded px-2 py-0.5 text-xs focus:outline-none focus:border-[#6B46A8]';
      var saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'px-2 py-0.5 rounded bg-[#6B46A8] text-white text-xs hover:bg-[#5a3a8a]';
      saveBtn.textContent = 'Lưu';
      var savedMsg = document.createElement('span');
      savedMsg.className = 'text-xs font-semibold text-emerald-600 hidden';
      savedMsg.textContent = 'Đã lưu';

      fetch('/api/sessions/class-config/' + encodeURIComponent(group.classCode), { credentials: 'include' })
        .then(function(r) { return r.json(); })
        .then(function(d) {
          if (d.totalSessions) totalInput.value = d.totalSessions;
          sessionCountEl.textContent = 'Đã tạo: ' + group.sessions.length + ' / ' + (d.totalSessions || '?') + ' buổi';
          if (rosterBtn && d.rosterCount > 0) {
            rosterBtn.textContent = 'Danh sách SV lớp (' + d.rosterCount + ')';
          }
        }).catch(function() {});

      saveBtn.onclick = async function() {
        var val = parseInt(totalInput.value, 10);
        if (!val || val < 1) return;
        var r = await fetch('/api/sessions/class-config/' + encodeURIComponent(group.classCode), {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ totalSessions: val })
        });
        if (r.ok) {
          sessionCountEl.textContent = 'Đã tạo: ' + group.sessions.length + ' / ' + val + ' buổi';
          savedMsg.classList.remove('hidden');
          setTimeout(function() { savedMsg.classList.add('hidden'); }, 2500);
        } else {
          var errData = await r.json().catch(function() { return {}; });
          await showNoticeModal({ title: 'Không thể lưu', message: errData.message || 'Không thể lưu tổng số buổi.', isDanger: true });
        }
      };

      if (canEditData()) {
        totalRow.append(sessionCountEl, totalLabel, totalInput, saveBtn, savedMsg);
      } else {
        totalRow.appendChild(sessionCountEl);
      }
      meta.appendChild(totalRow);

      var actions = document.createElement('div');
      actions.className = 'flex flex-wrap gap-2 mt-1';

      var orderedSessions = group.sessions.slice().sort(function(a, b) {
        return new Date(a.startedAt) - new Date(b.startedAt);
      });
      orderedSessions.forEach(function(s, idx) {
        var sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'px-3 py-1 rounded-lg border text-xs font-medium transition-colors ' +
          (isSessionOpen(s) ? 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100' : 'border-gray-200 text-gray-600 hover:border-[#6B46A8] hover:text-[#6B46A8]');
        sBtn.textContent = 'Buổi ' + (idx + 1) + ' (' + formatVnDateTime(s.startedAt) + ')';
        sBtn.addEventListener('click', function() {
          selectedClassSession = s;
          renderClassesView();
        });
        actions.appendChild(sBtn);
      });

      var rightActionWrap = document.createElement('div');
      rightActionWrap.className = 'flex flex-wrap items-center gap-2 ml-auto';

      var rosterBtn = document.createElement('button');
      rosterBtn.type = 'button';
      rosterBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50';
      rosterBtn.textContent = 'Danh sách SV lớp';
      rosterBtn.addEventListener('click', function() {
        openClassRosterModal(group.classCode, group.className, function(cnt) {
          rosterBtn.textContent = cnt > 0 ? ('Danh sách SV lớp (' + cnt + ')') : 'Danh sách SV lớp';
        });
      });

      var summaryBtn = document.createElement('button');
      summaryBtn.type = 'button';
      summaryBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#6B46A8] text-xs font-semibold text-[#6B46A8] hover:bg-[#F3EFFB]';
      summaryBtn.innerHTML = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M3 14h18M9 4v16M4 4h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1z"/></svg><span>Xem tổng kết</span>';
      summaryBtn.addEventListener('click', function() {
        renderClassSummary(group.classCode, group.className);
      });
      if (canEditData()) {
        rightActionWrap.append(rosterBtn, summaryBtn);
      } else {
        rightActionWrap.appendChild(summaryBtn);
      }
      actions.appendChild(rightActionWrap);

      card.append(top, meta, actions);
      grid.appendChild(card);
      return;
    }

    if (classesViewMode === 'date') {
      levelSubj.classList.add('hidden');
      levelCodes.classList.add('hidden');
      levelDetail.classList.add('hidden');
      renderTimelineView(filtered, bc);
      return;
    }

    // Level 1: show unique class codes directly
    levelSubj.classList.remove('hidden');
    levelCodes.classList.add('hidden');
    levelDetail.classList.add('hidden');
    bc.textContent = 'Danh sách lớp học phần';

    var codeMap = new Map();
    filtered.forEach(function(s) {
      var key = (s.classCode || '').trim() || 'Chưa có mã';
      if (!codeMap.has(key)) {
        codeMap.set(key, { classCode: key, className: s.className || 'Chưa đặt tên', lecturerName: s.lecturerName || '', sessions: [], totalAtt: 0, latestStartedAt: s.startedAt, term: getSessionTerm(s) });
      }
      var g = codeMap.get(key);
      g.sessions.push(s);
      g.totalAtt += (s.attendanceCount || 0);
      if (new Date(s.startedAt) > new Date(g.latestStartedAt)) {
        g.latestStartedAt = s.startedAt;
        g.term = getSessionTerm(s);
      }
    });
    var codeGroups = Array.from(codeMap.values());
    var subjGrid = document.getElementById('subjectsGrid');
    var subjEmpty = document.getElementById('subjectsEmpty');
    subjGrid.innerHTML = '';

    if (!codeGroups.length) {
      subjGrid.classList.add('hidden');
      subjEmpty.classList.remove('hidden');
      return;
    }
    subjGrid.classList.remove('hidden');
    subjEmpty.classList.add('hidden');

    codeGroups.forEach(function(g) {
      var open = g.sessions.some(isSessionOpen);
      var card = document.createElement('div');
      card.className = 'dash-card p-5 text-left hover:border-[#6B46A8] transition-colors flex flex-col justify-between gap-3 cursor-pointer';

      var top = document.createElement('div');
      top.className = 'flex items-start justify-between gap-2 w-full';
      var codeEl = document.createElement('div');
      codeEl.className = 'text-base font-bold text-[#6B46A8]';
      codeEl.textContent = g.classCode;

      var rightTop = document.createElement('div');
      rightTop.className = 'flex items-center gap-1.5 relative';
      var badge = document.createElement('span');
      badge.className = open
        ? 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
        : 'px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
      badge.textContent = open ? 'Đang mở' : 'Đã đóng';

      if (canEditData()) {
        rightTop.append(badge, createClassCardMenu(g));
      } else {
        rightTop.appendChild(badge);
      }
      top.append(codeEl, rightTop);

      var bodyWrap = document.createElement('div');
      bodyWrap.className = 'space-y-1';
      var title = document.createElement('div');
      title.className = 'text-sm font-semibold text-gray-900';
      title.textContent = g.className;
      var termTag = document.createElement('span');
      termTag.className = 'inline-block px-2 py-0.5 rounded bg-[#F3EFFB] text-[#6B46A8] text-[11px] font-semibold';
      termTag.textContent = formatTermLabel(g.term);
      bodyWrap.append(title, termTag);

      var sub = document.createElement('div');
      sub.className = 'text-xs text-gray-500';
      sub.textContent = g.sessions.length + ' buổi • ' + g.totalAtt + ' lượt điểm danh • ' + formatVnDateTime(g.latestStartedAt) + (!canEditData() && g.lecturerName ? ' • GV: ' + g.lecturerName : '');

      var quickRow = document.createElement('div');
      quickRow.className = 'flex items-center gap-2 pt-2 border-t border-gray-100';
      var qSumBtn = document.createElement('button');
      qSumBtn.type = 'button';
      qSumBtn.className = 'px-2.5 py-1 rounded-lg bg-[#F3EFFB] text-[#6B46A8] text-xs font-semibold hover:bg-purple-100';
      qSumBtn.textContent = 'Tổng kết & DS SV';
      qSumBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        selectedClassCode = g.classCode;
        renderClassSummary(g.classCode, g.className);
      });
      var qCsvBtn = document.createElement('a');
      qCsvBtn.href = '/api/sessions/summary/' + encodeURIComponent(g.classCode) + '/export';
      qCsvBtn.className = 'px-2.5 py-1 rounded-lg border border-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-50';
      qCsvBtn.textContent = 'Xuất CSV';
      qCsvBtn.addEventListener('click', function(e) { e.stopPropagation(); });
      quickRow.append(qSumBtn, qCsvBtn);

      card.append(top, bodyWrap, sub, quickRow);
      card.addEventListener('click', function() {
        selectedClassCode = g.classCode;
        renderClassesView();
      });
      subjGrid.appendChild(card);
    });
  }

  async function renderClassSummary(classCode, className) {
    var levelSubj = document.getElementById('classesLevelSubjects');
    var levelCodes = document.getElementById('classesLevelCodes');
    var levelDetail = document.getElementById('classesLevelDetail');
    var bc = document.getElementById('classesBreadcrumb');
    levelSubj.classList.add('hidden');
    levelCodes.classList.add('hidden');
    levelDetail.classList.remove('hidden');
    bc.textContent = 'Danh sách lớp / ' + (className || '') + ' / ' + classCode + ' — Tổng kết';

    // Reuse classDetailTitle area but show summary
    var sumMatched = allSessions.find(function(s) { return (s.classCode || '').trim() === classCode; });
    var sumTermStr = sumMatched ? formatTermLabel(getSessionTerm(sumMatched)) : '';
    document.getElementById('classDetailTitle').textContent = classCode + ' — Tổng kết điểm danh';
    document.getElementById('classDetailMeta').textContent = (className || '') + (sumTermStr ? ' • ' + sumTermStr : '');
    document.getElementById('classDetailBadge').textContent = '';
    document.getElementById('detailShowQrBtn').classList.add('hidden');
    document.getElementById('detailToggleStatusBtn').classList.add('hidden');
    var exportBtn = document.getElementById('detailExportCsvBtn');
    exportBtn.classList.remove('hidden');
    exportBtn.textContent = 'Xuất CSV tổng kết';
    exportBtn.href = '/api/sessions/summary/' + encodeURIComponent(classCode) + '/export';
    document.getElementById('detailDeleteBtn').classList.add('hidden');
    var manualBtn = document.getElementById('detailManualAttBtn');
    if (manualBtn) manualBtn.classList.add('hidden');

    var wrapEl = document.getElementById('classDetailAttWrap');
    var emptyEl = document.getElementById('classDetailAttEmpty');
    var tbody = document.getElementById('classDetailAttBody');
    var filterWrap = document.getElementById('classDetailFilterWrap');
    if (filterWrap) filterWrap.classList.add('hidden');
    tbody.innerHTML = '<tr><td colspan="10" class="py-6 text-center text-gray-400 text-sm">Đang tải...</td></tr>';
    wrapEl.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    try {
      var res = await fetch('/api/sessions/summary/' + encodeURIComponent(classCode), { credentials: 'include' });
      if (!res.ok) { tbody.innerHTML = '<tr><td colspan="10" class="py-6 text-center text-red-400 text-sm">Không thể tải dữ liệu.</td></tr>'; return; }
      var data = await res.json();
      var sessions = data.sessions || [];
      var students = data.students || [];
      var totalCols = Math.max(sessions.length, data.totalSessions || 0);

      document.getElementById('classDetailAttCount').textContent = students.length + ' sinh viên';

      // Build table header (STT | MSSV | Tên | Vắng | Buổi 1..N)
      var thead = tbody.closest('table').querySelector('thead');
      var origHeader = thead.innerHTML;
      var thRow = '<tr class="border-b-2 border-gray-200 text-xs font-semibold text-gray-600 uppercase">';
      thRow += '<th class="py-2 px-3 text-left">STT</th><th class="py-2 px-3 text-left">MSSV</th><th class="py-2 px-3 text-left">Tên</th><th class="py-2 px-3 text-center">Vắng</th>';
      for (var colIdx = 0; colIdx < totalCols; colIdx++) {
        var sItem = sessions[colIdx];
        thRow += '<th class="py-2 px-3 text-center min-w-[72px]">Buổi ' + (colIdx + 1) +
          (sItem ? '<div class="font-normal text-gray-400 normal-case">' + formatVnDateTime(sItem.startedAt).split(' ')[0] + '</div>' : '<div class="font-normal text-gray-300 normal-case">Chưa mở</div>') +
          '</th>';
      }
      thRow += '</tr>';
      thead.innerHTML = thRow;

      // Store original header to restore later
      tbody.dataset.origHeader = origHeader;

      tbody.innerHTML = '';
      if (!students.length) {
        emptyEl.classList.remove('hidden');
        wrapEl.classList.add('hidden');
        thead.innerHTML = origHeader;
        return;
      }

      // Ensure absentCount descending (most absences first), full attendance at bottom
      students.sort(function(a, b) {
        if ((b.absentCount || 0) !== (a.absentCount || 0)) return (b.absentCount || 0) - (a.absentCount || 0);
        return (a.name || '').localeCompare(b.name || '', 'vi');
      });

      students.forEach(function(stu, idx) {
        var tr = document.createElement('tr');
        var hasAbsent = stu.absentCount > 0;
        tr.className = 'border-b border-gray-100 text-sm ' + (hasAbsent ? 'bg-red-50/60' : '');

        var tdIdx = document.createElement('td');
        tdIdx.className = 'py-2.5 px-3 text-gray-500';
        tdIdx.textContent = String(idx + 1);

        var tdMssv = document.createElement('td');
        tdMssv.className = 'py-2.5 px-3 font-medium text-gray-900';
        tdMssv.textContent = stu.mssv;

        var tdName = document.createElement('td');
        tdName.className = 'py-2.5 px-3 ' + (hasAbsent ? 'font-semibold text-red-700' : 'text-gray-800');
        tdName.textContent = stu.name;

        var tdAbsent = document.createElement('td');
        tdAbsent.className = 'py-2.5 px-3 text-center font-semibold ' + (hasAbsent ? 'text-red-600' : 'text-emerald-600');
        tdAbsent.textContent = String(stu.absentCount || 0) + (stu.absentRate ? ' (' + stu.absentRate + '%)' : '');
        if (stu.warningLevel === 'danger') {
          var wBadge = document.createElement('div');
          wBadge.className = 'mt-0.5 inline-block px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold';
          wBadge.textContent = 'Nguy cơ cấm thi';
          tdAbsent.appendChild(wBadge);
        } else if (stu.warningLevel === 'warning') {
          var wBadge2 = document.createElement('div');
          wBadge2.className = 'mt-0.5 inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold';
          wBadge2.textContent = 'Cảnh báo';
          tdAbsent.appendChild(wBadge2);
        }

        tr.append(tdIdx, tdMssv, tdName, tdAbsent);

        for (var i = 0; i < totalCols; i++) {
          var s = sessions[i];
          var td = document.createElement('td');
          td.className = 'py-2.5 px-3 text-center';
          if (!s) {
            td.innerHTML = '<span class="text-gray-300 text-xs">—</span>';
          } else {
            var rec = stu.attendance[String(s._id)];
            if (rec) {
              td.innerHTML = '<span class="inline-flex items-center justify-center text-emerald-600" title="Có mặt">' +
                '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' +
                '</span>';
            } else {
              td.innerHTML = '<span class="text-red-500 font-bold text-sm" title="Vắng">x</span>';
            }
          }
          tr.appendChild(td);
        }

        tbody.appendChild(tr);
      });

      // Divider between absent/present students
      var absentRows = students.filter(function(s) { return s.absentCount > 0; }).length;
      if (absentRows > 0 && absentRows < students.length) {
        var dividerRow = tbody.children[absentRows];
        if (dividerRow) {
          var tdDiv = document.createElement('td');
          tdDiv.colSpan = 4 + totalCols;
          tdDiv.className = 'py-1.5 px-3 text-xs font-semibold text-gray-500 bg-gray-50 border-t-2 border-gray-200';
          tdDiv.textContent = 'Sinh viên có mặt đầy đủ';
          var trDiv = document.createElement('tr');
          trDiv.appendChild(tdDiv);
          tbody.insertBefore(trDiv, dividerRow);
        }
      }

    } catch { tbody.innerHTML = '<tr><td colspan="10" class="py-6 text-center text-red-400 text-sm">Lỗi khi tải dữ liệu.</td></tr>'; }
  }

  async function renderClassDetail(session) {
    var open = isSessionOpen(session);
    var detailTermStr = formatTermLabel(getSessionTerm(session));
    document.getElementById('classDetailTitle').textContent = (session.classCode || '') + ' — ' + (session.className || '');
    document.getElementById('classDetailMeta').textContent = (detailTermStr ? detailTermStr + ' • ' : '') + 'Giảng viên: ' + (session.lecturerName || '') + ' • Bắt đầu: ' + formatVnDateTime(session.startedAt) + ' • ' + formatSecurityLabel(session.securityLevel);

    var editable = canEditData();
    document.getElementById('detailToggleStatusBtn').classList.toggle('hidden', !editable);
    var exportBtn = document.getElementById('detailExportCsvBtn');
    exportBtn.classList.remove('hidden');
    exportBtn.textContent = 'Xuất CSV';
    var manualBtn = document.getElementById('detailManualAttBtn');
    if (manualBtn) {
      manualBtn.classList.toggle('hidden', !editable);
      manualBtn.onclick = editable ? function() {
        openManualAttModal(session._id, function() { renderClassDetail(session); });
      } : null;
    }
    var theadEl = document.getElementById('classDetailAttBody').closest('table').querySelector('thead');
    theadEl.innerHTML = '<tr class="border-b-2 border-gray-200 text-xs font-semibold text-gray-600 uppercase"><th class="py-2 px-3 text-left">STT</th><th class="py-2 px-3 text-left">MSSV</th><th class="py-2 px-3 text-left">Họ tên</th><th class="py-2 px-3 text-left">Giờ điểm danh</th><th class="py-2 px-3 text-left">Tin cậy &amp; Vị trí</th><th class="py-2 px-3 text-left">Minh chứng</th>' + (editable ? '<th class="py-2 px-3 text-right">Xóa</th>' : '') + '</tr>';

    var badge = document.getElementById('classDetailBadge');
    badge.className = open
      ? 'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
      : 'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
    badge.textContent = open ? 'Đang mở' : 'Đã đóng';

    var qrBtn = document.getElementById('detailShowQrBtn');
    qrBtn.classList.toggle('hidden', !(open && editable));
    qrBtn.onclick = function() {
      activeQrSession = session;
      switchTab('qr');
    };

    var toggleBtn = document.getElementById('detailToggleStatusBtn');
    toggleBtn.textContent = open ? 'Đóng buổi' : 'Mở lại buổi';
    toggleBtn.onclick = async function() {
      var nextStatus = open ? 'closed' : 'open';
      try {
        var r = await fetch('/api/sessions/' + encodeURIComponent(session._id) + '/status', {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus })
        });
        if (r.ok) {
          await loadAllData(true);
        } else {
          var d = await r.json().catch(function() { return {}; });
          await showNoticeModal({ title: 'Không thể cập nhật', message: d.message || 'Không thể cập nhật trạng thái buổi điểm danh.', isDanger: true });
        }
      } catch {
        await showNoticeModal({ title: 'Lỗi kết nối', message: 'Không thể kết nối máy chủ.', isDanger: true });
      }
    };

    document.getElementById('detailExportCsvBtn').href = '/api/sessions/' + encodeURIComponent(session._id) + '/export';

    var delBtn = document.getElementById('detailDeleteBtn');
    delBtn.classList.toggle('hidden', open || !editable);
    delBtn.onclick = async function() {
      var ok = await showConfirmModal({
        title: 'Xóa buổi điểm danh',
        message: 'Bạn có chắc muốn xóa buổi "' + session.classCode + ' — ' + session.className + '"?',
        confirmText: 'Xóa buổi',
        isDanger: true
      });
      if (!ok) return;
      var r = await fetch('/api/sessions/' + encodeURIComponent(session._id), {
        method: 'DELETE',
        credentials: 'include'
      });
      if (r.ok) {
        selectedClassSession = null;
        await loadAllData(true);
      } else {
        var d = await r.json().catch(function() { return {}; });
        await showNoticeModal({ title: 'Không thể xóa', message: d.message || 'Không thể xóa buổi điểm danh.', isDanger: true });
      }
    };

    var tbody = document.getElementById('classDetailAttBody');
    var emptyEl = document.getElementById('classDetailAttEmpty');
    var wrapEl = document.getElementById('classDetailAttWrap');
    tbody.innerHTML = '';

    // Filter/sort controls
    var filterWrap = document.getElementById('classDetailFilterWrap');
    if (!filterWrap) {
      filterWrap = document.createElement('div');
      filterWrap.id = 'classDetailFilterWrap';
      filterWrap.className = 'flex flex-wrap gap-2 items-center mb-3';
      filterWrap.innerHTML =
        '<input id="classDetailSearch" type="text" placeholder="Tìm theo tên hoặc MSSV..." ' +
        'class="border border-gray-200 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-[180px] focus:outline-none focus:border-[#6B46A8]" />' +
        '<button id="classDetailSortName" class="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:border-[#6B46A8] hover:text-[#6B46A8]">A→Z tên</button>' +
        '<button id="classDetailSortTime" class="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:border-[#6B46A8] hover:text-[#6B46A8]">Sớm → Muộn</button>';
      wrapEl.parentNode.insertBefore(filterWrap, wrapEl);
    } else {
      filterWrap.classList.remove('hidden');
    }

    var allRecords = [];
    var currentSort = 'default';

    function applyFilterSort() {
      var query = (document.getElementById('classDetailSearch').value || '').trim().toLowerCase();
      var filtered = allRecords.filter(function(r) {
        return !query || (r.name || '').toLowerCase().includes(query) || (r.mssv || '').includes(query);
      });
      if (currentSort === 'name') {
        filtered.sort(function(a, b) { return (a.name || '').localeCompare(b.name || '', 'vi'); });
      } else if (currentSort === 'time') {
        filtered.sort(function(a, b) { return new Date(a.scannedAt) - new Date(b.scannedAt); });
      }
      document.getElementById('classDetailAttCount').textContent = String(filtered.length);
      if (!filtered.length) {
        wrapEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
      } else {
        wrapEl.classList.remove('hidden');
        emptyEl.classList.add('hidden');
        fillAttendanceRows(tbody, filtered, session, function() { renderClassDetail(session); });
      }
    }

    document.getElementById('classDetailSearch').value = '';
    document.getElementById('classDetailSearch').oninput = applyFilterSort;
    document.getElementById('classDetailSortName').onclick = function() {
      currentSort = currentSort === 'name' ? 'default' : 'name';
      applyFilterSort();
    };
    document.getElementById('classDetailSortTime').onclick = function() {
      currentSort = currentSort === 'time' ? 'default' : 'time';
      applyFilterSort();
    };

    try {
      var res = await fetch('/api/sessions/' + encodeURIComponent(session._id) + '/attendance', { credentials: 'include', cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      allRecords = data.records || [];
      document.getElementById('classDetailAttCount').textContent = String(allRecords.length);
      if (!allRecords.length) {
        wrapEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        return;
      }
      wrapEl.classList.remove('hidden');
      emptyEl.classList.add('hidden');
      fillAttendanceRows(tbody, allRecords, session);
    } catch {}
  }

  var manualAttSessionId = null;
  var manualAttOnSaved = null;
  var manualAttModal = document.getElementById('manualAttModal');
  var manualAttAlert = document.getElementById('manualAttAlert');
  var manualAttMssvInput = document.getElementById('manualAttMssv');
  var manualAttNameInput = document.getElementById('manualAttName');

  function openManualAttModal(sessionId, onSaved) {
    if (!manualAttModal) return;
    manualAttSessionId = sessionId;
    manualAttOnSaved = onSaved || null;
    manualAttMssvInput.value = '';
    manualAttNameInput.value = '';
    if (manualAttAlert) manualAttAlert.classList.add('hidden');
    manualAttModal.classList.remove('hidden');
    manualAttMssvInput.focus();
  }

  function closeManualAttModal() {
    if (manualAttModal) manualAttModal.classList.add('hidden');
    manualAttSessionId = null;
    manualAttOnSaved = null;
  }

  if (document.getElementById('manualAttCloseBtn')) {
    document.getElementById('manualAttCloseBtn').addEventListener('click', closeManualAttModal);
  }
  if (document.getElementById('manualAttCancelBtn')) {
    document.getElementById('manualAttCancelBtn').addEventListener('click', closeManualAttModal);
  }
  if (document.getElementById('manualAttForm')) {
    document.getElementById('manualAttForm').addEventListener('submit', async function(e) {
      e.preventDefault();
      if (!manualAttSessionId) return;
      var saveBtn = document.getElementById('manualAttSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Đang lưu...';
      if (manualAttAlert) manualAttAlert.classList.add('hidden');
      try {
        var r = await fetch('/api/sessions/' + encodeURIComponent(manualAttSessionId) + '/attendance', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mssv: manualAttMssvInput.value.trim(),
            name: manualAttNameInput.value.trim()
          })
        });
        var d = await r.json().catch(function() { return {}; });
        if (!r.ok) {
          if (manualAttAlert) {
            manualAttAlert.textContent = d.message || 'Không thể điểm danh thủ công.';
            manualAttAlert.classList.remove('hidden');
          }
          return;
        }
        var cb = manualAttOnSaved;
        closeManualAttModal();
        if (cb) await cb();
        loadStats(true);
      } catch {
        if (manualAttAlert) {
          manualAttAlert.textContent = 'Không thể kết nối máy chủ.';
          manualAttAlert.classList.remove('hidden');
        }
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Xác nhận';
      }
    });
  }

  var editClassOldCode = null;
  var editClassModal = document.getElementById('editClassModal');
  var editClassAlert = document.getElementById('editClassAlert');
  var editClassCodeInput = document.getElementById('editClassCode');
  var editClassNameInput = document.getElementById('editClassName');
  var editClassYearSelect = document.getElementById('editClassAcademicYear');
  var editClassSemSelect = document.getElementById('editClassSemester');

  function openEditClassModal(classCode, className, term) {
    if (!editClassModal) return;
    populateTermSelects(false);
    editClassOldCode = classCode;
    editClassCodeInput.value = classCode || '';
    editClassNameInput.value = className || '';
    var matchedSess = allSessions.find(function(s) { return (s.classCode || '').trim() === classCode; });
    var resolvedTerm = term || (matchedSess ? getSessionTerm(matchedSess) : getDefaultTerm());
    if (editClassYearSelect && resolvedTerm.academicYear) {
      if (!Array.from(editClassYearSelect.options).some(function(o) { return o.value === resolvedTerm.academicYear; })) {
        var extraOpt = document.createElement('option');
        extraOpt.value = resolvedTerm.academicYear;
        extraOpt.textContent = resolvedTerm.academicYear;
        editClassYearSelect.appendChild(extraOpt);
      }
      editClassYearSelect.value = resolvedTerm.academicYear;
    }
    if (editClassSemSelect && resolvedTerm.semester) {
      editClassSemSelect.value = resolvedTerm.semester;
    }
    if (editClassAlert) editClassAlert.classList.add('hidden');
    editClassModal.classList.remove('hidden');
  }

  function closeEditClassModal() {
    if (editClassModal) editClassModal.classList.add('hidden');
    editClassOldCode = null;
  }

  if (document.getElementById('editClassCloseBtn')) {
    document.getElementById('editClassCloseBtn').addEventListener('click', closeEditClassModal);
  }
  if (document.getElementById('editClassCancelBtn')) {
    document.getElementById('editClassCancelBtn').addEventListener('click', closeEditClassModal);
  }
  if (document.getElementById('editClassForm')) {
    document.getElementById('editClassForm').addEventListener('submit', async function(e) {
      e.preventDefault();
      if (!editClassOldCode) return;
      var saveBtn = document.getElementById('editClassSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Đang lưu...';
      if (editClassAlert) editClassAlert.classList.add('hidden');
      try {
        var newCode = editClassCodeInput.value.trim();
        var newName = editClassNameInput.value.trim();
        var newYear = editClassYearSelect ? editClassYearSelect.value : '';
        var newSem = editClassSemSelect ? editClassSemSelect.value : '';
        var r = await fetch('/api/sessions/class/' + encodeURIComponent(editClassOldCode), {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ classCode: newCode, className: newName, academicYear: newYear, semester: newSem })
        });
        var d = await r.json().catch(function() { return {}; });
        if (!r.ok) {
          if (editClassAlert) {
            editClassAlert.textContent = d.message || 'Không thể cập nhật lớp học phần.';
            editClassAlert.classList.remove('hidden');
          }
          return;
        }
        if (selectedClassCode === editClassOldCode) selectedClassCode = newCode;
        closeEditClassModal();
        await loadAllData(true);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Lưu thay đổi';
      }
    });
  }

  document.addEventListener('click', function() {
    document.querySelectorAll('.class-card-dropdown').forEach(function(el) { el.classList.add('hidden'); });
  });

  function fillAttendanceRows(tbody, records, session, onRefresh) {
    tbody.innerHTML = '';
    records.forEach(function(rec, idx) {
      var tr = document.createElement('tr');
      tr.className = 'border-b border-gray-100 text-sm';

      var tdIdx = document.createElement('td');
      tdIdx.className = 'py-2.5 px-3 text-gray-500';
      tdIdx.textContent = String(idx + 1);

      var tdMssv = document.createElement('td');
      tdMssv.className = 'py-2.5 px-3 font-medium text-gray-900';
      tdMssv.textContent = rec.mssv || '';

      var tdName = document.createElement('td');
      tdName.className = 'py-2.5 px-3 text-gray-800';
      tdName.textContent = rec.name || '';

      var tdTime = document.createElement('td');
      tdTime.className = 'py-2.5 px-3 text-gray-600 whitespace-nowrap';
      tdTime.textContent = formatVnTime(rec.scannedAt);
      if (rec.punctuality === 'late') {
        var latePill = document.createElement('span');
        latePill.className = 'ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold';
        latePill.textContent = 'Trễ';
        tdTime.appendChild(latePill);
      }

      var tdRisk = document.createElement('td');
      tdRisk.className = 'py-2.5 px-3 text-xs';
      var rLevel = rec.riskLevel || 'low';
      var rScore = rec.riskScore != null ? rec.riskScore : 0;
      var riskPill = document.createElement('span');
      if (rLevel === 'high') {
        riskPill.className = 'inline-block px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold';
        riskPill.textContent = 'Nghi ngờ (' + rScore + ')';
      } else if (rLevel === 'medium') {
        riskPill.className = 'inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold';
        riskPill.textContent = 'Lưu ý (' + rScore + ')';
      } else {
        riskPill.className = 'inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold';
        riskPill.textContent = 'Tin cậy';
      }
      if (Array.isArray(rec.riskReasons) && rec.riskReasons.length) {
        riskPill.title = rec.riskReasons.join('; ');
      }
      tdRisk.appendChild(riskPill);
      if (rec.distanceMeters != null) {
        var distEl = document.createElement('div');
        distEl.className = 'text-[11px] text-gray-500 mt-0.5';
        distEl.textContent = 'GPS: ' + rec.distanceMeters + 'm';
        tdRisk.appendChild(distEl);
      }

      var tdImg = document.createElement('td');
      tdImg.className = 'py-2.5 px-3';
      if (rec.proofImageUrl) {
        var viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'text-[#6B46A8] font-semibold hover:underline cursor-pointer';
        viewBtn.textContent = 'Xem ảnh';
        viewBtn.addEventListener('click', function() {
          openProofImageModal(rec.proofImageUrl, rec.name || '', rec.mssv || '');
        });
        tdImg.appendChild(viewBtn);
      } else {
        tdImg.textContent = '—';
      }

      if (canEditData()) {
        var tdDel = document.createElement('td');
        tdDel.className = 'py-2.5 px-3 text-right';
        if (session && session._id && rec._id) {
          var delRecBtn = document.createElement('button');
          delRecBtn.type = 'button';
          delRecBtn.className = 'text-xs font-semibold text-red-600 hover:underline cursor-pointer';
          delRecBtn.textContent = 'Xóa';
          delRecBtn.addEventListener('click', async function() {
            var ok = await showConfirmModal({
              title: 'Xóa lượt điểm danh',
              message: 'Xóa điểm danh của "' + (rec.name || '') + ' (' + (rec.mssv || '') + ')"?',
              confirmText: 'Xóa',
              isDanger: true
            });
            if (!ok) return;
            try {
              var res = await fetch('/api/sessions/' + encodeURIComponent(session._id) + '/attendance/' + encodeURIComponent(rec._id), {
                method: 'DELETE',
                credentials: 'include'
              });
              if (res.ok) {
                if (typeof onRefresh === 'function') await onRefresh();
                loadAllData(true);
              } else {
                var d = await res.json().catch(function() { return {}; });
                await showNoticeModal({ title: 'Không thể xóa', message: d.message || 'Lỗi khi xóa bản ghi.', isDanger: true });
              }
            } catch {
              await showNoticeModal({ title: 'Lỗi kết nối', message: 'Không thể kết nối máy chủ.', isDanger: true });
            }
          });
          tdDel.appendChild(delRecBtn);
        } else {
          tdDel.textContent = '—';
        }
        tr.append(tdIdx, tdMssv, tdName, tdTime, tdRisk, tdImg, tdDel);
      } else {
        tr.append(tdIdx, tdMssv, tdName, tdTime, tdRisk, tdImg);
      }
      tbody.appendChild(tr);
    });
  }

  async function openClassRosterModal(classCode, className, onSaved) {
    var existing = document.getElementById('classRosterModal');
    if (existing) existing.remove();
    var overlay = document.createElement('div');
    overlay.id = 'classRosterModal';
    overlay.className = 'fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4';
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) overlay.remove();
    });

    var card = document.createElement('div');
    card.className = 'bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl';
    card.innerHTML =
      '<div class="flex items-center justify-between gap-2">' +
        '<div><h3 class="font-bold text-gray-900 text-base">Danh sách sinh viên lớp</h3>' +
        '<p class="text-xs text-gray-500 mt-0.5"></p></div>' +
        '<button type="button" id="rosterCloseBtn" class="text-gray-400 hover:text-gray-700 font-bold text-lg px-2">×</button>' +
      '</div>' +
      '<div class="flex items-center justify-between gap-2 text-xs text-gray-600">' +
        '<span>Mỗi dòng: MSSV (13 số), Họ tên</span>' +
        '<label class="text-[#6B46A8] font-semibold cursor-pointer hover:underline">Nhập từ CSV/TXT<input type="file" id="rosterFileInput" accept=".csv,.txt" class="hidden"></label>' +
      '</div>' +
      '<textarea id="rosterTextarea" rows="8" placeholder="2324802010001, Nguyễn Văn A&#10;2324802010002, Trần Thị B" class="w-full p-3 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:border-[#6B46A8]"></textarea>' +
      '<div id="rosterAlert" class="hidden text-xs font-medium"></div>' +
      '<div class="flex justify-end gap-2">' +
        '<button type="button" id="rosterCancelBtn" class="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700">Hủy</button>' +
        '<button type="button" id="rosterSaveBtn" class="px-4 py-2 rounded-lg bg-[#6B46A8] text-white text-xs font-semibold hover:bg-[#583790]">Lưu danh sách</button>' +
      '</div>';

    overlay.appendChild(card);
    document.body.appendChild(overlay);
    card.querySelector('p').textContent = classCode + (className ? ' — ' + className : '');
    var textarea = document.getElementById('rosterTextarea');
    var alertEl = document.getElementById('rosterAlert');

    document.getElementById('rosterCloseBtn').onclick = function() { overlay.remove(); };
    document.getElementById('rosterCancelBtn').onclick = function() { overlay.remove(); };

    try {
      var res = await fetch('/api/sessions/class-config/' + encodeURIComponent(classCode), { credentials: 'include' });
      if (res.ok) {
        var cfg = await res.json();
        if (Array.isArray(cfg.roster) && cfg.roster.length) {
          textarea.value = cfg.roster.map(function(r) { return r.mssv + ', ' + r.name; }).join('\n');
        }
      }
    } catch {}

    document.getElementById('rosterFileInput').addEventListener('change', function(e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function() { textarea.value = String(reader.result || ''); };
      reader.readAsText(f);
    });

    document.getElementById('rosterSaveBtn').addEventListener('click', async function() {
      var saveBtn = document.getElementById('rosterSaveBtn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Đang lưu...';
      try {
        var r = await fetch('/api/sessions/class-roster/' + encodeURIComponent(classCode), {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawText: textarea.value })
        });
        var d = await r.json();
        if (!r.ok) {
          alertEl.className = 'text-xs font-medium text-red-600';
          alertEl.textContent = d.message || 'Lỗi lưu danh sách.';
          alertEl.classList.remove('hidden');
          return;
        }
        if (typeof onSaved === 'function') onSaved(d.rosterCount || 0);
        overlay.remove();
        await showNoticeModal({ title: 'Đã lưu danh sách lớp', message: 'Đã cập nhật ' + (d.rosterCount || 0) + ' sinh viên cho lớp ' + classCode + '.' });
      } catch {
        alertEl.className = 'text-xs font-medium text-red-600';
        alertEl.textContent = 'Không thể kết nối máy chủ.';
        alertEl.classList.remove('hidden');
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Lưu danh sách';
      }
    });
  }

  function openProofImageModal(src, studentName, mssv) {
    var existing = document.getElementById('proofPreviewModal');
    if (existing) existing.remove();
    var overlay = document.createElement('div');
    overlay.id = 'proofPreviewModal';
    overlay.className = 'fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4';
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) overlay.remove();
    });

    var card = document.createElement('div');
    card.className = 'bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl';

    var header = document.createElement('div');
    header.className = 'px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-3';
    var title = document.createElement('div');
    title.className = 'font-bold text-sm text-gray-900 truncate';
    title.textContent = 'Ảnh minh chứng — ' + studentName + (mssv ? ' (' + mssv + ')' : '');
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'text-gray-400 hover:text-gray-700 font-bold text-lg px-2';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function() { overlay.remove(); });
    header.append(title, closeBtn);

    var body = document.createElement('div');
    body.className = 'p-4 bg-gray-50 flex items-center justify-center max-h-[70vh] overflow-auto';
    var img = document.createElement('img');
    img.src = src;
    img.alt = 'Ảnh minh chứng';
    img.className = 'max-w-full max-h-[62vh] rounded-lg object-contain border border-gray-200 bg-white';
    body.appendChild(img);

    var footer = document.createElement('div');
    footer.className = 'px-5 py-3 border-t border-gray-100 flex justify-end gap-2';
    var dl = document.createElement('a');
    dl.href = src;
    dl.download = 'minhchung_' + (mssv || 'sv') + '.jpg';
    dl.className = 'px-3.5 py-1.5 rounded-lg border border-[#6B46A8] text-[#6B46A8] text-xs font-semibold hover:bg-[#F3EFFB]';
    dl.textContent = 'Tải xuống';
    var okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'px-4 py-1.5 rounded-lg bg-[#6B46A8] text-white text-xs font-semibold hover:bg-[#583790]';
    okBtn.textContent = 'Đóng';
    okBtn.addEventListener('click', function() { overlay.remove(); });
    footer.append(dl, okBtn);

    card.append(header, body, footer);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  var qrQuickSelectedCode = null;

  function getSessionNumberMap() {
    var byCode = new Map();
    allSessions.forEach(function(s) {
      var code = (s.classCode || '').trim().toUpperCase();
      if (!byCode.has(code)) byCode.set(code, []);
      byCode.get(code).push(s);
    });
    var numMap = new Map();
    byCode.forEach(function(list) {
      list.slice().sort(function(a, b) {
        return new Date(a.startedAt) - new Date(b.startedAt);
      }).forEach(function(s, idx) {
        numMap.set(String(s._id), idx + 1);
      });
    });
    return numMap;
  }

  function renderQrQuickList() {
    var el = document.getElementById('qrSessionQuickList');
    el.innerHTML = '';
    if (!allSessions.length) {
      el.innerHTML = '<p class="text-xs text-gray-500">Chưa có buổi nào.</p>';
      return;
    }

    var numMap = getSessionNumberMap();

    // Level 2: show sessions inside selected class code
    if (qrQuickSelectedCode) {
      var classSessions = allSessions
        .filter(function(s) { return (s.classCode || '').trim() === qrQuickSelectedCode; })
        .sort(function(a, b) { return new Date(b.startedAt) - new Date(a.startedAt); });

      if (!classSessions.length) {
        qrQuickSelectedCode = null;
      } else {
        var backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'w-full text-left px-2.5 py-1.5 mb-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-[#6B46A8] hover:bg-[#F3EFFB] flex items-center justify-between';
        backBtn.innerHTML = '<span>← Tất cả mã lớp</span><span class="text-gray-500 font-normal">' + qrQuickSelectedCode + '</span>';
        backBtn.onclick = function() {
          qrQuickSelectedCode = null;
          renderQrQuickList();
        };
        el.appendChild(backBtn);

        classSessions.forEach(function(s) {
          var isSelected = activeQrSession && activeQrSession._id === s._id;
          var open = isSessionOpen(s);
          var sessNum = numMap.get(String(s._id)) || 1;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'w-full text-left p-2.5 rounded-lg border text-xs transition-colors ' + (isSelected ? 'border-[#6B46A8] bg-[#F3EFFB]' : 'border-gray-100 hover:bg-gray-50');
          btn.innerHTML = '<div class="font-bold text-gray-900 flex items-center justify-between gap-2"><span></span><span class="text-[11px] font-semibold"></span></div><div class="text-gray-500 mt-0.5"></div>';
          btn.children[0].children[0].textContent = 'Buổi ' + sessNum;
          btn.children[0].children[1].textContent = open ? 'Đang mở' : 'Đã đóng';
          btn.children[0].children[1].className = open ? 'text-[11px] font-semibold text-emerald-700' : 'text-[11px] font-semibold text-gray-500';
          btn.children[1].textContent = formatVnDateTime(s.startedAt);
          btn.addEventListener('click', function() {
            openQrSession(s);
          });
          el.appendChild(btn);
        });
        return;
      }
    }

    // Level 1: show unique class codes
    var codeGroups = new Map();
    allSessions.forEach(function(s) {
      var code = (s.classCode || '').trim();
      if (!code) return;
      if (!codeGroups.has(code)) {
        codeGroups.set(code, { classCode: code, className: s.className || '', count: 0, hasOpen: false, latestAt: s.startedAt });
      }
      var g = codeGroups.get(code);
      g.count += 1;
      if (isSessionOpen(s)) g.hasOpen = true;
    });

    Array.from(codeGroups.values()).forEach(function(g) {
      var isCurrent = activeQrSession && (activeQrSession.classCode || '').trim() === g.classCode;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-full text-left p-2.5 rounded-lg border text-xs transition-colors ' + (isCurrent ? 'border-[#6B46A8] bg-[#F3EFFB]' : 'border-gray-100 hover:bg-gray-50');
      btn.innerHTML = '<div class="font-bold text-gray-900 truncate flex items-center justify-between gap-2"><span class="truncate"></span><span class="shrink-0 px-1.5 py-0.5 rounded bg-[#F3EFFB] text-[#6B46A8] text-[11px] font-semibold"></span></div><div class="text-gray-500 mt-0.5 flex items-center justify-between"><span class="truncate"></span><span class="shrink-0"></span></div>';
      btn.children[0].children[0].textContent = g.classCode;
      btn.children[0].children[1].textContent = g.count + ' buổi';
      btn.children[1].children[0].textContent = g.className;
      btn.children[1].children[1].textContent = g.hasOpen ? 'Đang mở' : 'Đã đóng';
      btn.children[1].children[1].className = g.hasOpen ? 'shrink-0 text-emerald-700 font-semibold' : 'shrink-0 text-gray-500';
      btn.addEventListener('click', function() {
        qrQuickSelectedCode = g.classCode;
        renderQrQuickList();
      });
      el.appendChild(btn);
    });
  }

  async function refreshLiveQr() {
    if (!activeQrSession) return false;
    try {
      var res = await fetch('/api/sessions/' + encodeURIComponent(activeQrSession._id) + '/qr', { credentials: 'include' });
      if (!res.ok) return false;
      var data = await res.json();
      if (!data.qrDataUrl) return false;
      document.getElementById('qrLiveImg').src = data.qrDataUrl;
      qrRemaining = data.expiresInSeconds;
      qrIntervalSec = data.intervalSeconds || 120;
      updateQrCountdownUI();
      return true;
    } catch {
      return false;
    }
  }

  function updateQrCountdownUI() {
    document.getElementById('qrLiveCountdown').textContent = String(qrRemaining);
    var pct = qrIntervalSec > 0 ? Math.round((qrRemaining / qrIntervalSec) * 100) : 0;
    document.getElementById('qrLiveProgress').style.width = pct + '%';
  }

  async function refreshQrAttendance() {
    if (!activeQrSession) return;
    try {
      var res = await fetch('/api/sessions/' + encodeURIComponent(activeQrSession._id) + '/attendance', { credentials: 'include', cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      document.getElementById('qrAttCount').textContent = String(data.count || 0);
      fillAttendanceRows(document.getElementById('qrAttBody'), data.records || [], activeQrSession, refreshQrAttendance);
    } catch {}
  }

  async function openQrSession(session) {
    clearQrTimers();
    activeQrSession = session;
    renderQrQuickList();
    document.getElementById('qrActiveEmpty').classList.add('hidden');
    document.getElementById('qrActivePanel').classList.remove('hidden');

    var open = isSessionOpen(session);
    var qrTermStr = formatTermLabel(getSessionTerm(session));
    document.getElementById('qrSessionTitle').textContent = (session.classCode || '') + ' — ' + (session.className || '');
    document.getElementById('qrSessionMeta').textContent = (qrTermStr ? qrTermStr + ' • ' : '') + 'Giảng viên: ' + (session.lecturerName || '') + ' • Bắt đầu: ' + formatVnDateTime(session.startedAt) + ' • ' + formatSecurityLabel(session.securityLevel);
    var badge = document.getElementById('qrSessionBadge');
    badge.className = open
      ? 'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
      : 'inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
    badge.textContent = open ? 'Đang mở' : 'Đã đóng';

    var toggleBtn = document.getElementById('qrToggleStatusBtn');
    toggleBtn.textContent = open ? 'Đóng buổi điểm danh' : 'Mở lại buổi điểm danh';
    toggleBtn.onclick = async function() {
      var nextStatus = open ? 'closed' : 'open';
      try {
        var r = await fetch('/api/sessions/' + encodeURIComponent(session._id) + '/status', {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus })
        });
        if (r.ok) {
          await loadAllData(true);
          if (activeQrSession) openQrSession(activeQrSession);
        } else {
          var d = await r.json().catch(function() { return {}; });
          await showNoticeModal({ title: 'Không thể cập nhật', message: d.message || 'Không thể cập nhật trạng thái buổi điểm danh.', isDanger: true });
        }
      } catch {
        await showNoticeModal({ title: 'Lỗi kết nối', message: 'Không thể kết nối máy chủ.', isDanger: true });
      }
    };

    document.getElementById('qrExportCsvBtn').href = '/api/sessions/' + encodeURIComponent(session._id) + '/export';

    var qrManualBtn = document.getElementById('qrManualAttBtn');
    if (qrManualBtn) {
      qrManualBtn.onclick = function() {
        openManualAttModal(session._id, refreshQrAttendance);
      };
    }

    var delBtn = document.getElementById('qrDeleteSessionBtn');
    delBtn.classList.toggle('hidden', open);
    delBtn.onclick = async function() {
      var ok = await showConfirmModal({
        title: 'Xóa buổi điểm danh',
        message: 'Bạn có chắc muốn xóa buổi "' + session.classCode + ' — ' + session.className + '"?',
        confirmText: 'Xóa buổi',
        isDanger: true
      });
      if (!ok) return;
      var r = await fetch('/api/sessions/' + encodeURIComponent(session._id), {
        method: 'DELETE',
        credentials: 'include'
      });
      if (r.ok) {
        clearQrTimers();
        activeQrSession = null;
        document.getElementById('qrActivePanel').classList.add('hidden');
        document.getElementById('qrActiveEmpty').classList.remove('hidden');
        await loadAllData(true);
      } else {
        var d = await r.json().catch(function() { return {}; });
        await showNoticeModal({ title: 'Không thể xóa', message: d.message || 'Không thể xóa buổi điểm danh.', isDanger: true });
      }
    };

    var qrBox = document.getElementById('qrLiveBox');
    if (session.status === 'open') {
      var ok = await refreshLiveQr();
      qrBox.classList.toggle('hidden', !ok);
      if (ok) {
        qrPollTimer = setInterval(refreshLiveQr, 3000);
        qrCountdownTimer = setInterval(function() {
          if (qrRemaining > 1) { qrRemaining -= 1; updateQrCountdownUI(); }
          else refreshLiveQr();
        }, 1000);
      }
    } else {
      qrBox.classList.add('hidden');
    }

    await refreshQrAttendance();
    qrAttPollTimer = setInterval(refreshQrAttendance, 3000);
  }

  function renderProfileInfo(user, stats) {
    var displayName = user.name || user.email || '';
    var isAdmin = user.role === 'admin';
    var permLabel = formatPermissionLabel(user);
    document.getElementById('profileHeaderName').textContent = displayName;
    document.getElementById('profileHeaderEmail').textContent = user.email || '';
    var roleBadge = document.getElementById('profileHeaderRoleBadge');
    if (roleBadge) roleBadge.textContent = isAdmin ? 'Quản trị viên' : ('Giảng viên • ' + permLabel);
    document.getElementById('profileEditName').value = displayName;
    document.getElementById('profileInfoName').textContent = displayName;
    document.getElementById('profileInfoEmail').textContent = user.email || '';
    document.getElementById('profileInfoRole').textContent = isAdmin ? 'Quản trị viên' : 'Giảng viên';
    var permEl = document.getElementById('profileInfoPermission');
    if (permEl) permEl.textContent = permLabel;
    document.getElementById('profileInfoCreated').textContent = formatVnDateTime(user.createdAt);
    document.getElementById('profileInfoLastLogin').textContent = formatVnDateTime(user.lastLoginAt);
    setAvatar(document.getElementById('profileAvatarImg'), document.getElementById('profileAvatarFallback'), user);

    var secLv = String(user.defaultSecurityLevel || 1);
    var secSelect = document.getElementById('qrSecurityLevel');
    if (secSelect) secSelect.value = secLv;
    var secRadios = document.querySelectorAll('input[name="defaultSecurityLevel"]');
    secRadios.forEach(function(r) { r.checked = (r.value === secLv); });

    if (stats) {
      document.getElementById('profileStatSessions').textContent = String(stats.totalSessions || 0);
      document.getElementById('profileStatAtt').textContent = String(stats.totalAttendance || 0);
      document.getElementById('profileStatLatest').textContent = stats.latestSession
        ? stats.latestSession.classCode + ' — ' + stats.latestSession.className + ' (' + formatVnDateTime(stats.latestSession.startedAt) + ')'
        : 'Chưa có dữ liệu';
    }
  }

  function setStatsLoading(loading) {
    document.getElementById('statsSkeleton').classList.toggle('hidden', !loading);
    document.getElementById('statsContent').classList.toggle('hidden', loading);
    if (loading) document.getElementById('statsError').classList.add('hidden');
  }

  function showStatsError(msg) {
    document.getElementById('statsSkeleton').classList.add('hidden');
    document.getElementById('statsContent').classList.add('hidden');
    document.getElementById('statsErrorText').textContent = msg || 'Không thể tải dữ liệu thống kê.';
    document.getElementById('statsError').classList.remove('hidden');
  }

  function renderChart(last7Days) {
    var container = document.getElementById('chartContainer');
    var days = Array.isArray(last7Days) ? last7Days : [];
    if (!days.length) {
      container.innerHTML = '<p class="text-sm text-gray-500 py-8 text-center">Chưa có dữ liệu</p>';
      return;
    }

    var maxVal = 0;
    days.forEach(function(d) { if (d.count > maxVal) maxVal = d.count; });
    var scaleMax = maxVal > 0 ? maxVal : 1;

    var width = 560;
    var height = 210;
    var padTop = 26;
    var padBottom = 34;
    var chartH = height - padTop - padBottom;
    var colW = width / days.length;
    var barW = 36;

    var svgParts = [
      '<svg viewBox="0 0 ' + width + ' ' + height + '" class="w-full h-52" role="img" aria-label="Biểu đồ lượt điểm danh 7 ngày gần nhất">'
    ];
    svgParts.push('<line x1="12" y1="' + (padTop + chartH) + '" x2="' + (width - 12) + '" y2="' + (padTop + chartH) + '" stroke="#E5E7EB" stroke-width="1.5"/>');

    days.forEach(function(d, idx) {
      var xCenter = idx * colW + colW / 2;
      var xBar = xCenter - barW / 2;
      var barH = d.count > 0 ? Math.max(8, Math.round((d.count / scaleMax) * chartH)) : 2;
      var yBar = padTop + chartH - barH;
      var fill = d.count > 0 ? '#6B46A8' : '#E5E7EB';

      svgParts.push(
        '<g>' +
          '<title>' + d.date + ': ' + d.count + ' lượt</title>' +
          '<rect x="' + xBar + '" y="' + yBar + '" width="' + barW + '" height="' + barH + '" rx="6" fill="' + fill + '"/>' +
          '<text x="' + xCenter + '" y="' + (yBar - 7) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#374151">' + d.count + '</text>' +
          '<text x="' + xCenter + '" y="' + (height - 10) + '" text-anchor="middle" font-size="11" fill="#6B7280">' + d.label + '</text>' +
        '</g>'
      );
    });

    svgParts.push('</svg>');
    container.innerHTML = svgParts.join('');
  }

  function renderRecentSessions(list) {
    var tbody = document.getElementById('recentSessionsBody');
    var emptyEl = document.getElementById('recentSessionsEmpty');
    var tableWrap = document.getElementById('recentSessionsTableWrap');
    tbody.innerHTML = '';

    if (!list || !list.length) {
      tableWrap.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }
    tableWrap.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    var now = Date.now();
    list.forEach(function(s) {
      var tr = document.createElement('tr');
      tr.className = 'border-b border-gray-100 hover:bg-purple-50/40 cursor-pointer transition-colors';
      tr.tabIndex = 0;
      function openFromStats() {
        var found = allSessions.find(function(item) { return item._id === s._id; });
        if (found) {
          selectedClassCode = (found.classCode || '').trim();
          selectedClassSession = found;
          switchTab('classes');
        }
      }
      tr.addEventListener('click', openFromStats);
      tr.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFromStats(); }
      });

      var isOpen = s.status === 'open';

      var tdName = document.createElement('td');
      tdName.className = 'py-3 px-3 text-sm font-medium text-gray-900';
      tdName.textContent = s.className || '';

      var tdCode = document.createElement('td');
      tdCode.className = 'py-3 px-3 text-sm text-gray-600';
      tdCode.textContent = s.classCode || '';

      var tdTime = document.createElement('td');
      tdTime.className = 'py-3 px-3 text-sm text-gray-600 whitespace-nowrap';
      tdTime.textContent = formatVnDateTime(s.startedAt);

      var tdCount = document.createElement('td');
      tdCount.className = 'py-3 px-3 text-sm font-semibold text-gray-900';
      tdCount.textContent = String(s.attendanceCount || 0);

      var tdStatus = document.createElement('td');
      tdStatus.className = 'py-3 px-3';
      var badge = document.createElement('span');
      badge.className = isOpen
        ? 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700'
        : 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600';
      badge.textContent = isOpen ? 'Đang mở' : 'Đã đóng';
      tdStatus.appendChild(badge);

      tr.append(tdName, tdCode, tdTime, tdCount, tdStatus);
      tbody.appendChild(tr);
    });
  }

  function renderLatestAttendance(list) {
    var container = document.getElementById('latestAttList');
    var emptyEl = document.getElementById('latestAttEmpty');
    container.innerHTML = '';

    if (!list || !list.length) {
      container.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }
    container.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    list.forEach(function(item) {
      var li = document.createElement('li');
      li.className = 'py-2.5 flex items-center justify-between gap-3 border-b border-gray-100 last:border-b-0';

      var left = document.createElement('div');
      left.className = 'min-w-0';
      var nameEl = document.createElement('div');
      nameEl.className = 'text-sm font-semibold text-gray-900 truncate';
      nameEl.textContent = (item.name || '') + ' (' + (item.mssv || '') + ')';
      var classEl = document.createElement('div');
      classEl.className = 'text-xs text-gray-500 truncate';
      classEl.textContent = (item.classCode || '') + ' — ' + (item.className || '');
      left.append(nameEl, classEl);

      var right = document.createElement('div');
      right.className = 'text-xs text-gray-500 whitespace-nowrap shrink-0';
      right.textContent = formatVnDateTime(item.scannedAt);

      li.append(left, right);
      container.appendChild(li);
    });
  }

  function renderStats(stats) {
    currentStats = stats;
    document.getElementById('homeStatAtt').textContent = String(stats.totalAttendance || 0);
    document.getElementById('statTotalSessions').textContent = String(stats.totalSessions || 0);
    document.getElementById('statTotalAtt').textContent = String(stats.totalAttendance || 0);
    document.getElementById('statDistinctStudents').textContent = String(stats.distinctStudents || 0);
    document.getElementById('statOpenSessions').textContent = String(stats.openSessions || 0);
    document.getElementById('statAvgStudents').textContent = String(stats.avgStudentsPerSession || 0);
    if (document.getElementById('statPunctuality')) {
      document.getElementById('statPunctuality').textContent = (stats.punctualityRate != null ? stats.punctualityRate : 100) + '%';
    }
    if (document.getElementById('statRiskBreakdown')) {
      var rs = stats.riskSummary || { low: 0, medium: 0, high: 0 };
      document.getElementById('statRiskBreakdown').textContent =
        'Thấp: ' + (rs.low || 0) + ' • TB: ' + (rs.medium || 0) + ' • Cao: ' + (rs.high || 0);
    }
    if (document.getElementById('statEdgeLatency')) {
      document.getElementById('statEdgeLatency').textContent =
        stats.avgLivenessLatencyMs != null ? (stats.avgLivenessLatencyMs + ' ms') : '—';
    }

    renderChart(stats.last7Days || []);
    renderRecentSessions(stats.recentSessions || []);
    renderLatestAttendance(stats.latestAttendance || []);
    if (currentUser) renderProfileInfo(currentUser, stats);

    if (autoRefreshTimer) { clearInterval(autoRefreshTimer); autoRefreshTimer = null; }
    if ((stats.openSessions || 0) > 0) {
      autoRefreshTimer = setInterval(function() {
        loadStats(true);
      }, 10000);
    }
  }

  async function loadStats(silent) {
    if (!silent) setStatsLoading(true);
    try {
      var res = await fetch('/api/stats/lecturer', { credentials: 'include' });
      if (res.status === 401) { showGuest(); return; }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      setStatsLoading(false);
      renderStats(data);
    } catch {
      if (!silent) showStatsError('Không thể tải dữ liệu thống kê.');
    }
  }

  function showInlineAlert(el, msg, isSuccess) {
    el.textContent = msg;
    el.className = isSuccess
      ? 'mb-4 px-3.5 py-2.5 rounded-lg text-sm bg-emerald-50 text-emerald-700 border border-emerald-200'
      : 'mb-4 px-3.5 py-2.5 rounded-lg text-sm bg-red-50 text-red-700 border border-red-200';
  }

  if (menuBtn) menuBtn.addEventListener('click', openDrawer);
  if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeDrawer);
  if (backdropEl) backdropEl.addEventListener('click', closeDrawer);

  Object.keys(navButtons).forEach(function(tab) {
    navButtons[tab].addEventListener('click', function() { switchTab(tab); });
  });

  document.getElementById('topbarProfileBtn').addEventListener('click', function() { switchTab('profile'); });
  document.getElementById('homeQuickQrBtn').addEventListener('click', function() { switchTab('qr'); });
  document.getElementById('homeOpenAllBtn').addEventListener('click', function() { switchTab('qr'); });
  document.getElementById('homeQuickClassesBtn').addEventListener('click', function() {
    selectedClassCode = null;
    selectedClassSession = null;
    switchTab('classes');
  });
  document.getElementById('homeSubjectsAllBtn').addEventListener('click', function() {
    selectedClassCode = null;
    selectedClassSession = null;
    switchTab('classes');
  });

  document.getElementById('classesBackHomeBtn').addEventListener('click', function() { switchTab('home'); });
  document.getElementById('qrBackHomeBtn').addEventListener('click', function() { switchTab('home'); });
  document.getElementById('statsBackHomeBtn').addEventListener('click', function() { switchTab('home'); });
  document.getElementById('profileBackHomeBtn').addEventListener('click', function() { switchTab('home'); });
  if (document.getElementById('noPermProfileBtn')) {
    document.getElementById('noPermProfileBtn').addEventListener('click', function() { switchTab('profile'); });
  }

  document.getElementById('classesSearchInput').addEventListener('input', renderClassesView);
  ['classesYearFilter', 'classesSemesterFilter'].forEach(function(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function() {
      selectedClassCode = null;
      selectedClassSession = null;
      renderClassesView();
    });
  });
  if (document.getElementById('classesDateFilter')) {
    document.getElementById('classesDateFilter').addEventListener('change', function() {
      if (this.value && classesViewMode !== 'date') {
        classesViewMode = 'date';
        var byClassBtn = document.getElementById('viewModeByClassBtn');
        var byDateBtn = document.getElementById('viewModeByDateBtn');
        if (byClassBtn && byDateBtn) {
          byDateBtn.className = 'px-3 py-1.5 rounded-md bg-[#6B46A8] text-white';
          byClassBtn.className = 'px-3 py-1.5 rounded-md text-gray-600 hover:text-[#6B46A8]';
        }
      }
      selectedClassCode = null;
      selectedClassSession = null;
      renderClassesView();
    });
  }
  if (document.getElementById('viewModeByClassBtn') && document.getElementById('viewModeByDateBtn')) {
    var byClassBtn = document.getElementById('viewModeByClassBtn');
    var byDateBtn = document.getElementById('viewModeByDateBtn');
    byClassBtn.addEventListener('click', function() {
      classesViewMode = 'class';
      selectedClassCode = null;
      selectedClassSession = null;
      byClassBtn.className = 'px-3 py-1.5 rounded-md bg-[#6B46A8] text-white';
      byDateBtn.className = 'px-3 py-1.5 rounded-md text-gray-600 hover:text-[#6B46A8]';
      renderClassesView();
    });
    byDateBtn.addEventListener('click', function() {
      classesViewMode = 'date';
      selectedClassCode = null;
      selectedClassSession = null;
      byDateBtn.className = 'px-3 py-1.5 rounded-md bg-[#6B46A8] text-white';
      byClassBtn.className = 'px-3 py-1.5 rounded-md text-gray-600 hover:text-[#6B46A8]';
      renderClassesView();
    });
  }
  if (document.getElementById('detailPrintBtn')) {
    document.getElementById('detailPrintBtn').addEventListener('click', function() {
      var titleText = document.getElementById('classDetailTitle').textContent || 'Danh sách điểm danh';
      var metaText = document.getElementById('classDetailMeta').textContent || '';
      var tableEl = document.getElementById('classDetailAttBody').closest('table');
      var win = window.open('', '_blank', 'width=960,height=720');
      if (!win || !tableEl) return;
      var doc = win.document;
      doc.open();
      doc.write('<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>In danh sách</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{font-size:12px;color:#555;margin:0 0 16px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #d1d5db;padding:6px 8px;text-align:left}th{background:#f3f4f6}</style></head><body></body></html>');
      doc.close();
      var h1 = doc.createElement('h1');
      h1.textContent = titleText;
      var p = doc.createElement('p');
      p.textContent = metaText;
      var cloned = tableEl.cloneNode(true);
      doc.body.append(h1, p, cloned);
      win.focus();
      win.print();
    });
  }
  document.getElementById('classesNewSessionBtn').addEventListener('click', function() {
    if (selectedClassCode) {
      document.getElementById('qrClassCode').value = selectedClassCode;
      var matched = allSessions.find(function(s) { return (s.classCode || '').trim() === selectedClassCode; });
      if (matched && matched.className) document.getElementById('qrClassName').value = matched.className;
      updateNextSessionHint();
    }
    switchTab('qr');
  });
  document.getElementById('backToSubjectsBtn').addEventListener('click', function() {
    selectedClassCode = null;
    selectedClassSession = null;
    renderClassesView();
  });
  document.getElementById('backToCodesBtn').addEventListener('click', function() {
    selectedClassSession = null;
    renderClassesView();
  });

  var qrCodeInput = document.getElementById('qrClassCode');
  var qrNameInput = document.getElementById('qrClassName');
  var qrNextHint = document.getElementById('qrNextSessionHint');
  var lastAutoFilledName = '';
  var lastAutoMatchedCode = '';

  async function updateNextSessionHint() {
    if (!qrCodeInput || !qrNextHint) return;
    var submitBtn = document.getElementById('qrCreateSubmitBtn');
    var qrYearEl = document.getElementById('qrAcademicYear');
    var qrSemEl = document.getElementById('qrSemester');
    var rawCode = (qrCodeInput.value || '').trim();
    var code = rawCode.toUpperCase();
    if (!code) {
      qrNextHint.classList.add('hidden');
      qrNextHint.textContent = '';
      if (lastAutoMatchedCode) {
        lastAutoMatchedCode = '';
        populateTermSelects(true);
      }
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    var matched = allSessions.filter(function(s) {
      return (s.classCode || '').trim().toUpperCase() === code;
    });
    if (matched.length > 0) {
      var existingName = matched[0].className || '';
      var exactCode = matched[0].classCode || rawCode;
      if (existingName && (!qrNameInput.value.trim() || qrNameInput.value.trim() === lastAutoFilledName)) {
        qrNameInput.value = existingName;
        lastAutoFilledName = existingName;
      }
      if (code !== lastAutoMatchedCode) {
        var matchedTerm = getSessionTerm(matched[0]);
        if (qrYearEl && matchedTerm.academicYear) {
          if (!Array.from(qrYearEl.options).some(function(o) { return o.value === matchedTerm.academicYear; })) {
            var opt = document.createElement('option');
            opt.value = matchedTerm.academicYear;
            opt.textContent = matchedTerm.academicYear;
            qrYearEl.appendChild(opt);
          }
          qrYearEl.value = matchedTerm.academicYear;
        }
        if (qrSemEl && matchedTerm.semester) {
          qrSemEl.value = matchedTerm.semester;
        }
        lastAutoMatchedCode = code;
      }
      qrNextHint.className = 'mt-1.5 text-xs font-medium text-[#6B46A8]';
      qrNextHint.textContent = 'Lớp này đã có ' + matched.length + ' buổi → Buổi tiếp theo: Buổi ' + (matched.length + 1);
      qrNextHint.classList.remove('hidden');

      try {
        var cfgRes = await fetch('/api/sessions/class-config/' + encodeURIComponent(exactCode), { credentials: 'include' });
        if (cfgRes.ok) {
          var cfg = await cfgRes.json();
          if (cfg.totalSessions > 0 && matched.length >= cfg.totalSessions) {
            qrNextHint.className = 'mt-1.5 text-xs font-semibold text-red-600';
            qrNextHint.textContent = 'Đã tạo đủ ' + matched.length + '/' + cfg.totalSessions + ' buổi. Vào Danh sách lớp tăng tổng số buổi để tạo thêm.';
            return;
          }
        }
      } catch {}
      if (submitBtn) submitBtn.disabled = false;
    } else {
      if (qrNameInput.value.trim() === lastAutoFilledName) {
        qrNameInput.value = '';
        lastAutoFilledName = '';
      }
      if (lastAutoMatchedCode) {
        lastAutoMatchedCode = '';
        populateTermSelects(true);
      }
      qrNextHint.className = 'mt-1.5 text-xs font-medium text-[#6B46A8]';
      qrNextHint.textContent = 'Mã lớp mới → Buổi 1';
      qrNextHint.classList.remove('hidden');
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  if (qrCodeInput) {
    qrCodeInput.addEventListener('input', updateNextSessionHint);
    qrCodeInput.addEventListener('change', updateNextSessionHint);
  }

  var lecturerGeoLat = null;
  var lecturerGeoLng = null;
  var geoCheckbox = document.getElementById('qrGeoEnabled');
  var geoOptions = document.getElementById('qrGeoOptions');
  var geoStatusEl = document.getElementById('qrGeoStatus');

  function captureLecturerGeo() {
    if (!geoStatusEl) return;
    if (!navigator.geolocation) {
      geoStatusEl.textContent = 'Trình duyệt không hỗ trợ GPS';
      return;
    }
    geoStatusEl.textContent = 'Đang lấy tọa độ...';
    navigator.geolocation.getCurrentPosition(
      function(pos) {
        lecturerGeoLat = pos.coords.latitude;
        lecturerGeoLng = pos.coords.longitude;
        geoStatusEl.textContent = 'Đã khóa GPS (~' + Math.round(pos.coords.accuracy || 0) + 'm)';
      },
      function() {
        lecturerGeoLat = null;
        lecturerGeoLng = null;
        geoStatusEl.textContent = 'Chưa cấp quyền GPS';
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }

  if (geoCheckbox && geoOptions) {
    geoCheckbox.addEventListener('change', function() {
      geoOptions.classList.toggle('hidden', !geoCheckbox.checked);
      if (geoCheckbox.checked) captureLecturerGeo();
    });
  }

  document.getElementById('qrCreateForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    var btn = document.getElementById('qrCreateSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Đang tạo...';
    try {
      var geoEnabled = Boolean(geoCheckbox && geoCheckbox.checked);
      if (geoEnabled && (lecturerGeoLat == null || lecturerGeoLng == null)) {
        await showNoticeModal({ title: 'Thiếu tọa độ GPS', message: 'Vui lòng cấp quyền vị trí trên trình duyệt trước khi bật Geofencing.', isDanger: true });
        captureLecturerGeo();
        return;
      }
      var res = await fetch('/api/sessions', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classCode: document.getElementById('qrClassCode').value,
          className: document.getElementById('qrClassName').value,
          academicYear: document.getElementById('qrAcademicYear') ? document.getElementById('qrAcademicYear').value : '',
          semester: document.getElementById('qrSemester') ? document.getElementById('qrSemester').value : '',
          durationMinutes: document.getElementById('qrDuration').value,
          securityLevel: document.getElementById('qrSecurityLevel') ? document.getElementById('qrSecurityLevel').value : 1,
          geoEnabled: geoEnabled,
          geoLat: lecturerGeoLat,
          geoLng: lecturerGeoLng,
          geoRadiusMeters: document.getElementById('qrGeoRadius') ? document.getElementById('qrGeoRadius').value : 100
        })
      });
      var data = await res.json();
      if (!res.ok) {
        await showNoticeModal({ title: 'Không thể tạo buổi', message: data.message || 'Không thể tạo buổi điểm danh.', isDanger: true });
        return;
      }
      document.getElementById('qrCreateForm').reset();
      document.getElementById('qrDuration').value = '10';
      if (document.getElementById('qrSecurityLevel') && currentUser) {
        document.getElementById('qrSecurityLevel').value = String(currentUser.defaultSecurityLevel || 1);
      }
      lastAutoFilledName = '';
      lastAutoMatchedCode = '';
      populateTermSelects(true);
      if (qrNextHint) qrNextHint.classList.add('hidden');
      await loadAllData(true);
      openQrSession(data.session);
    } catch {
      await showNoticeModal({ title: 'Lỗi kết nối', message: 'Không thể kết nối máy chủ hoặc có lỗi xảy ra.', isDanger: true });
    } finally {
      btn.disabled = false;
      btn.textContent = 'Tạo và mở điểm danh';
    }
  });

  document.getElementById('profileUpdateForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    var alertEl = document.getElementById('profileUpdateAlert');
    var btn = document.getElementById('profileSaveBtn');
    var name = document.getElementById('profileEditName').value.trim();
    var fileInput = document.getElementById('profileEditAvatar');
    var file = fileInput.files && fileInput.files[0];
    if (!name) { showInlineAlert(alertEl, 'Họ và tên không được để trống.', false); return; }
    if (file && file.size > 10 * 1024 * 1024) { showInlineAlert(alertEl, 'Ảnh đại diện phải nhỏ hơn 10MB.', false); return; }

    var fd = new FormData();
    fd.append('name', name);
    if (file) fd.append('avatar', file);

    btn.disabled = true;
    btn.textContent = 'Đang lưu...';
    try {
      var res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        credentials: 'include',
        body: fd
      });
      var data = await res.json();
      if (!res.ok) { showInlineAlert(alertEl, data.message || 'Cập nhật thất bại.', false); return; }
      currentUser = data.user;
      applyUserHeader(currentUser);
      renderProfileInfo(currentUser, currentStats);
      fileInput.value = '';
      showInlineAlert(alertEl, data.message || 'Đã cập nhật thông tin cá nhân.', true);
    } catch {
      showInlineAlert(alertEl, 'Không thể kết nối server.', false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Lưu thông tin';
    }
  });

  document.getElementById('profilePwdForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    var alertEl = document.getElementById('profilePwdAlert');
    var btn = document.getElementById('profilePwdSaveBtn');
    var oldPassword = document.getElementById('profileOldPwd').value;
    var newPassword = document.getElementById('profileNewPwd').value;
    var confirmPwd = document.getElementById('profileConfirmPwd').value;

    if (newPassword.length < 6) { showInlineAlert(alertEl, 'Mật khẩu mới phải có ít nhất 6 ký tự.', false); return; }
    if (newPassword !== confirmPwd) { showInlineAlert(alertEl, 'Mật khẩu xác nhận không khớp.', false); return; }

    btn.disabled = true;
    btn.textContent = 'Đang xử lý...';
    try {
      var res = await fetch('/api/auth/change-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: oldPassword, newPassword: newPassword })
      });
      var data = await res.json();
      if (!res.ok) { showInlineAlert(alertEl, data.message || 'Đổi mật khẩu thất bại.', false); return; }
      document.getElementById('profilePwdForm').reset();
      showInlineAlert(alertEl, 'Đổi mật khẩu thành công.', true);
    } catch {
      showInlineAlert(alertEl, 'Không thể kết nối server.', false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Cập nhật mật khẩu';
    }
  });

  if (document.getElementById('profileSecurityForm')) {
    document.getElementById('profileSecurityForm').addEventListener('submit', async function(e) {
      e.preventDefault();
      var alertEl = document.getElementById('profileSecurityAlert');
      var btn = document.getElementById('profileSecuritySaveBtn');
      var checked = document.querySelector('input[name="defaultSecurityLevel"]:checked');
      var level = checked ? parseInt(checked.value, 10) : 1;
      btn.disabled = true;
      btn.textContent = 'Đang lưu...';
      try {
        var res = await fetch('/api/auth/security-settings', {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ defaultSecurityLevel: level })
        });
        var data = await res.json();
        if (!res.ok) { showInlineAlert(alertEl, data.message || 'Lưu cài đặt thất bại.', false); return; }
        if (currentUser) currentUser.defaultSecurityLevel = data.defaultSecurityLevel;
        if (document.getElementById('qrSecurityLevel')) {
          document.getElementById('qrSecurityLevel').value = String(data.defaultSecurityLevel);
        }
        showInlineAlert(alertEl, data.message || 'Đã lưu cài đặt bảo mật mặc định.', true);
      } catch {
        showInlineAlert(alertEl, 'Không thể kết nối server.', false);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Lưu cài đặt bảo mật';
      }
    });
  }

  document.getElementById('refreshStatsBtn').addEventListener('click', function() { loadStats(false); });
  document.getElementById('retryStatsBtn').addEventListener('click', function() { loadStats(false); });

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function() {
      fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
        .finally(function() { window.location.replace('/login'); });
    });
  }

  window.addEventListener('pageshow', function(e) {
    if (e.persisted) {
      fetch('/api/me', { credentials: 'include' })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(d) {
          if (!d || !d.user || (d.user.role !== 'lecturer' && d.user.role !== 'admin')) {
            window.location.replace('/login');
          }
        })
        .catch(function() { window.location.replace('/login'); });
    }
  });

  fetch('/api/me', { credentials: 'include' })
    .then(function(res) {
      if (!res.ok) return null;
      return res.json();
    })
    .then(function(data) {
      if (data && data.user && (data.user.role === 'lecturer' || data.user.role === 'admin')) {
        showDashboard(data.user);
      } else {
        window.location.replace('/login');
      }
    })
    .catch(function() {
      window.location.replace('/login');
    });
})();
