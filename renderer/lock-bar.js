const lockIcon = document.getElementById('lock-icon');
const lockPanel = document.getElementById('lock-panel');
const permList = document.getElementById('perm-list');
const resetBtn = document.getElementById('perm-reset');
const camSelect = document.getElementById('cam-select');
const micSelect = document.getElementById('mic-select');
const applyDevices = document.getElementById('apply-devices');
const deviceStatus = document.getElementById('device-status');

let currentOrigin = null;
let panelOpen = false;

const PERM_LABELS = {
  camera: '📷 Camera',
  microphone: '🎙️ Microphone',
  'display-capture': '🖥️ Screen Share',
  notifications: '🔔 Notifications',
  geolocation: '📍 Location',
  'clipboard-read': '📋 Clipboard Read',
  'clipboard-write': '📋 Clipboard Write',
};

function updateLockIcon(permissions) {
  const states = Object.values(permissions);
  if (states.length === 0) {
    lockIcon.textContent = '🔒';
    lockIcon.title = 'No permissions requested';
    return;
  }
  if (states.includes('undecided')) {
    lockIcon.textContent = '⚠️';
    lockIcon.title = 'Permission decision pending';
  } else if (states.includes('granted')) {
    lockIcon.textContent = '🔓';
    lockIcon.title = 'Some permissions granted';
  } else {
    lockIcon.textContent = '🔒';
    lockIcon.title = 'All permissions denied';
  }
}

function renderPermissions(permissions) {
  permList.innerHTML = '';
  var hasCam = false;
  var hasMic = false;

  if (Object.keys(permissions).length === 0) {
    permList.innerHTML = '<li class="perm-none">No permissions requested by this site.</li>';
    return;
  }

  Object.entries(permissions).forEach(function (_a) {
    var perm = _a[0], state = _a[1];
    var li = document.createElement('li');
    li.className = 'perm-item';
    var label = document.createElement('span');
    label.textContent = PERM_LABELS[perm] || perm;
    var toggle = document.createElement('button');
    toggle.className = 'perm-toggle perm-' + state;
    toggle.textContent = state === 'granted' ? 'Granted' : state === 'denied' ? 'Denied' : 'Undecided';
    toggle.addEventListener('click', function () {
      window.electronAPI.decidePermission(currentOrigin, perm, state !== 'granted');
    });
    li.append(label, toggle);
    permList.appendChild(li);
    if (perm === 'camera') hasCam = true;
    if (perm === 'microphone') hasMic = true;
  });

  var dp = document.getElementById('device-panel');
  if (dp) {
    dp.style.display = (hasCam || hasMic) ? 'block' : 'none';
  }
}

function populateDevices(select, kind) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  navigator.mediaDevices.enumerateDevices().then(function (devices) {
    select.innerHTML = '<option value="">Default</option>';
    devices.forEach(function (d) {
      if (d.kind !== kind) return;
      var opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || d.deviceId.slice(0, 8) + '...';
      select.appendChild(opt);
    });
  }).catch(function () {});
}

function requestDeviceAccess() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  navigator.mediaDevices.getUserMedia({ video: true, audio: true })
    .then(function (s) { s.getTracks().forEach(function (t) { t.stop(); }); populateDevices(camSelect, 'videoinput'); populateDevices(micSelect, 'audioinput'); })
    .catch(function () { populateDevices(camSelect, 'videoinput'); populateDevices(micSelect, 'audioinput'); });
}

lockIcon.addEventListener('click', async function () {
  panelOpen = !panelOpen;
  lockPanel.style.display = panelOpen ? 'block' : 'none';
  if (panelOpen) {
    requestDeviceAccess();
    if (currentOrigin) {
      var perms = await window.electronAPI.getAllPermissions(currentOrigin);
      renderPermissions(perms);
    }
  }
});

