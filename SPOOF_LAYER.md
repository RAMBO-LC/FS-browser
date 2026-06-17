# SPOOF_LAYER.md — Full Spoof API Reference

The complete reference for everything `spoof/inject.js` overrides, why, and how.

---

## How Detection Works (What We're Defeating)

Sites use one or more of these signals to detect non-fullscreen:

```
Signal                          Normal Value        Fullscreen Value
─────────────────────────────────────────────────────────────────────
window.innerWidth               window pixel width  == screen.width
window.innerHeight              window pixel height == screen.height
window.outerWidth               includes chrome     == screen.width
window.outerHeight              includes chrome     == screen.height
screen.availWidth               usable screen       == screen.width
screen.availHeight              usable screen       == screen.height
document.fullscreenElement      null                HTMLElement
document.fullscreenEnabled      true/false          true
document.hidden                 false               false
document.visibilityState        "visible"/"hidden"  "visible"
fullscreenchange event          fires on change     fires on enter
devicePixelRatio                1-3                 unchanged (ok)
```

We override every signal in the first column to return the fullscreen value.

---

## Implementation: `spoof/inject.js`

```js
(function () {
  'use strict';

  // ─── STEP 1: Capture real screen dimensions before anything ───────────────
  // We read these NOW before the page can tamper with them.
  // These are the values we'll report as window dimensions.
  const W = window.screen.width;
  const H = window.screen.height;

  // ─── STEP 2: Helper to safely define a property ───────────────────────────
  function spoof(obj, prop, value) {
    try {
      Object.defineProperty(obj, prop, {
        get: typeof value === 'function' ? value : () => value,
        configurable: false,
        enumerable: true,
      });
    } catch (e) {
      // Object.defineProperty can throw if property is non-configurable
      // on the native object. Fail silently — do not break page load.
      if (typeof __DEV__ !== 'undefined') {
        console.warn('[spoof] Could not override:', prop, e.message);
      }
    }
  }

  // ─── STEP 3: Window dimension overrides ───────────────────────────────────
  spoof(window, 'innerWidth',  W);
  spoof(window, 'innerHeight', H);
  spoof(window, 'outerWidth',  W);
  spoof(window, 'outerHeight', H);

  // ─── STEP 4: Screen object overrides ──────────────────────────────────────
  // screen.width/height reflect the physical display — we leave those real.
  // availWidth/availHeight is what the OS gives apps (minus taskbar etc).
  // We override those to equal full screen dimensions.
  spoof(window.screen, 'availWidth',  W);
  spoof(window.screen, 'availHeight', H);

  // ─── STEP 5: Fullscreen API overrides ─────────────────────────────────────
  spoof(document, 'fullscreenElement',  () => document.documentElement);
  spoof(document, 'fullscreenEnabled',  true);
  spoof(document, 'webkitFullscreenElement', () => document.documentElement);
  spoof(document, 'mozFullScreenElement',    () => document.documentElement);
  spoof(document, 'msFullscreenElement',     () => document.documentElement);

  // ─── STEP 6: Visibility overrides ─────────────────────────────────────────
  spoof(document, 'hidden',          false);
  spoof(document, 'visibilityState', 'visible');

  // ─── STEP 7: requestFullscreen — silently succeed ─────────────────────────
  // Sites that call .requestFullscreen() should get a resolved promise.
  // They believe fullscreen was granted. No error. No popup.
  const noop = () => Promise.resolve();
  document.documentElement.requestFullscreen     = noop;
  Element.prototype.requestFullscreen            = noop;
  Element.prototype.webkitRequestFullscreen      = noop;
  Element.prototype.mozRequestFullScreen         = noop;
  Element.prototype.msRequestFullscreen          = noop;

  // ─── STEP 8: exitFullscreen — silently succeed ────────────────────────────
  document.exitFullscreen            = noop;
  document.webkitExitFullscreen      = noop;
  document.mozCancelFullScreen       = noop;
  document.msExitFullscreen          = noop;

  // ─── STEP 9: Suppress fullscreen events ───────────────────────────────────
  // Some sites listen for fullscreenchange to show/hide popups.
  // We intercept at capture phase (runs before all site handlers) and kill it.
  const killEvent = (e) => {
    e.stopImmediatePropagation();
    e.preventDefault();
  };

  const OPTS = { capture: true, passive: false };
  window.addEventListener('fullscreenchange',       killEvent, OPTS);
  window.addEventListener('fullscreenerror',        killEvent, OPTS);
  window.addEventListener('webkitfullscreenchange', killEvent, OPTS);
  window.addEventListener('mozfullscreenchange',    killEvent, OPTS);
  document.addEventListener('fullscreenchange',       killEvent, OPTS);
  document.addEventListener('fullscreenerror',        killEvent, OPTS);
  document.addEventListener('webkitfullscreenchange', killEvent, OPTS);
  document.addEventListener('mozfullscreenchange',    killEvent, OPTS);

  // ─── STEP 10: Visibility change suppression ───────────────────────────────
  // Some sites hide content when the tab loses visibility.
  // We kill the visibilitychange event too.
  document.addEventListener('visibilitychange', killEvent, OPTS);

  // ─── STEP 11: Resize event spoofing ───────────────────────────────────────
  // When the actual window resizes, a resize event fires with real dimensions.
  // We intercept it and fire a fake one with spoofed dimensions instead.
  window.addEventListener('resize', (e) => {
    e.stopImmediatePropagation();

    const fakeEvent = new Event('resize');
    // The event itself doesn't carry dimensions — sites read window.innerWidth
    // after the event. Since we've already spoofed those, the fake event
    // is sufficient. Just kill the real one.
  }, OPTS);

})();
```

