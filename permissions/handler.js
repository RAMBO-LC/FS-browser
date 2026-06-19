const store = require('./store');
const defaults = require('./defaults');
const { ipcMain } = require('electron');

var pendingRequests = new Map();

function mapPerm(permission, details) {
  if (permission === 'media') {
    return details && details.mediaType === 'audio' ? 'microphone' : 'camera';
  }
  return permission;
}

function makeRequestHandler(win) {
  return function (webContents, permission, callback, details) {
    var url = webContents.getURL();
    var origin;
    try {
      origin = new URL(url).origin;
    } catch (e) {
      origin = url;
    }
    var mapped = mapPerm(permission, details);
    var state = store.get(origin, mapped);

    if (state === 'granted') { callback(true); return; }
    if (state === 'denied') { callback(false); return; }

    if (origin === 'null' || origin.startsWith('file://')) {
      callback(true);
      return;
    }

    var defaultAction = defaults[mapped] || 'deny';

    if (defaultAction === 'grant') {
      store.set(origin, mapped, 'granted');
      callback(true);
      return;
    }

    if (defaultAction === 'deny') {
      callback(false);
      return;
    }

    if (win && !win.isDestroyed()) {
      win.webContents.send('permission:request', { origin: origin, permission: mapped, details: details });
    }
    pendingRequests.set(origin + ':' + mapped, callback);
  };
}

function makeCheckHandler(win) {
  return function (webContents, permission, requestingOrigin) {
    if (requestingOrigin === 'null' || requestingOrigin.startsWith('file://')) {
      return true;
    }
    if (permission === 'media') {
      var cam = store.get(requestingOrigin, 'camera');
      var mic = store.get(requestingOrigin, 'microphone');
      if (cam === 'granted' || mic === 'granted') return true;
      if (cam === 'denied' && mic === 'denied') return false;
      return undefined;
    }
    var state = store.get(requestingOrigin, permission);
    if (state === 'granted') return true;
    if (state === 'denied') return false;
    return undefined;
  };
}

function setupPermissions(win) {
  win.webContents.session.setPermissionRequestHandler(makeRequestHandler(win));
  win.webContents.session.setPermissionCheckHandler(makeCheckHandler(win));
}

function setupWebviewPermissions(webContents, win) {
  if (webContents.session) {
    webContents.session.setPermissionRequestHandler(makeRequestHandler(win));
    webContents.session.setPermissionCheckHandler(makeCheckHandler(win));
  }
}

ipcMain.on('permission:decide', function (event, _a) {
  var origin = _a.origin, permission = _a.permission, granted = _a.granted;
  store.set(origin, permission, granted ? 'granted' : 'denied');

  var key = origin + ':' + permission;
  var callback = pendingRequests.get(key);
  if (callback) {
    callback(granted);
    pendingRequests.delete(key);
  }

  var win = require('electron').BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) {
    win.webContents.send('permission:state-changed', {
      origin: origin, permission: permission, state: granted ? 'granted' : 'denied',
    });
  }
});

ipcMain.handle('permission:get-all', function (event, origin) {
  return store.getAll(origin);
});

ipcMain.on('permission:reset', function (event, origin) {
  store.reset(origin);
  var win = require('electron').BrowserWindow.fromWebContents(event.sender);
  if (win && !win.isDestroyed()) {
    win.webContents.send('permission:state-changed', {
      origin: origin, permission: null, state: 'undecided',
    });
  }
});

module.exports = { setupPermissions, setupWebviewPermissions };
