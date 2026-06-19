const urlBar = document.getElementById('url-bar');
const urlScheme = document.getElementById('url-scheme');
const btnBack = document.getElementById('btn-back');
const btnForward = document.getElementById('btn-forward');
const btnReload = document.getElementById('btn-reload');
const btnNewWindow = document.getElementById('btn-new-window');
const btnNewTab = document.getElementById('btn-new-tab');
const tabList = document.getElementById('tab-list');
const panelMain = document.getElementById('panel-main');
const sidebar = document.getElementById('sidebar');
const sidebarCollapse = document.getElementById('sidebar-collapse');
const btnChat = document.getElementById('btn-chat');
const panelChat = document.getElementById('panel-chat');
const chatView = document.getElementById('chat');
const divider = document.getElementById('divider');
const btnCloseChat = document.getElementById('btn-close-chat');

var sidebarCollapsed = false;

var tabs = [];
var activeTabId = null;
var nextTabId = 1;
var chatOpen = false;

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

function getActiveWebview() {
  var tab = tabs.find(function (t) { return t.id === activeTabId; });
  return tab ? tab.webview : null;
}

function getActiveTab() {
  return tabs.find(function (t) { return t.id === activeTabId; });
}

function setupWebviewEvents(webview, tabId) {
  webview._ready = false;

  webview.addEventListener('dom-ready', function () {
    webview._ready = true;
  });

  webview.addEventListener('did-navigate', function (e) {
    var tab = tabs.find(function (t) { return t.id === tabId; });
    if (!tab) return;
    tab.url = e.url;
    if (tab.title === 'New Tab' || !tab.title) tab.title = e.url;
    if (tabId === activeTabId) {
      urlBar.value = e.url;
      updateUrlScheme(e.url);
      if (window.__lockBar) window.__lockBar.onNavigate(e.url);
    }
  });

  webview.addEventListener('did-navigate-in-page', function (e) {
    var tab = tabs.find(function (t) { return t.id === tabId; });
    if (!tab) return;
    tab.url = e.url;
    if (tabId === activeTabId) {
      urlBar.value = e.url;
      updateUrlScheme(e.url);
      if (window.__lockBar) window.__lockBar.onNavigate(e.url);
    }
  });

  webview.addEventListener('page-title-updated', function (e) {
    var tab = tabs.find(function (t) { return t.id === tabId; });
    if (!tab) return;
    tab.title = e.title;
    updateTabLabel(tabId);
    if (tabId === activeTabId) {
      document.title = e.title + ' \u2014 FS Browser';
    }
  });

  webview.addEventListener('did-start-loading', function () {
    if (tabId === activeTabId) {
      btnReload.textContent = '\u2715';
    }
  });

  webview.addEventListener('did-stop-loading', function () {
    if (tabId === activeTabId) {
      btnReload.textContent = '\u27F3';
    }
  });

  webview.addEventListener('did-fail-load', function (e) {
    console.error('Webview failed to load:', e.errorCode, e.errorDescription, e.validatedURL);
  });

  webview.addEventListener('console-message', function (e) {
    console.log('[page]', e.message);
  });

  webview.addEventListener('new-window', function (e) {
    e.preventDefault();
    createTab(e.url);
  });
}

function createTabElement(id, title) {
  var div = document.createElement('div');
  div.className = 'tab-item';
  div.dataset.tabId = id;

  var span = document.createElement('span');
  span.className = 'tab-title';
  span.textContent = title || 'New Tab';

  var closeBtn = document.createElement('button');
  closeBtn.className = 'tab-close';
  closeBtn.textContent = '\u00D7';
  closeBtn.title = 'Close tab';
  closeBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    closeTab(id);
  });

  div.appendChild(span);
  div.appendChild(closeBtn);

  div.addEventListener('click', function () {
    switchTab(id);
  });

  tabList.appendChild(div);
  return div;
}

function createTab(url) {
  var id = nextTabId++;

  var webview = document.createElement('webview');
  webview.setAttribute('nodeintegration', 'false');
  webview.setAttribute('webpreferences', 'contextIsolation=no, javascript=yes, enableMediaStream=yes');
  webview.setAttribute('allowpopups', '');
  webview.setAttribute('enablemediastream', '');
  webview.style.display = 'none';

  panelMain.appendChild(webview);

  setupWebviewEvents(webview, id);

  var tabEl = createTabElement(id, 'New Tab');

  var tab = { id: id, webview: webview, tabEl: tabEl, title: 'New Tab', url: 'about:blank' };
  tabs.push(tab);

  switchTab(id);

  if (url && url !== 'about:blank') {
    var normalized = normalizeURL(url);
    webview.setAttribute('src', normalized || url);
  } else {
    webview.setAttribute('src', 'https://www.google.com');
  }

  return tab;
}

function switchTab(id) {
  if (id === activeTabId) return;

  var oldTab = getActiveTab();
  if (oldTab) {
    oldTab.webview.style.display = 'none';
    oldTab.tabEl.classList.remove('active');
  }

  var newTab = tabs.find(function (t) { return t.id === id; });
  if (!newTab) return;

  activeTabId = id;
  newTab.webview.style.display = 'flex';
  newTab.tabEl.classList.add('active');

  urlBar.value = newTab.url;
  updateUrlScheme(newTab.url);
  document.title = (newTab.title && newTab.title !== 'New Tab' ? newTab.title + ' \u2014 ' : '') + 'FS Browser';

  if (window.__lockBar) window.__lockBar.onNavigate(newTab.url);

  btnReload.textContent = '\u27F3';

  newTab.tabEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
}

