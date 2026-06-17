# GUIDELINES.md — Electron Spoof Browser
# Senior Developer Architecture Reference

---

## 1. Philosophy

This project has ONE job done perfectly:
> Make any website believe it is running fullscreen, regardless of actual window size.

Every decision flows from that. Do not add complexity that doesn't serve it.
When in doubt, do less. Ship a smaller thing that works over a larger thing that doesn't.

---

## 2. Technology Decisions (Final — Not Up For Discussion)

| Concern | Decision | Reason |
|---------|----------|--------|
| Runtime | Electron v28+ | Full Chromium control, custom preloads |
| UI Shell | Vanilla HTML/CSS/JS | No build step, no framework overhead |
| Website container | `<webview>` tag | Isolated renderer process, supports own preload |
| IPC pattern | `contextBridge` + `ipcRenderer` | Modern secure Electron pattern |
| Bundler | None | Overkill for this project size |
| Packaging | `electron-builder` (optional) | Only add when distributing |
| Node version | 18+ LTS | Electron 28 requirement |
| External deps | `electron` only | Zero runtime dependencies |

---

## 3. Process Architecture

```
OS Process Tree:

electron (main process)          ← main.js runs here
│                                   Node.js APIs available
│                                   Creates windows, handles IPC
│                                   NEVER touches DOM
│
├── BrowserWindow renderer       ← renderer/index.html runs here
│   │                               Chrome renderer process
│   │                               No Node.js (nodeIntegration: false)
│   │                               Talks to main via contextBridge IPC
│   │
│   └── preload.js               ← Runs before renderer/index.html
│                                   Has access to BOTH Node and DOM
│                                   Only job: expose safe IPC bridge
│
└── <webview> renderer           ← External website runs here
    │                               Fully isolated Chrome renderer
    │                               Sandboxed from app shell
    │
    └── spoof/inject.js          ← Runs before website JS
                                    Has contextual DOM access
                                    Only job: override detection APIs
```

### Why `<webview>` and not `BrowserView` or `<iframe>`?

- `<iframe>` shares the renderer process — spoof injection is harder, site can detect parent
- `BrowserView` is deprecated in Electron 28+ (replaced by WebContentsView)
- `<webview>` has native `preload` attribute support — our spoof injection point
- `<webview>` runs in its own process — true isolation

---

## 4. Security Model

### What We Enable
```js
// main.js BrowserWindow config
new BrowserWindow({
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    nodeIntegration: false,       // NEVER true
    contextIsolation: true,       // ALWAYS true
    sandbox: false,               // Must be false for preload to work
  }
})
```

### What We Block
- `nodeIntegration: false` — websites cannot access Node APIs
- `contextIsolation: true` — renderer JS cannot access preload scope
- `webSecurity: true` (default) — keep CORS protections
- No `remote` module — deprecated, attack surface

### Webview Security
```html
<!-- renderer/index.html -->
<webview
  id="browser"
  preload="./spoof/inject.js"
  nodeintegration="false"
  webpreferences="contextIsolation=yes"
></webview>
```

**Never set `nodeintegration="true"` on the webview. Ever.**

---

## 5. The Spoof Injection Contract

`spoof/inject.js` is the most critical file. Rules:

### Rule 1: Define Before Site JS
Preload scripts in Electron run synchronously before the page's JS.
This is guaranteed. Do not add async wrappers around the core overrides.

### Rule 2: Use `configurable: false`
Sites that actively try to detect spoofing will call:
```js
Object.getOwnPropertyDescriptor(window, 'innerWidth')
// → { configurable: true } means it was tampered with
// → { configurable: false } means it looks native
```
Always define with `configurable: false, enumerable: true`.

### Rule 3: Override on the Instance, Not the Prototype
```js
// WRONG — won't work, Screen.prototype is read-only
Screen.prototype.width = 1920;

// WRONG — assignment ignores the getter
window.screen.width = 1920;

// CORRECT — override the getter on the instance
Object.defineProperty(window.screen, 'width', {
  get: () => screen.width,  // screen.width here is the REAL value
  configurable: false,
  enumerable: true
});
```

Wait — that's circular. Here's the real pattern:
```js
// Capture real values FIRST before any override
const realScreenWidth = window.screen.width;
const realScreenHeight = window.screen.height;

// Then override window.innerWidth to report screen dimensions
Object.defineProperty(window, 'innerWidth', {
  get: () => realScreenWidth,
  configurable: false,
  enumerable: true
});
```

### Rule 4: Suppress Events, Don't Just Ignore
```js
// Block fullscreenchange from ever reaching site handlers
window.addEventListener('fullscreenchange', e => e.stopImmediatePropagation(), true);
window.addEventListener('fullscreenerror', e => e.stopImmediatePropagation(), true);
document.addEventListener('fullscreenchange', e => e.stopImmediatePropagation(), true);
```
`stopImmediatePropagation` with `capture: true` (the third arg) means
our handler runs first and kills the event before site handlers see it.

