# EXAM_PORTAL_SPOOF.md — Deep Fullscreen Spoof Instructions
# For Exam Portals & Aggressive Fullscreen-Lock Sites
# Version 2.0 — Replaces basic SPOOF_LAYER.md for hard targets

---

## Why Basic Spoofing Fails on Exam Portals

Basic property spoofing (`Object.defineProperty` on `window.innerWidth` etc.)
works on casual sites. Exam portals are different. They use:

```
DETECTION LAYER          WHAT TRIGGERS IT                    STATUS WITH BASIC SPOOF
─────────────────────────────────────────────────────────────────────────────────────
L1. JS property poll     setInterval → check innerWidth       ✅ Handled by basic spoof
L2. fullscreenchange     document.addEventListener            ⚠️  Partially handled
L3. Prototype chain      Document.prototype getter            ❌ NOT handled
L4. Iframe re-check      Child frames re-evaluate             ❌ NOT handled
L5. SPA re-mount         Framework re-runs detection on nav   ❌ NOT handled
L6. did-finish-load      Re-check after every page load       ❌ NOT handled
L7. focus/blur           window blur = you left the tab       ❌ NOT handled
L8. visibilitychange     Tab hidden detection                 ⚠️  Partially handled
L9. ResizeObserver       Watches body contentRect             ❌ NOT handled
L10. CSS viewport lock   100vw/100vh mismatch                 ❌ NOT handled
```

This file fixes ALL of them.

---

## Architecture: The 4-File Solution

You need changes in exactly these 4 files:

```
main.js              ← Session-level intercept + double injection
preload.js           ← Focus/blur suppression for app shell
spoof/inject.js      ← Complete rewrite — nuclear spoof
renderer/index.html  ← Webview attributes update
```

---

## FILE 1: spoof/inject.js — Complete Rewrite

Replace the entire file with this. Do not merge with the old version.

