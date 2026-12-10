(function () {
  const CONFIG = window.ETMS_CONFIG || {};
  const API_URL = (CONFIG.APPS_SCRIPT_EXEC_URL || '').trim();
  const SESSION_KEY = 'ETMS_VERCEL_SESSION_TOKEN';

  let sessionToken = sessionStorage.getItem(SESSION_KEY) || '';

  function ensureApiUrl() {
    if (!API_URL || API_URL === 'INSERT_APPS_SCRIPT_EXEC_URL_HERE') {
      throw new Error('Configure APPS_SCRIPT_EXEC_URL in config.js or Vercel Environment Variables.');
    }
    return API_URL;
  }

  async function apiGet(action, params) {
    const base = ensureApiUrl();
    const qs = new URLSearchParams(Object.assign({ action: action }, params || {}));
    const res = await fetch(base + '?' + qs.toString(), { method: 'GET', redirect: 'follow' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Request failed');
    return json.data;
  }

  async function apiPost(action, body) {
    const base = ensureApiUrl();
    // Use text/plain to avoid CORS preflight OPTIONS requests on Google Apps Script Web Apps
    const res = await fetch(base, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action, sessionToken: sessionToken }, body || {}))
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Request failed');
    return json.data;
  }

  function setStatus(id, msg, isOk) {
    const el = document.getElementById(id);
    el.textContent = msg;
    el.className = 'status ' + (isOk ? 'ok' : 'err');
  }

  function showApp(user) {
    document.getElementById('loginCard').classList.add('hidden');
    document.getElementById('appArea').classList.remove('hidden');
    document.getElementById('userBadge').textContent = user.username + ' (' + user.role + ')';
    document.getElementById('attDate').valueAsDate = new Date();
    loadDirectory();
  }

  function showLogin() {
    document.getElementById('appArea').classList.add('hidden');
    document.getElementById('loginCard').classList.remove('hidden');
  }

  async function checkHealth() {
    try {
      const data = await apiGet('health');
      setStatus('apiStatus', 'Connected: ' + data.service + ' (' + data.status + ')', true);
      if (sessionToken) {
        const sess = await apiPost('validateSession', {});
        if (sess.valid) showApp(sess.user);
        else {
          sessionStorage.removeItem(SESSION_KEY);
          sessionToken = '';
        }
      }
    } catch (err) {
      setStatus('apiStatus', err.message, false);
    }
  }

  async function loadDirectory() {
    const q = document.getElementById('searchInput').value.trim();
    const tbody = document.getElementById('dirBody');
    tbody.innerHTML = '<tr><td colspan="6">Loading...</td></tr>';
    try {
      const data = await apiPost('getEmployeeDirectoryPage', { params: { page: 1, pageSize: 25, search: q } });
      if (!data.rows.length) {
        tbody.innerHTML = '<tr><td colspan="6">No matching employees found.</td></tr>';
        return;
      }
      tbody.innerHTML = data.rows.map(r =>
        '<tr><td>' + esc(r.employeeId) + '</td><td>' + esc(r.fullName) + '</td><td>' + esc(r.position) +
        '</td><td>' + esc(r.department) + '</td><td>' + esc(r.officeLocation) + '</td><td>' + esc(r.status || r.active) + '</td></tr>'
      ).join('');
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6">' + esc(err.message) + '</td></tr>';
    }
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    try {
      const res = await apiPost('loginUser', {
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value,
        rememberMe: false,
        deviceInfo: navigator.userAgent
      });
      if (!res.success) {
        setStatus('loginMsg', res.message || 'Login failed.', false);
      } else {
        sessionToken = res.sessionToken;
        sessionStorage.setItem(SESSION_KEY, sessionToken);
        setStatus('loginMsg', '', true);
        showApp(res.user);
      }
    } catch (err) {
      setStatus('loginMsg', err.message, false);
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
      await apiPost('logoutUser', { deviceInfo: navigator.userAgent, reason: 'User Logout' });
    } catch (e) { /* ignore */ }
    sessionToken = '';
    sessionStorage.removeItem(SESSION_KEY);
    showLogin();
  });

  document.getElementById('searchBtn').addEventListener('click', loadDirectory);

  document.getElementById('attForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('attSubmitBtn');
    btn.disabled = true;
    try {
      const res = await apiPost('submitAttendanceBatch', {
        records: [{
          employeeId: document.getElementById('attEmpId').value.trim(),
          trainingTopic: document.getElementById('attTopic').value.trim(),
          trainingDate: document.getElementById('attDate').value,
          batch: document.getElementById('attBatch').value.trim(),
          trainingBy: document.getElementById('attTrainer').value.trim(),
          fromTime: document.getElementById('attFrom').value,
          toTime: document.getElementById('attTo').value,
          status: document.getElementById('attStatus').value
        }]
      });
      setStatus('attMsg', 'Saved ' + res.count + ' record(s).', true);
      e.target.reset();
      document.getElementById('attDate').valueAsDate = new Date();
    } catch (err) {
      setStatus('attMsg', err.message, false);
    } finally {
      btn.disabled = false;
    }
  });

  checkHealth();
})();