function closeTab(id) {
  var index = -1;
  for (var i = 0; i < tabs.length; i++) {
    if (tabs[i].id === id) { index = i; break; }
  }
  if (index === -1) return;

  if (tabs.length <= 1) {
    createTab('about:blank');
  }

  var tab = tabs[index];
  var wasActive = tab.id === activeTabId;

  tab.webview.remove();
  tab.tabEl.remove();
  tabs.splice(index, 1);

  if (wasActive) {
    var switchIndex = Math.min(index, tabs.length - 1);
    switchTab(tabs[switchIndex].id);
  }
}

function updateTabLabel(id) {
  var tab = tabs.find(function (t) { return t.id === id; });
  if (!tab) return;
  var span = tab.tabEl.querySelector('.tab-title');
  if (span) span.textContent = tab.title;
}

function navigate(url) {
  var normalized = normalizeURL(url);
  if (!normalized) return;
  var wv = getActiveWebview();
  if (!wv) return;
  if (wv._ready) {
    wv.loadURL(normalized).catch(function () {});
  } else {
    wv.setAttribute('src', normalized);
  }
}

// --- URL bar ---
urlBar.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    navigate(urlBar.value);
    urlBar.blur();
  }
});

// --- Navigation buttons ---
btnBack.addEventListener('click', function () {
  var wv = getActiveWebview();
  if (wv && wv._ready && wv.canGoBack()) wv.goBack();
});

btnForward.addEventListener('click', function () {
  var wv = getActiveWebview();
  if (wv && wv._ready && wv.canGoForward()) wv.goForward();
});

btnReload.addEventListener('click', function () {
  var wv = getActiveWebview();
  if (!wv || !wv._ready) return;
  if (wv.isLoading()) { wv.stop(); btnReload.textContent = '\u27F3'; }
  else wv.reload();
});

// --- New window (OS window) ---
btnNewWindow.addEventListener('click', function () {
  window.electronAPI.newWindow();
});

// --- New tab ---
btnNewTab.addEventListener('click', function () {
  createTab('about:blank');
});

// --- Sidebar collapse ---
sidebarCollapse.addEventListener('click', function () {
  sidebarCollapsed = !sidebarCollapsed;
  sidebar.classList.toggle('collapsed', sidebarCollapsed);
  sidebarCollapse.title = sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
});

// --- Space switcher ---
var spaceDots = document.querySelectorAll('.space-dot');
spaceDots.forEach(function (dot) {
  dot.addEventListener('click', function () {
    spaceDots.forEach(function (d) { d.classList.remove('active'); });
    dot.classList.add('active');
  });
});

function updateUrlScheme(url) {
  if (!urlScheme) return;
  try {
    var u = new URL(url);
    urlScheme.textContent = u.protocol + '//';
  } catch (e) {
    urlScheme.textContent = '';
  }
}

// --- Chat panel ---
function toggleChat() {
  chatOpen = !chatOpen;
  panelChat.classList.toggle('hidden', !chatOpen);
  divider.classList.toggle('hidden', !chatOpen);
  btnChat.classList.toggle('active', chatOpen);
  if (chatOpen && (!chatView.src || chatView.src === 'about:blank')) {
    chatView.src = 'https://chat.openai.com';
  }
}

btnChat.addEventListener('click', toggleChat);
btnCloseChat.addEventListener('click', toggleChat);

// --- Divider drag ---
var dragging = false;
divider.addEventListener('mousedown', function (e) {
  dragging = true;
  e.preventDefault();
});

document.addEventListener('mousemove', function (e) {
  if (!dragging) return;
  var rect = document.getElementById('container').getBoundingClientRect();
  var chatW = rect.right - e.clientX;
  chatW = Math.max(250, Math.min(800, chatW));
  panelChat.style.width = chatW + 'px';
});

document.addEventListener('mouseup', function () {
  dragging = false;
});

// --- IPC from main process ---
window.electronAPI.onWebviewGoBack(function () {
  var wv = getActiveWebview();
  if (wv && wv._ready && wv.canGoBack()) wv.goBack();
});

window.electronAPI.onWebviewGoForward(function () {
  var wv = getActiveWebview();
  if (wv && wv._ready && wv.canGoForward()) wv.goForward();
});

window.electronAPI.onWebviewReload(function () {
  var wv = getActiveWebview();
  if (wv && wv._ready) wv.reload();
});

window.electronAPI.onWebviewNavigate(function (url) {
  navigate(url);
});

// --- Keyboard shortcuts ---
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 't') {
    e.preventDefault();
    createTab('about:blank');
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'w') {
    e.preventDefault();
    if (tabs.length > 0) closeTab(activeTabId);
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Tab') {
    e.preventDefault();
    if (tabs.length < 2) return;
    var idx = -1;
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].id === activeTabId) { idx = i; break; }
    }
    var next = (idx + 1) % tabs.length;
    switchTab(tabs[next].id);
  }
  if (e.key === 'F11') {
    e.preventDefault();
    var wv = getActiveWebview();
    if (!wv || typeof wv.getWebContentsId !== 'function') return;
    window.electronAPI.openDevtools(wv.getWebContentsId());
  }
});

// --- Initialize with one tab ---
createTab('https://www.google.com');