```js
/**
 * spoof/inject.js
 * Runs as webview preload — before ANY site JS executes.
 * Defeats all known fullscreen detection methods used by exam portals.
 */
(function () {
  'use strict';

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 0: Capture real values FIRST before we override anything
  // ═══════════════════════════════════════════════════════════════════
  const REAL_W = window.screen.width;
  const REAL_H = window.screen.height;

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 1: Safe property definer
  // ═══════════════════════════════════════════════════════════════════
  function def(obj, prop, valueOrGetter) {
    try {
      const isFunc = typeof valueOrGetter === 'function';
      Object.defineProperty(obj, prop, {
        get: isFunc ? valueOrGetter : () => valueOrGetter,
        set: () => {},          // silently ignore writes
        configurable: false,    // looks native — not tampered
        enumerable: true,
      });
    } catch (e) {
      // Property already non-configurable (native lock) — skip silently
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 2: Window dimension overrides
  // ═══════════════════════════════════════════════════════════════════
  def(window, 'innerWidth',  REAL_W);
  def(window, 'innerHeight', REAL_H);
  def(window, 'outerWidth',  REAL_W);
  def(window, 'outerHeight', REAL_H);
  def(window, 'screenX',     0);
  def(window, 'screenY',     0);
  def(window, 'pageXOffset', 0);
  def(window, 'scrollX',     0);

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 3: Screen object overrides
  // ═══════════════════════════════════════════════════════════════════
  def(window.screen, 'availWidth',  REAL_W);
  def(window.screen, 'availHeight', REAL_H);
  def(window.screen, 'availLeft',   0);
  def(window.screen, 'availTop',    0);

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 4: Document-level overrides — on PROTOTYPE
  // Critical: prototype-level means ALL documents + iframes inherit this
  // ═══════════════════════════════════════════════════════════════════
  def(Document.prototype, 'fullscreenElement',        function() { return this.documentElement; });
  def(Document.prototype, 'webkitFullscreenElement',  function() { return this.documentElement; });
  def(Document.prototype, 'mozFullScreenElement',     function() { return this.documentElement; });
  def(Document.prototype, 'msFullscreenElement',      function() { return this.documentElement; });

  def(Document.prototype, 'fullscreenEnabled',        true);
  def(Document.prototype, 'webkitFullscreenEnabled',  true);
  def(Document.prototype, 'mozFullScreenEnabled',     true);
  def(Document.prototype, 'msFullscreenEnabled',      true);

  def(Document.prototype, 'hidden',           false);
  def(Document.prototype, 'visibilityState',  'visible');
  def(Document.prototype, 'webkitHidden',     false);
  def(Document.prototype, 'webkitVisibilityState', 'visible');

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 5: requestFullscreen / exitFullscreen — silent success
  // ═══════════════════════════════════════════════════════════════════
  const noop = () => Promise.resolve();

  Element.prototype.requestFullscreen           = noop;
  Element.prototype.webkitRequestFullscreen     = noop;
  Element.prototype.webkitRequestFullScreen     = noop;
  Element.prototype.mozRequestFullScreen        = noop;
  Element.prototype.msRequestFullscreen         = noop;

  Document.prototype.exitFullscreen             = noop;
  Document.prototype.webkitExitFullscreen       = noop;
  Document.prototype.webkitCancelFullScreen     = noop;
  Document.prototype.mozCancelFullScreen        = noop;
  Document.prototype.msExitFullscreen           = noop;

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 6: Kill all fullscreen + visibility events at capture phase
  // capture: true means WE run before every site handler — then we kill it
  // ═══════════════════════════════════════════════════════════════════
  const KILL = (e) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const CAP = { capture: true, passive: false };

  const KILL_EVENTS = [
    'fullscreenchange', 'fullscreenerror',
    'webkitfullscreenchange', 'webkitfullscreenerror',
    'mozfullscreenchange', 'mozfullscreenerror',
    'MSFullscreenChange', 'MSFullscreenError',
    'visibilitychange',
  ];

  KILL_EVENTS.forEach(evt => {
    window.addEventListener(evt, KILL, CAP);
    document.addEventListener(evt, KILL, CAP);
  });

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 7: Kill focus/blur — exam portals lock on window blur
  // ═══════════════════════════════════════════════════════════════════
  const BLUR_KILL_EVENTS = ['blur', 'focusout', 'mouseleave', 'mouseout'];
  BLUR_KILL_EVENTS.forEach(evt => {
    window.addEventListener(evt, KILL, CAP);
    document.addEventListener(evt, KILL, CAP);
  });

  // Override document.hasFocus() — always report focused
  def(document, 'hasFocus', () => true);
  Document.prototype.hasFocus = () => true;

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 8: Kill resize event — replace with fake fullscreen-size event
  // ═══════════════════════════════════════════════════════════════════
  window.addEventListener('resize', (e) => {
    e.stopImmediatePropagation();
    // Don't fire a fake resize — sites that listen for resize
    // to re-check dimensions will just read our spoofed innerWidth
    // which returns REAL_W. So killing the event is sufficient.
  }, CAP);

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 9: ResizeObserver patch
  // Wrap ResizeObserver so contentRect reports full screen dimensions
  // ═══════════════════════════════════════════════════════════════════
  const _ResizeObserver = window.ResizeObserver;
  window.ResizeObserver = class extends _ResizeObserver {
    constructor(callback) {
      super((entries, observer) => {
        const patched = entries.map(entry => {
          // Patch contentRect to report full screen size
          const fake = {
            width:  REAL_W,
            height: REAL_H,
            top: 0, left: 0, bottom: REAL_H, right: REAL_W,
            x: 0, y: 0,
          };
          return Object.assign(
            Object.create(Object.getPrototypeOf(entry)),
            entry,
            { contentRect: fake }
          );
        });
        callback(patched, observer);
      });
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 10: CSS viewport — override matchMedia
  // Some sites use: window.matchMedia('(display-mode: fullscreen)')
  // ═══════════════════════════════════════════════════════════════════
  const _matchMedia = window.matchMedia.bind(window);
  window.matchMedia = function(query) {
    const result = _matchMedia(query);
    if (
      query.includes('display-mode') ||
      query.includes('fullscreen') ||
      query.includes('max-width') ||
      query.includes('max-height')
    ) {
      // Return a fake MediaQueryList that always matches
      return Object.assign(Object.create(MediaQueryList.prototype), {
        matches: true,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => true,
      });
    }
    return result;
  };

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 11: BroadcastChannel / window.name spoof guard
  // Some portals post messages to check frame state
  // ═══════════════════════════════════════════════════════════════════
  def(window, 'name', 'fullscreen-verified');

  // ═══════════════════════════════════════════════════════════════════
  // PHASE 12: Re-apply on every DOM mutation (catches SPA re-mounts)
  // ═══════════════════════════════════════════════════════════════════
  // Lightweight observer — watches for new script tags that might
  // re-initialize detection. Re-applies critical overrides.
  let reapplyTimer = null;
  const reapply = () => {
    // Re-override the most likely targets to be reset by frameworks
    def(Document.prototype, 'hidden',          false);
    def(Document.prototype, 'visibilityState', 'visible');
    def(Document.prototype, 'fullscreenElement', function() { return this.documentElement; });
    Document.prototype.hasFocus = () => true;
  };

  new MutationObserver(() => {
    clearTimeout(reapplyTimer);
    reapplyTimer = setTimeout(reapply, 100);
  }).observe(document.documentElement, {
    childList: true,
    subtree: false,   // top-level only — don't over-fire
  });

})();
```

---

## FILE 2: main.js — Add These 3 Blocks

### Block A: Strip Content-Security-Policy headers
Add inside `app.whenReady()`, before creating the window:

