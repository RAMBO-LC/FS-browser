# TROUBLESHOOTING.md

---

## "Site still shows fullscreen popup after spoof"

**Step 1:** Open webview devtools → Console → run verification checklist from `EXAM_PORTAL_SPOOF.md`
**Step 2:** If any ❌ — that property is the leak. Fix it in `spoof/inject.js`
**Step 3:** Check Network tab — is the site sending window dimensions to a server?
**Step 4:** Check if the portal is a native app (Respondus, ExamSoft) — if so, Electron cannot help

---

## "spoof/inject.js preload not loading"

Cause: Path is wrong in the webview tag
Fix: Use absolute path in main.js when setting webview preload:
```js
const spoofPath = path.join(__dirname, 'spoof', 'inject.js');
// Pass this path to webview via IPC or use a protocol handler
```

---

## "contextIsolation error in webview"

Cause: Prototype overrides need `contextIsolation=no` on webview
Fix: Set `webpreferences="contextIsolation=no"` on `<webview>` tag
See: `EXAM_PORTAL_SPOOF.md` → FILE 4

---

## "Window re-focuses too aggressively"

Cause: Block C in main.js refocuses on every blur
Fix: Add a flag to disable it:
```js
let focusLockEnabled = true;
win.on('blur', () => {
  if (!focusLockEnabled) return;
  setTimeout(() => { if (!win.isDestroyed()) win.focus(); }, 50);
});
```
Toggle `focusLockEnabled` via IPC from the renderer when needed.

---

## "ResizeObserver loop limit exceeded" error in console

Cause: Our ResizeObserver wrapper triggers re-observation
Fix: Add a guard flag inside the patched callback:
```js
let _inCallback = false;
super((entries, observer) => {
  if (_inCallback) return;
  _inCallback = true;
  callback(patched, observer);
  _inCallback = false;
});
```

---

## "Electron version mismatch / webview not rendering"

Required: Electron 28+, Node 18+ LTS
Check: `npx electron --version`
Fix: `npm install electron@latest`