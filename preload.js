const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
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
});

window.addEventListener('blur', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });

document.addEventListener('visibilitychange', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });
