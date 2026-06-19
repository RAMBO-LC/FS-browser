const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  newWindow: () => ipcRenderer.send('window:new'),
  goBack: () => ipcRenderer.send('nav:go-back'),
  goForward: () => ipcRenderer.send('nav:go-forward'),
  reload: () => ipcRenderer.send('nav:reload'),
  navigate: (url) => {
    if (typeof url !== 'string') return;
    ipcRenderer.send('nav:navigate', url);
  },
  onWebviewGoBack: (callback) => {
    ipcRenderer.on('webview:go-back', () => callback());
  },
  onWebviewGoForward: (callback) => {
    ipcRenderer.on('webview:go-forward', () => callback());
  },
  onWebviewReload: (callback) => {
    ipcRenderer.on('webview:reload', () => callback());
  },
  onWebviewNavigate: (callback) => {
    ipcRenderer.on('webview:navigate', (event, url) => callback(url));
  },

  getAllPermissions: (origin) => ipcRenderer.invoke('permission:get-all', origin),
  decidePermission: (origin, permission, grant) => ipcRenderer.send('permission:decide', { origin, permission, granted: grant }),
  resetPermissions: (origin) => ipcRenderer.send('permission:reset', origin),
  onPermissionRequest: (cb) => ipcRenderer.on('permission:request', (_, data) => cb(data)),
  onPermissionStateChanged: (cb) => ipcRenderer.on('permission:state-changed', (_, data) => cb(data)),
  openDevtools: (webContentsId) => ipcRenderer.send('devtools:toggle', webContentsId),
});

window.addEventListener('blur', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });

document.addEventListener('visibilitychange', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });
