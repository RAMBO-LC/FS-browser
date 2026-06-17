const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');

const ALLOWED = ['media', 'geolocation', 'notifications', 'midi', 'midiSysex', 'pointerLock', 'fullscreen', 'openExternal', 'clipboard-read', 'clipboard-write', 'display-capture', 'screen-capture'];
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 600,
    minHeight: 400,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webviewTag: true,
    },
    icon: undefined,
    title: 'FS Browser',
  });

  mainWindow.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    webPreferences.preload = path.join(__dirname, 'spoof', 'inject.js');
  });

  mainWindow.webContents.on('preload-error', (event, preloadPath, error) => {
    console.error('[main] preload error:', preloadPath, error);
  });

  const spoofPath = path.join(__dirname, 'spoof', 'inject.js');
  const spoofCode = fs.readFileSync(spoofPath, 'utf8');

  mainWindow.webContents.on('did-attach-webview', (event, webContents) => {
    webContents.on('did-finish-load', () => {
      webContents.executeJavaScript(spoofCode).catch(() => {});
    });
    webContents.on('did-navigate-in-page', () => {
      webContents.executeJavaScript(spoofCode).catch(() => {});
    });
  });

  mainWindow.on('blur', () => {
    setTimeout(() => { if (!mainWindow.isDestroyed()) mainWindow.focus(); }, 50);
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const headers = { ...details.responseHeaders };
    delete headers['content-security-policy'];
    delete headers['Content-Security-Policy'];
    delete headers['x-frame-options'];
    delete headers['X-Frame-Options'];
    callback({ responseHeaders: headers });
  });

  function grantAll(webContents, permission, callback) {
    callback(ALLOWED.includes(permission));
  }

  function checkAll(webContents, permission) {
    return ALLOWED.includes(permission);
  }

  session.defaultSession.setPermissionRequestHandler(grantAll);
  session.defaultSession.setPermissionCheckHandler(checkAll);

  app.on('web-contents-created', (_, wc) => {
    if (wc.getType() === 'webview') {
      wc.session.setPermissionRequestHandler(grantAll);
      wc.session.setPermissionCheckHandler(checkAll);
    }
  });

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

ipcMain.on('nav:go-back', () => {
  if (mainWindow) {
    mainWindow.webContents.send('webview:go-back');
  }
});

ipcMain.on('nav:go-forward', () => {
  if (mainWindow) {
    mainWindow.webContents.send('webview:go-forward');
  }
});

ipcMain.on('nav:reload', () => {
  if (mainWindow) {
    mainWindow.webContents.send('webview:reload');
  }
});

ipcMain.on('nav:navigate', (event, url) => {
  if (mainWindow) {
    mainWindow.webContents.send('webview:navigate', url);
  }
});
