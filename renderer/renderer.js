const webview = document.getElementById('browser');
const urlBar = document.getElementById('url-bar');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const btnReload = document.getElementById('btn-reload');

function normalizeURL(input) {
  input = input.trim();
  if (!input) return null;

  try {
    new URL(input);
    return input;
  } catch {}

  if (input.includes('.') && !input.includes(' ')) {
    return 'https://' + input;
  }

  return 'https://www.google.com/search?q=' + encodeURIComponent(input);
}

function navigate(url) {
  const normalized = normalizeURL(url);
  if (normalized) {
    try {
      webview.loadURL(normalized);
    } catch {
      webview.src = normalized;
    }
  }
}

urlBar.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    navigate(urlBar.value);
    urlBar.blur();
  }
});

btnBack.addEventListener('click', () => {
  if (webview.canGoBack()) webview.goBack();
});

btnForward.addEventListener('click', () => {
  if (webview.canGoForward()) webview.goForward();
});

btnReload.addEventListener('click', () => {
  webview.reload();
});

webview.addEventListener('did-navigate', (e) => {
  urlBar.value = e.url;
});

webview.addEventListener('did-navigate-in-page', (e) => {
  urlBar.value = e.url;
});

webview.addEventListener('page-title-updated', (e) => {
  document.title = e.title + ' — FS Browser';
});

webview.addEventListener('did-start-loading', () => {
  btnReload.textContent = '✕';
});

webview.addEventListener('did-stop-loading', () => {
  btnReload.textContent = '⟳';
});

webview.addEventListener('did-fail-load', (e) => {
  console.error('Webview failed to load:', e.errorCode, e.errorDescription, e.validatedURL);
});

webview.addEventListener('console-message', (e) => {
  console.log('[page]', e.message);
});

webview.addEventListener('new-window', (e) => {
  navigate(e.url);
});

window.electronAPI.onWebviewGoBack(() => {
  if (webview.canGoBack()) webview.goBack();
});

window.electronAPI.onWebviewGoForward(() => {
  if (webview.canGoForward()) webview.goForward();
});

window.electronAPI.onWebviewReload(() => {
  webview.reload();
});

window.electronAPI.onWebviewNavigate((url) => {
  navigate(url);
});

webview.addEventListener('permission-request', (e) => {
  var allowed = ['media', 'geolocation', 'notifications', 'pointerLock', 'fullscreen'];
  if (allowed.includes(e.permission)) {
    e.request.allow();
  } else {
    e.request.deny();
  }
});

webview.addEventListener('dom-ready', () => {
  if (!webview.src || webview.src === 'about:blank') {
    webview.src = 'https://www.google.com';
  }
});