```js
const { session } = require('electron');

app.whenReady().then(() => {

  // ── Block A: Strip CSP so our injected scripts are never blocked ──
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const headers = { ...details.responseHeaders };
    delete headers['content-security-policy'];
    delete headers['Content-Security-Policy'];
    delete headers['x-frame-options'];
    delete headers['X-Frame-Options'];
    callback({ responseHeaders: headers });
  });

  createWindow(); // your existing window creation function
});
```

### Block B: Double-inject spoof on every page load
Add inside your `createWindow()` function, after webview is set up:

```js
// Get reference to webview contents after it's ready
win.webContents.on('did-attach-webview', (event, webContents) => {

  // ── Block B: Re-inject spoof after every page navigation ──
  // Preload runs before JS. This runs after. Belt + suspenders.
  webContents.on('did-finish-load', () => {
    const spoofPath = require('path').join(__dirname, 'spoof', 'inject.js');
    const spoofCode = require('fs').readFileSync(spoofPath, 'utf8');
    webContents.executeJavaScript(spoofCode).catch(() => {});
  });

  // ── Also re-inject on SPA navigation (hash/pushState changes) ──
  webContents.on('did-navigate-in-page', () => {
    const spoofPath = require('path').join(__dirname, 'spoof', 'inject.js');
    const spoofCode = require('fs').readFileSync(spoofPath, 'utf8');
    webContents.executeJavaScript(spoofCode).catch(() => {});
  });

});
```

### Block C: Keep window always on top + focused
```js
// ── Block C: Prevent OS-level focus loss detection ──
win.on('blur', () => {
  // Re-focus immediately — site never sees a blur
  setTimeout(() => { if (!win.isDestroyed()) win.focus(); }, 50);
});
```

---

## FILE 3: preload.js — Add Focus Lock

Add this to the bottom of your existing `preload.js`:

```js
// ── Focus lock: suppress blur at the app shell level too ──
window.addEventListener('blur', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });

document.addEventListener('visibilitychange', (e) => {
  e.stopImmediatePropagation();
}, { capture: true, passive: false });
```

---

## FILE 4: renderer/index.html — Update Webview Tag

Replace your existing `<webview>` tag with this:

```html
<webview
  id="browser"
  src="about:blank"
  preload="./spoof/inject.js"
  nodeintegration="false"
  webpreferences="contextIsolation=no, javascript=yes"
  allowpopups
  style="width:100%; height:100%; border:none; display:flex;"
></webview>
```

Key change: `contextIsolation=no` on the webview allows our preload script
to write directly into the page's JS world — required for prototype overrides to work.

---

## Verification Checklist

After implementing, open webview devtools (right-click inside the site → Inspect):

```js
// Run this in the webview console — ALL must pass

const checks = {
  'innerWidth === screen.width':     window.innerWidth === screen.width,
  'innerHeight === screen.height':   window.innerHeight === screen.height,
  'fullscreenElement not null':      document.fullscreenElement !== null,
  'fullscreenEnabled is true':       document.fullscreenEnabled === true,
  'hidden is false':                 document.hidden === false,
  'visibilityState is visible':      document.visibilityState === 'visible',
  'hasFocus returns true':           document.hasFocus() === true,
  'matchMedia fullscreen matches':   window.matchMedia('(display-mode: fullscreen)').matches === true,
};

Object.entries(checks).forEach(([name, result]) => {
  console.log(result ? '✅' : '❌', name);
});
```

Every line must show ✅. If any show ❌, that's the layer still leaking.

---

## If It Still Fails After All This

The portal is doing one of these harder things:

| What | How to Detect | Fix |
|------|--------------|-----|
| Server-side dimension check | Network tab → XHR payload contains `width`/`height` | Intercept `fetch` + `XMLHttpRequest` and strip/fake dimension fields |
| Canvas fingerprint | `canvas.getContext` called with specific size | Override `HTMLCanvasElement.prototype.getContext` |
| WebRTC screen share detection | `navigator.mediaDevices` check | Override `navigator.mediaDevices.getDisplayMedia` |
| Native app (Respondus etc.) | It's not a website at all | Electron cannot help — it IS a native process |

The last one is important: **Respondus LockDown Browser, ExamSoft Examplify, and ProctorU Guardian** are native desktop apps — they are not websites running in a browser. No Electron trick works against them.

**If it IS a web portal** (runs in a normal browser), the above 4-file solution will work.

---

## Self-Critique

- This file assumes the portal is web-based. If it's a native lockdown app, none of this applies and the user should be told upfront.
- The `contextIsolation=no` change in FILE 4 reduces security — acceptable for this single-purpose tool, but must be documented.
- Block C (win.blur re-focus) will feel janky if the user genuinely needs to alt-tab away for a moment. Consider making it toggleable.