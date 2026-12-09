(function() {
  const params = new URLSearchParams(window.location.search);
  const qrToken = params.get('t') || '';

  const loadingView = document.getElementById('loadingView');
  const errorView = document.getElementById('errorView');
  const formView = document.getElementById('formView');
  const successView = document.getElementById('successView');
  const formAlert = document.getElementById('formAlert');
  const formAlertText = document.getElementById('formAlertText');
  const faceGateBox = document.getElementById('faceGateBox');
  const faceGateAlert = document.getElementById('faceGateAlert');
  const faceGateAlertText = document.getElementById('faceGateAlertText');
  const faceCameraWrap = document.getElementById('faceCameraWrap');
  const faceVideo = document.getElementById('faceVideo');
  const faceCanvas = document.getElementById('faceCanvas');
  const openFaceCamBtn = document.getElementById('openFaceCamBtn');
  const captureFaceBtn = document.getElementById('captureFaceBtn');
  const submitBtn = document.getElementById('submitBtn');
  let currentSessionId = '';
  let currentSecurityLevel = 1;
  let scanSessionToken = '';
  let faceVerifyToken = '';
  let faceStream = null;
  let requiresGeo = false;
  let geoRadiusMeters = 0;
  let studentLat = null;
  let studentLng = null;
  let livenessChallenge = { code: 'BLINK', label: 'Chớp mắt 2 lần' };
  let livenessEngineUsed = '';
  let livenessLatencyMs = null;

  const geoStatusBox = document.getElementById('geoStatusBox');
  const geoStatusText = document.getElementById('geoStatusText');
  const retryGeoBtn = document.getElementById('retryGeoBtn');
  const faceChallengeLabel = document.getElementById('faceChallengeLabel');

  function fetchStudentGeo() {
    if (!requiresGeo || !geoStatusBox || !geoStatusText) return;
    geoStatusBox.classList.remove('hidden');
    if (retryGeoBtn) retryGeoBtn.classList.add('hidden');
    geoStatusText.style.color = '#004482';
    geoStatusText.textContent = 'Đang lấy GPS...';
    if (!navigator.geolocation) {
      geoStatusText.style.color = '#DC2626';
      geoStatusText.textContent = 'Không hỗ trợ GPS';
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        studentLat = pos.coords.latitude;
        studentLng = pos.coords.longitude;
        geoStatusText.style.color = '#059669';
        geoStatusText.textContent = `GPS hợp lệ (${geoRadiusMeters}m)`;
      },
      () => {
        studentLat = null;
        studentLng = null;
        geoStatusText.style.color = '#DC2626';
        geoStatusText.textContent = 'Cần bật GPS';
        if (retryGeoBtn) retryGeoBtn.classList.remove('hidden');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }
  if (retryGeoBtn) retryGeoBtn.addEventListener('click', fetchStudentGeo);

  function stopFaceCamera() {
    if (faceStream) {
      faceStream.getTracks().forEach(t => t.stop());
      faceStream = null;
    }
    if (faceVideo) faceVideo.srcObject = null;
    if (faceCameraWrap) faceCameraWrap.classList.add('hidden');
  }

  function showFaceAlert(msg, type) {
    if (!faceGateAlert || !faceGateAlertText) return;
    faceGateAlertText.textContent = msg;
    faceGateAlert.className = `alert alert-${type === 'success' ? 'success' : 'error'}`;
  }

  function getDeviceId() {
    try {
      let id = localStorage.getItem('tdmu_device_id');
      if (!id || id.length < 8) {
        id = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
        localStorage.setItem('tdmu_device_id', id);
      }
      return id;
    } catch {
      return '';
    }
  }

  function show(view) {
    [loadingView, errorView, formView, successView].forEach(v => v.classList.add('hidden'));
    view.classList.remove('hidden');
  }

  function showFormAlert(msg, type) {
    formAlertText.textContent = msg;
    formAlert.className = `alert alert-${type === 'success' ? 'success' : 'error'}`;
  }

  function hideFormAlert() { formAlert.classList.add('hidden'); }

  async function checkToken() {
    if (!qrToken) { document.getElementById('errorText').textContent = 'Không tìm thấy mã QR. Vui lòng quét lại mã QR trên màn hình giảng viên.'; show(errorView); return; }
    try {
      const res = await fetch(`/api/attendance/info?t=${encodeURIComponent(qrToken)}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) { document.getElementById('errorText').textContent = data.message || 'Mã QR không hợp lệ.'; show(errorView); return; }
      currentSessionId = data.sessionId;
      scanSessionToken = data.scanToken || '';
      try {
        if (localStorage.getItem(`tdmu_attended_${currentSessionId}`)) {
          document.getElementById('errorText').textContent = 'Thiết bị này đã điểm danh cho buổi học này rồi. Không thể điểm danh hộ sinh viên khác.';
          show(errorView);
          return;
        }
      } catch {}
      document.getElementById('className').textContent = data.className;
      document.getElementById('classCode').textContent = `${data.classCode} • ${data.lecturerName}`;
      currentSecurityLevel = parseInt(data.securityLevel, 10) || 1;
      requiresGeo = Boolean(data.requiresGeo);
      geoRadiusMeters = parseInt(data.geoRadiusMeters, 10) || 100;
      if (data.livenessChallenge && data.livenessChallenge.code) {
        livenessChallenge = data.livenessChallenge;
      }
      const badgeEl = document.getElementById('securityLevelBadge');
      if (badgeEl) {
        const parts = [];
        if (currentSecurityLevel === 2) parts.push('Wi-Fi');
        else if (currentSecurityLevel === 3) parts.push('Wi-Fi • Khuôn mặt');
        if (requiresGeo) parts.push(`GPS ${geoRadiusMeters}m`);
        badgeEl.textContent = parts.join(' • ');
      }
      if (requiresGeo) fetchStudentGeo();
      if (currentSecurityLevel >= 3 && faceGateBox) {
        faceGateBox.classList.remove('hidden');
        if (faceChallengeLabel) faceChallengeLabel.textContent = livenessChallenge.label;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Quét mặt trước';
      }
      show(formView);
    } catch { document.getElementById('errorText').textContent = 'Không thể kết nối server. Vui lòng thử lại.'; show(errorView); }
  }

  const emailInput = document.getElementById('emailInput');
  const mssvInput = document.getElementById('mssvInput');

  emailInput.addEventListener('input', () => {
    if (mssvInput.value.trim()) return;
    const val = emailInput.value.trim().toLowerCase();
    const match = val.match(/^(\d{13})@/);
    if (match) mssvInput.value = match[1];
  });

  if (openFaceCamBtn) {
    openFaceCamBtn.addEventListener('click', async () => {
      if (faceGateAlert) faceGateAlert.classList.add('hidden');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showFaceAlert('Trình duyệt không hỗ trợ truy cập camera.', 'error');
        return;
      }
      try {
        stopFaceCamera();
        faceStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        faceVideo.srcObject = faceStream;
        faceCameraWrap.classList.remove('hidden');
        captureFaceBtn.classList.remove('hidden');
        openFaceCamBtn.textContent = 'Bật lại camera';
      } catch {
        showFaceAlert('Không thể mở camera. Vui lòng cấp quyền camera cho trình duyệt.', 'error');
      }
    });
  }

  if (captureFaceBtn) {
    function captureFrameData() {
      const maxW = 320;
      const scale = faceVideo.videoWidth > maxW ? (maxW / faceVideo.videoWidth) : 1;
      const w = Math.round(faceVideo.videoWidth * scale);
      const h = Math.round(faceVideo.videoHeight * scale);
      faceCanvas.width = w;
      faceCanvas.height = h;
      const ctx = faceCanvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(faceVideo, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h).data;
      const dataUrl = faceCanvas.toDataURL('image/jpeg', 0.68);
      return { w, h, imgData, dataUrl };
    }

    function calcFrameDiff(a, b) {
      const len = Math.min(a.imgData.length, b.imgData.length);
      let sum = 0;
      let count = 0;
      for (let i = 0; i < len; i += 16) {
        const lumA = (a.imgData[i] + a.imgData[i + 1] + a.imgData[i + 2]) / 3;
        const lumB = (b.imgData[i] + b.imgData[i + 1] + b.imgData[i + 2]) / 3;
        sum += Math.abs(lumA - lumB);
        count++;
      }
      return count ? sum / count : 0;
    }

    function hasValidBrightness(frame) {
      let sum = 0;
      let min = 255;
      let max = 0;
      let count = 0;
      for (let i = 0; i < frame.imgData.length; i += 16) {
        const lum = (frame.imgData[i] + frame.imgData[i + 1] + frame.imgData[i + 2]) / 3;
        sum += lum;
        if (lum < min) min = lum;
        if (lum > max) max = lum;
        count++;
      }
      const avg = count ? sum / count : 0;
      return avg > 20 && avg < 245 && (max - min) > 25;
    }

    let cachedLandmarker = null;
    async function getMediaPipeLandmarker() {
      if (cachedLandmarker) return cachedLandmarker;
      const loadPromise = (async () => {
        const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        cachedLandmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU'
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 2
        });
        return cachedLandmarker;
      })();
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500));
      return Promise.race([loadPromise, timeoutPromise]);
    }

    async function runMediaPipeChallenge(landmarker, challengeCode) {
      const fStart = captureFrameData();
      let baselineYaw = null;
      let blinkCount = 0;
      let eyeClosed = false;
      const deadline = performance.now() + 7000;

      while (performance.now() < deadline) {
        const res = landmarker.detectForVideo(faceVideo, performance.now());
        const faces = res && res.faceLandmarks ? res.faceLandmarks : [];
        if (faces.length === 1) {
          const lm = faces[0];
          const nose = lm[1];
          const leftCheek = lm[234];
          const rightCheek = lm[454];
          const faceWidth = Math.max(0.05, Math.abs(rightCheek.x - leftCheek.x));
          const midX = (leftCheek.x + rightCheek.x) / 2;
          const yaw = (nose.x - midX) / faceWidth;
          if (baselineYaw === null) baselineYaw = yaw;

          if (challengeCode === 'BLINK') {
            const cats = (res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories) || [];
            const leftBlink = (cats.find(c => c.categoryName === 'eyeBlinkLeft') || {}).score || 0;
            const rightBlink = (cats.find(c => c.categoryName === 'eyeBlinkRight') || {}).score || 0;
            const avgBlink = (leftBlink + rightBlink) / 2;
            if (!eyeClosed && avgBlink > 0.35) {
              eyeClosed = true;
            } else if (eyeClosed && avgBlink < 0.22) {
              eyeClosed = false;
              blinkCount += 1;
              if (faceChallengeLabel) {
                faceChallengeLabel.textContent = `${livenessChallenge.label} (${blinkCount}/2)`;
              }
              if (blinkCount >= 2) {
                const fEnd = captureFrameData();
                return { f1: fStart.dataUrl, f2: fEnd.dataUrl };
              }
            }
          } else {
            const deltaYaw = Math.abs(yaw - baselineYaw);
            if (deltaYaw > 0.12) {
              const fEnd = captureFrameData();
              return { f1: fStart.dataUrl, f2: fEnd.dataUrl };
            }
          }
        }
        await new Promise(r => setTimeout(r, 80));
      }
      throw new Error(`Chưa hoàn thành thử thách "${livenessChallenge.label}". Vui lòng thử lại.`);
    }

    captureFaceBtn.addEventListener('click', async () => {
      if (!faceVideo || !faceVideo.videoWidth) {
        showFaceAlert('Camera chưa sẵn sàng, vui lòng thử lại.', 'error');
        return;
      }
      captureFaceBtn.disabled = true;
      captureFaceBtn.textContent = livenessChallenge.label + '...';
      if (faceGateAlert) faceGateAlert.classList.add('hidden');
      const t0 = performance.now();
      try {
        let f1Url = '';
        let f2Url = '';
        let engine = 'canvas-motion';

        let landmarker = null;
        try {
          landmarker = await getMediaPipeLandmarker();
        } catch {
          landmarker = null;
        }

        if (landmarker) {
          engine = 'mediapipe-face-landmarker';
          const pair = await runMediaPipeChallenge(landmarker, livenessChallenge.code);
          f1Url = pair.f1;
          f2Url = pair.f2;
        } else {
          if ('FaceDetector' in window) {
            try {
              const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 3 });
              const faces = await detector.detect(faceVideo);
              if (!faces || faces.length !== 1) {
                showFaceAlert(faces && faces.length > 1 ? 'Phát hiện nhiều hơn 1 khuôn mặt.' : 'Không thấy khuôn mặt trước camera.', 'error');
                return;
              }
            } catch {}
          }
          const f1 = captureFrameData();
          if (!hasValidBrightness(f1)) {
            showFaceAlert('Camera quá tối hoặc bị che. Vui lòng nhìn rõ vào camera.', 'error');
            return;
          }
          await new Promise(r => setTimeout(r, 600));
          const f2 = captureFrameData();
          await new Promise(r => setTimeout(r, 600));
          const f3 = captureFrameData();

          const maxMotion = Math.max(calcFrameDiff(f1, f2), calcFrameDiff(f2, f3), calcFrameDiff(f1, f3));
          if (maxMotion < 1.5) {
            showFaceAlert('Không phát hiện chuyển động (ảnh tĩnh). Vui lòng cử động nhẹ khuôn mặt.', 'error');
            return;
          }
          if (maxMotion > 75) {
            showFaceAlert('Camera rung lắc quá mạnh. Vui lòng giữ máy ổn định.', 'error');
            return;
          }
          f1Url = f1.dataUrl;
          f2Url = f3.dataUrl;
        }

        const latencyMs = Math.round(performance.now() - t0);
        const res = await fetch('/api/attendance/verify-face', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: qrToken,
            scanToken: scanSessionToken,
            frames: [f1Url, f2Url],
            challengeCode: livenessChallenge.code,
            challengePassed: true,
            engine,
            latencyMs
          })
        });
        const data = await res.json();
        if (!res.ok) {
          showFaceAlert(data.message || 'Xác thực khuôn mặt thất bại.', 'error');
          return;
        }
        faceVerifyToken = data.faceVerifyToken;
        livenessEngineUsed = data.livenessEngine || engine;
        livenessLatencyMs = data.livenessLatencyMs != null ? data.livenessLatencyMs : latencyMs;
        stopFaceCamera();
        captureFaceBtn.classList.add('hidden');
        openFaceCamBtn.classList.add('hidden');
        showFaceAlert(`Đã xác thực (${livenessLatencyMs}ms)`, 'success');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Điểm danh';
      } catch (err) {
        showFaceAlert((err && err.message) || 'Xác thực thất bại, vui lòng thử lại.', 'error');
      } finally {
        captureFaceBtn.disabled = false;
        captureFaceBtn.textContent = 'Chụp & Xác thực';
      }
    });
  }

  async function compressProofImage(file) {
    if (!file || !file.type.startsWith('image/')) return file;
    if (file.size <= 120 * 1024) return file;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, { resizeWidth: 720, resizeQuality: 'medium' });
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.72));
        if (blob) return new File([blob], 'proof.jpg', { type: 'image/jpeg' });
      } catch {}
    }

    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxW = 720;
        const scale = img.width > maxW ? (maxW / img.width) : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => {
          resolve(blob ? new File([blob], 'proof.jpg', { type: 'image/jpeg' }) : file);
        }, 'image/jpeg', 0.72);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  const proofFileInput = document.getElementById('proofImage');
  let proofPrecompressed = null;
  let proofCompressPromise = null;
  if (proofFileInput) {
    proofFileInput.addEventListener('change', () => {
      const raw = proofFileInput.files && proofFileInput.files[0];
      proofPrecompressed = null;
      proofCompressPromise = null;
      if (!raw) return;
      proofCompressPromise = compressProofImage(raw).then(res => {
        proofPrecompressed = res;
        return res;
      });
    });
  }

  document.getElementById('attendanceForm').addEventListener('submit', async e => {
    e.preventDefault();
    hideFormAlert();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    btn.textContent = 'Đang gửi...';
    const email = emailInput.value.trim().toLowerCase();
    const name = document.getElementById('nameInput').value.trim();
    const mssv = mssvInput.value.trim();
    const rawFile = proofFileInput && proofFileInput.files && proofFileInput.files[0];

    if (rawFile && rawFile.size > 25 * 1024 * 1024) {
      showFormAlert('Ảnh minh chứng quá lớn (> 25MB).', 'error');
      btn.disabled = false;
      btn.textContent = 'Điểm danh';
      return;
    }

    const formData = new FormData();
    formData.append('token', qrToken);
    if (scanSessionToken) formData.append('scanToken', scanSessionToken);
    formData.append('email', email);
    formData.append('name', name);
    formData.append('mssv', mssv);
    const devId = getDeviceId();
    if (currentSecurityLevel >= 3 && !faceVerifyToken) {
      showFormAlert('Vui lòng xác thực khuôn mặt trước.', 'error');
      btn.disabled = false;
      btn.textContent = 'Quét mặt trước';
      return;
    }
    if (requiresGeo && (studentLat == null || studentLng == null)) {
      showFormAlert('Vui lòng bật GPS.', 'error');
      fetchStudentGeo();
      btn.disabled = false;
      btn.textContent = 'Điểm danh';
      return;
    }
    if (devId) formData.append('deviceId', devId);
    if (faceVerifyToken) formData.append('faceVerifyToken', faceVerifyToken);
    if (livenessEngineUsed) formData.append('livenessEngine', livenessEngineUsed);
    if (livenessLatencyMs != null) formData.append('livenessLatencyMs', String(livenessLatencyMs));
    if (studentLat != null && studentLng != null) {
      formData.append('studentLat', String(studentLat));
      formData.append('studentLng', String(studentLng));
    }
    if (window.screen) {
      formData.append('screenRes', `${window.screen.width}x${window.screen.height}`);
    }
    if (rawFile) {
      const readyFile = proofPrecompressed || (proofCompressPromise ? await proofCompressPromise : await compressProofImage(rawFile));
      formData.append('proofImage', readyFile);
    }

    try {
      const res = await fetch('/api/attendance/submit', {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      const data = await res.json();
      if (res.status === 409) { showFormAlert(data.message || 'Bạn đã điểm danh buổi học này rồi!', 'error'); return; }
      if (!res.ok) { showFormAlert(data.message || 'Điểm danh thất bại.', 'error'); return; }
      try {
        if (currentSessionId) localStorage.setItem(`tdmu_attended_${currentSessionId}`, '1');
      } catch {}
      document.getElementById('successName').textContent = data.name;
      document.getElementById('successMssv').textContent = data.mssv;
      document.getElementById('successClass').textContent = `${data.classCode} — ${data.className}`;
      document.getElementById('successTime').textContent = new Date(data.scannedAt).toLocaleString('vi-VN');
      const extraRow = document.getElementById('successExtraRow');
      const extraEl = document.getElementById('successExtra');
      if (extraRow && extraEl) {
        const notes = [data.punctuality === 'late' ? 'Đi trễ' : 'Đúng giờ'];
        if (data.distanceMeters != null) notes.push(`Cách lớp ${data.distanceMeters}m`);
        extraEl.textContent = notes.join(' • ');
        extraRow.classList.remove('hidden');
      }
      show(successView);
    } catch { showFormAlert('Không thể kết nối server.', 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Điểm danh'; }
  });

  checkToken();
})();