document.addEventListener('click', function (e) {
  if (!lockPanel.contains(e.target) && e.target !== lockIcon) {
    lockPanel.style.display = 'none';
    panelOpen = false;
  }
});

resetBtn.addEventListener('click', function () {
  if (!currentOrigin) return;
  window.electronAPI.resetPermissions(currentOrigin);
  lockPanel.style.display = 'none';
  panelOpen = false;
});

var promptEl = document.getElementById('perm-prompt');
var promptOrigin = document.getElementById('perm-prompt-origin');
var promptMessage = document.getElementById('perm-prompt-message');
var promptIcon = document.getElementById('perm-prompt-icon');
var promptAllow = document.getElementById('perm-prompt-allow');
var promptBlock = document.getElementById('perm-prompt-block');
var promptBackdrop = document.getElementById('perm-prompt-backdrop');
var pendingPrompt = null;

function showPermissionPrompt(origin, permission, details) {
  promptOrigin.textContent = origin;
  var icon = permission === 'camera' ? '📷' : permission === 'microphone' ? '🎙️' : '🔔';
  promptIcon.textContent = icon;
  promptMessage.textContent = permission === 'camera'
    ? 'This site wants to use your camera.'
    : permission === 'microphone'
    ? 'This site wants to use your microphone.'
    : 'This site wants permission: ' + permission;
  promptEl.classList.remove('perm-prompt-hidden');

  pendingPrompt = { origin: origin, permission: permission };
}

promptAllow.addEventListener('click', function () {
  if (!pendingPrompt) return;
  window.electronAPI.decidePermission(pendingPrompt.origin, pendingPrompt.permission, true);
  promptEl.classList.add('perm-prompt-hidden');
  pendingPrompt = null;
});

promptBlock.addEventListener('click', function () {
  if (!pendingPrompt) return;
  window.electronAPI.decidePermission(pendingPrompt.origin, pendingPrompt.permission, false);
  promptEl.classList.add('perm-prompt-hidden');
  pendingPrompt = null;
});

promptBackdrop.addEventListener('click', function () {
  if (!pendingPrompt) return;
  window.electronAPI.decidePermission(pendingPrompt.origin, pendingPrompt.permission, false);
  promptEl.classList.add('perm-prompt-hidden');
  pendingPrompt = null;
});

window.electronAPI.onPermissionRequest(function (_a) {
  var origin = _a.origin, permission = _a.permission;
  lockIcon.textContent = '⚠️';
  showPermissionPrompt(origin, permission, _a.details);
  if (panelOpen) {
    window.electronAPI.getAllPermissions(origin).then(renderPermissions);
  }
});

window.electronAPI.onPermissionStateChanged(function (_a) {
  var origin = _a.origin, permission = _a.permission, state = _a.state;
  if (pendingPrompt && pendingPrompt.origin === origin) {
    promptEl.classList.add('perm-prompt-hidden');
    pendingPrompt = null;
  }
  if (origin !== currentOrigin) return;
  window.electronAPI.getAllPermissions(origin).then(function (perms) {
    updateLockIcon(perms);
    if (panelOpen) renderPermissions(perms);
  });
});

if (applyDevices) {
  applyDevices.addEventListener('click', function () {
    deviceStatus.textContent = 'Sources applied ✓';
    setTimeout(function () { deviceStatus.textContent = ''; }, 2000);
  });
}

var panelOrigin = document.getElementById('panel-origin');

window.__lockBar = {
  onNavigate: async function (url) {
    if (pendingPrompt) {
      promptEl.classList.add('perm-prompt-hidden');
      pendingPrompt = null;
    }
    try {
      currentOrigin = new URL(url).origin;
      panelOrigin.textContent = currentOrigin;
      var perms = await window.electronAPI.getAllPermissions(currentOrigin);
      updateLockIcon(perms);
    } catch (e) {
      currentOrigin = null;
      lockIcon.textContent = '🔒';
      panelOrigin.textContent = 'unknown';
    }
  }
};