---

## API Coverage Matrix

| API | Vendor Prefixes Covered | Notes |
|-----|------------------------|-------|
| `window.innerWidth/Height` | N/A | Core |
| `window.outerWidth/Height` | N/A | Some sites check outer |
| `screen.availWidth/Height` | N/A | OS usable area |
| `document.fullscreenElement` | webkit, moz, ms | All prefixes |
| `document.fullscreenEnabled` | webkit, moz, ms | Via `webkitFullscreenEnabled` etc (optional) |
| `requestFullscreen` | webkit, moz, ms | Promise-resolving noop |
| `exitFullscreen` | webkit, moz, ms | Promise-resolving noop |
| `fullscreenchange` event | webkit, moz | capture phase kill |
| `fullscreenerror` event | webkit, moz | capture phase kill |
| `visibilitychange` event | N/A | capture phase kill |
| `resize` event | N/A | real event killed |
| `document.hidden` | N/A | Always false |
| `document.visibilityState` | N/A | Always "visible" |

---

## Signals We Intentionally Do NOT Spoof

| API | Why We Leave It |
|-----|----------------|
| `screen.width` / `screen.height` | These report the physical monitor — already correct |
| `devicePixelRatio` | Used for rendering quality, not fullscreen detection |
| `window.screenX/Y` | Position doesn't indicate fullscreen |
| `navigator.userAgent` | Not related to fullscreen |
| `performance.now()` | Not related |
| `Permissions API` (fullscreen) | Rarely checked, complex to spoof, not needed |

---

## Edge Cases & Hard Problems

### Problem: Site Freezes `Object.defineProperty`
Some sites call `Object.freeze(window)` early, making our overrides fail silently.
**Current handling:** We wrap every `Object.defineProperty` in try/catch — site loads normally, just unspoofed.
**Future fix:** Inject via Electron's `executeJavaScriptInIsolatedWorld` at `MAIN_WORLD` priority before freeze.

### Problem: Site Uses Web Workers
Workers don't share the window scope — they have their own `self` object.
Worker scripts cannot be intercepted by our preload.
**Mitigation:** Most fullscreen checks happen in the main thread. If a site checks in a worker, that's an advanced case requiring a different approach.

### Problem: Site Checks `window.screen.width !== window.innerWidth`
This is the most common check. Fully handled — both values return `screen.width` now.

### Problem: Site Uses ResizeObserver on `document.body`
```js
new ResizeObserver(entries => {
  if (entries[0].contentRect.width < screen.width) showPopup();
}).observe(document.body);
```
The `contentRect` comes from the actual rendered body, not `window.innerWidth`.
**Mitigation:** We cannot easily spoof `contentRect`. However, Electron's webview fills the window — body width will naturally match the window. The popup triggers only if `window < screen.width`. Since our window can be any size, this may still trigger on small windows.
**Future fix:** CSS injection to force `body { width: 100vw !important }`.

### Problem: Backend Fullscreen Check
Site sends window dimensions to the server, server decides whether to serve content.
**Reality:** Extremely rare. No universal fix — would require intercepting `fetch`/`XMLHttpRequest`.

---

## Testing the Spoof

Open the browser console inside the webview (right-click → Inspect) and run:

```js
// Should all return your screen's native resolution
console.log('innerWidth:', window.innerWidth);
console.log('innerHeight:', window.innerHeight);
console.log('outerWidth:', window.outerWidth);
console.log('outerHeight:', window.outerHeight);
console.log('availWidth:', screen.availWidth);

// Should return the documentElement, not null
console.log('fullscreenElement:', document.fullscreenElement);

// Should return true
console.log('fullscreenEnabled:', document.fullscreenEnabled);

// Should return false
console.log('hidden:', document.hidden);

// Should return "visible"
console.log('visibilityState:', document.visibilityState);
```

All values should match your monitor's resolution, regardless of window size.