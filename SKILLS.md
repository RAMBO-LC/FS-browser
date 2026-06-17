---
name: electron-spoof-browser
description: >
  Build, extend, debug, or modify the Electron Fullscreen-Spoof Browser — a lightweight
  Electron-based browser that intercepts all fullscreen and window-size detection APIs
  so websites always believe they are running in fullscreen, regardless of actual window size.
  Use this skill whenever the user mentions: building the spoof browser, adding features to it,
  debugging the webview preload, modifying the spoof layer, packaging the app, or any task
  related to this Electron project. Also trigger when the user says things like "add tabs",
  "fix the URL bar", "the spoofing isn't working", or "build the app".
---

# Electron Fullscreen-Spoof Browser — Master Skill

## What This Project Is

A resizable Electron desktop app that acts as a lightweight browser.
Every website loaded inside it believes it is running fullscreen at the user's native screen resolution.
It achieves this by injecting a spoof script into the webview **before** any site JS runs.

---

## Project Structure

```
electron-spoof-browser/
├── SKILL.md                  ← This file
├── package.json
├── main.js                   ← Electron main process
├── preload.js                ← App shell preload (IPC bridge)
├── renderer/
│   ├── index.html            ← App UI shell
│   ├── renderer.js           ← UI logic
│   └── style.css             ← App styles
├── spoof/
│   └── inject.js             ← THE CORE: injected into every webview
├── docs/
│   ├── GUIDELINES.md         ← Architecture decisions & rules
│   ├── SPOOF_LAYER.md        ← Full spoof API reference
│   ├── IPC_CONTRACT.md       ← IPC channel documentation
│   └── TROUBLESHOOTING.md   ← Common issues & fixes
└── scripts/
    └── build.sh              ← Dev/build helper
```

---

## Core Concepts (Read Before Touching Code)

### Two Separate Preload Contexts

```
BrowserWindow
│
├── preload.js         ← App shell preload
│                         Exposes IPC to renderer/renderer.js
│                         NEVER touches website content
│
└── <webview> tag
    └── spoof/inject.js  ← Website preload
                            Runs before site JS
                            Overrides all detection APIs
                            Has NO access to app IPC
```

**Never merge these two files. Never cross-import between them.**

### The Spoof Layer

`spoof/inject.js` overrides these APIs via `Object.defineProperty`:

| API | Spoofed To |
|-----|-----------|
| `window.innerWidth` | `screen.width` |
| `window.innerHeight` | `screen.height` |
| `window.outerWidth` | `screen.width` |
| `window.outerHeight` | `screen.height` |
| `screen.availWidth` | `screen.width` |
| `screen.availHeight` | `screen.height` |
| `document.fullscreenElement` | `document.documentElement` |
| `document.fullscreenEnabled` | `true` |
| `document.hidden` | `false` |
| `document.visibilityState` | `"visible"` |
| `fullscreenchange` event | suppressed |
| `fullscreenerror` event | suppressed |

See `docs/SPOOF_LAYER.md` for full implementation details.

---

## Reference Files

Read these when working on the relevant area:

| File | Read When |
|------|-----------|
| `docs/GUIDELINES.md` | Making architecture decisions, adding features |
| `docs/SPOOF_LAYER.md` | Modifying or debugging the spoof layer |
| `docs/IPC_CONTRACT.md` | Adding IPC channels between main/renderer |
| `docs/TROUBLESHOOTING.md` | Something is broken |

---

## Key Rules (Non-Negotiable)

1. **Spoof runs in webview preload only** — never in main.js or preload.js
2. **All `Object.defineProperty` calls use `configurable: false`** — looks native to detection scripts
3. **No external npm dependencies** except `electron` — keeps the app lean
4. **`nodeIntegration: false` in webview** — security, always
5. **Never use `remote` module** — deprecated, insecure
6. **IPC channels are documented in `docs/IPC_CONTRACT.md`** — add new ones there first

---

## Quick Start for Common Tasks

### "The spoof isn't working on site X"
→ Read `docs/TROUBLESHOOTING.md` → section "Site-Specific Failures"

### "Add a new IPC channel"
→ Read `docs/IPC_CONTRACT.md` first, then add to `main.js` + `preload.js` + `renderer.js`

### "Modify what gets spoofed"
→ Edit `spoof/inject.js` only. Read `docs/SPOOF_LAYER.md` for the full API map.

### "Package the app for distribution"
→ Run `scripts/build.sh` — reads `docs/GUIDELINES.md` packaging section

### "Add a UI feature"
→ Edit `renderer/index.html` + `renderer/renderer.js` + `renderer/style.css`
→ If it needs main process access, add IPC (document in `IPC_CONTRACT.md` first)