### Rule 5: Override `requestFullscreen` to Silently Succeed
```js
document.documentElement.requestFullscreen = () => Promise.resolve();
Element.prototype.requestFullscreen = () => Promise.resolve();
```
Sites that call `requestFullscreen()` get a resolved promise — no error, no popup.

---

## 6. IPC Design Rules

See `docs/IPC_CONTRACT.md` for the channel list.

General rules:
- Every channel is documented in `IPC_CONTRACT.md` before implementation
- Channel names follow the pattern: `namespace:action` (e.g. `nav:go-back`)
- Main process NEVER sends unsolicited messages to renderer (pull model)
- Validate all data received via IPC — treat it as untrusted input
- Never expose raw `ipcRenderer` via contextBridge — only expose named functions

```js
// preload.js — CORRECT pattern
contextBridge.exposeInMainWorld('electronAPI', {
  goBack: () => ipcRenderer.send('nav:go-back'),
  goForward: () => ipcRenderer.send('nav:go-forward'),
  navigate: (url) => {
    if (typeof url !== 'string') return;  // validate
    ipcRenderer.send('nav:navigate', url);
  }
});

// preload.js — WRONG pattern (never do this)
contextBridge.exposeInMainWorld('ipc', ipcRenderer);  // exposes everything
```

---

## 7. URL Handling

Always sanitize and normalize URLs before navigating:

```js
function normalizeURL(input) {
  input = input.trim();
  if (!input) return null;

  // Already a valid URL
  try {
    new URL(input);
    return input;
  } catch {}

  // Has a dot but no protocol — assume https
  if (input.includes('.') && !input.includes(' ')) {
    return 'https://' + input;
  }

  // Treat as a search query
  return 'https://www.google.com/search?q=' + encodeURIComponent(input);
}
```

---

## 8. Error Handling Philosophy

- Webview navigation errors → show a custom error page inside the webview
- IPC errors → log to main process console, show nothing to user (silent fail)
- Preload (spoof) errors → catch all, log only in dev mode, never break page load

```js
// spoof/inject.js — wrap all overrides
try {
  Object.defineProperty(window, 'innerWidth', { ... });
} catch(e) {
  // Some sites freeze Object.defineProperty — fail silently
  // The site won't be spoofed but it also won't break
}
```

---

## 9. Dev vs Production Behavior

```js
// main.js
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

if (isDev) {
  win.webContents.openDevTools();          // Open app shell devtools
  // To open webview devtools:
  // Right-click inside webview → Inspect Element
}
```

Never ship with devtools open by default.

---

## 10. What NOT To Build (Scope Control)

These are explicitly out of scope for v1. Do not add them without a separate design discussion:

| Feature | Why Excluded |
|---------|-------------|
| Tabs | Adds 40%+ complexity, requires tab state management |
| Bookmarks | Needs persistent storage layer |
| History | Needs persistent storage layer |
| Download manager | Separate Electron API surface |
| Extensions | Incompatible with our webview model |
| Incognito mode | Session isolation complexity |
| Auto-updater | Separate electron-updater dependency |
| Multiple windows | State sync complexity |

---

## 11. Performance Rules

- The webview gets the OS's full hardware acceleration — don't disable it
- Do not add CSS transitions/animations to the app shell — unnecessary overhead
- URL bar updates should debounce on `did-navigate` — not on every keypress
- Never load heavy frameworks (React, Vue) in the app shell — it's 3 HTML elements

---

## 12. File Ownership Map

| File | Owned By | Purpose |
|------|----------|---------|
| `main.js` | Main process | Window creation, IPC hub, app lifecycle |
| `preload.js` | Main process | Safe IPC bridge to renderer |
| `renderer/index.html` | Renderer | UI shell markup |
| `renderer/renderer.js` | Renderer | UI logic, webview control |
| `renderer/style.css` | Renderer | App shell visual design |
| `spoof/inject.js` | Webview | All spoofing logic, nothing else |

**One job per file. No exceptions.**

---

## 13. Packaging (When Ready)

```bash
npm install --save-dev electron-builder
```

```json
// package.json additions
"build": {
  "appId": "com.spoofbrowser.app",
  "mac": { "target": "dmg" },
  "win": { "target": "nsis" },
  "linux": { "target": "AppImage" },
  "files": [
    "main.js",
    "preload.js",
    "renderer/**",
    "spoof/**"
  ]
}
```

```bash
npm run dist
```

---

## 14. Versioning

- `v1.x` — core spoof browser, single window, no tabs
- `v2.x` — tabs, if ever needed
- `v3.x` — persistent settings, per-site spoof config

Do not version-bump for bug fixes. Only for feature additions.