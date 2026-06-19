const { app, BrowserWindow, ipcMain, session, nativeTheme, Menu, webContents } = require('electron');
const path = require('path');
const fs = require('fs');
const { setupPermissions, setupWebviewPermissions } = require('./permissions/handler');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let windows = new Set();

function createNewWindow() {
  var win = new BrowserWindow({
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

  win.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    if (params.src === 'about:blank') {
      webPreferences.preload = path.join(__dirname, 'spoof', 'inject.js');
    }
  });

  win.webContents.on('preload-error', (event, preloadPath, error) => {
    console.error('[main] preload error:', preloadPath, error);
  });

  const spoofPath = path.join(__dirname, 'spoof', 'inject.js');
  const spoofCode = fs.readFileSync(spoofPath, 'utf8');

  win.webContents.on('did-attach-webview', (event, webContents) => {
    setupWebviewPermissions(webContents, win);

    webContents.on('did-finish-load', () => {
      var url = webContents.getURL();
      if (url.includes('chat.openai.com') || url.includes('chat.com')) return;
      webContents.executeJavaScript(spoofCode).catch(function () {});
    });
    webContents.on('did-navigate-in-page', function () {
      var url = webContents.getURL();
      if (url.includes('chat.openai.com') || url.includes('chat.com')) return;
      webContents.executeJavaScript(spoofCode).catch(function () {});
    });
  });

  win.on('blur', () => {
    setTimeout(() => { if (!win.isDestroyed()) win.focus(); }, 50);
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  if (isDev) {
    win.webContents.openDevTools({ mode: 'detach' });
  }

  win.on('closed', () => {
    windows.delete(win);
  });

  windows.add(win);
  setupPermissions(win);
  return win;
}

function createMenu() {
  var template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Window',
          accelerator: 'CmdOrCtrl+N',
          click: function () { createNewWindow(); }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Alt+F4',
          click: function () { app.quit(); }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Toggle Developer Tools',
          accelerator: 'F12',
          click: function () {
            var win = BrowserWindow.getFocusedWindow();
            if (win) win.webContents.toggleDevTools();
          }
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
      ]
    }
  ];

  if (process.platform === 'darwin') {
    template.unshift({ label: app.name, submenu: [
      { role: 'about' },
      { type: 'separator' },
      { role: 'quit' }
    ]});
  }

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  createMenu();
  createNewWindow();
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'light';

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const headers = { ...details.responseHeaders };
    delete headers['content-security-policy'];
    delete headers['Content-Security-Policy'];
    delete headers['x-frame-options'];
    delete headers['X-Frame-Options'];
    callback({ responseHeaders: headers });
  });

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (windows.size === 0) {
    createWindow();
  }
});

ipcMain.on('window:new', () => {
  createNewWindow();
});

ipcMain.on('nav:go-back', (event) => {
  var win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.webContents.send('webview:go-back');
});

ipcMain.on('nav:go-forward', (event) => {
  var win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.webContents.send('webview:go-forward');
});

ipcMain.on('nav:reload', (event) => {
  var win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.webContents.send('webview:reload');
});

ipcMain.on('nav:navigate', (event, url) => {
  var win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.webContents.send('webview:navigate', url);
});

ipcMain.on('devtools:toggle', (event, webContentsId) => {
  var wc = webContents.fromId(webContentsId);
  if (!wc) return;
  if (wc.isDevToolsOpened()) {
    wc.closeDevTools();
  } else {
    wc.openDevTools({ mode: 'right' });
  }
});
