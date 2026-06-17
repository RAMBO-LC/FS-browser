# IPC_CONTRACT.md — IPC Channel Documentation

All IPC channels between main.js ↔ preload.js ↔ renderer.js are documented here.
Add new channels here BEFORE implementing them.

---

## Naming Convention

`namespace:action`

Namespaces:
- `nav:` — navigation actions
- `win:` — window controls
- `spoof:` — spoof layer controls
- `app:` — application lifecycle

---

## Registered Channels

| Channel | Direction | Payload | Description |
|---------|-----------|---------|-------------|
| `nav:go-back` | renderer → main | none | Navigate webview back |
| `nav:go-forward` | renderer → main | none | Navigate webview forward |
| `nav:refresh` | renderer → main | none | Reload current page |
| `nav:navigate` | renderer → main | `{ url: string }` | Load a URL |
| `nav:url-changed` | main → renderer | `{ url: string }` | Update URL bar display |
| `nav:title-changed` | main → renderer | `{ title: string }` | Update window title |
| `win:minimize` | renderer → main | none | Minimize window |
| `win:maximize` | renderer → main | none | Toggle maximize |
| `win:close` | renderer → main | none | Close app |
| `spoof:status` | renderer → main | none | Request spoof status |
| `spoof:status-reply` | main → renderer | `{ active: bool }` | Report spoof status |

---

## Rules

1. Document here first, implement second
2. Validate all incoming payloads in main.js before using
3. Never send raw objects with methods — JSON-serializable only
4. renderer.js accesses channels ONLY via `window.electronAPI.*` (contextBridge)