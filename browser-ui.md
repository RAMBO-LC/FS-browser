# Browser UI Style Guide

**Direction:** Calm chrome, confident content. The browser's own interface should feel quiet, soft, and almost weightless, so the webpage underneath is always the loudest thing on screen. Personality lives in color (Spaces), not in busy chrome.

This guide is a token system you can implement directly in CSS variables, plus the component rules that make a browser feel like Arc rather than a generic browser shell.

---

## 1. Design Philosophy

Four principles drive every decision below:

1. **Sidebar over top-bar.** Tabs live in a vertical rail on the left, not a horizontal strip. This is the single biggest reason Arc feels different from Chrome/Safari — it turns tabs into a navigable list instead of a row of shrinking favicons.
2. **Color is identity, not decoration.** Each "Space" (profile/workspace) carries one accent gradient that tints the sidebar, cursor glow, and new-tab page. The chrome itself stays neutral so the accent always reads as intentional.
3. **Chrome recedes, content expands.** Borders are replaced by soft elevation (blur + shadow). Toolbars auto-hide or thin out when not in use. The goal is that 90% of pixels on screen belong to the page, not the browser.
4. **One bold gesture, everything else quiet.** The signature moment is the Command Bar (a floating, blurred overlay for search/navigation/actions). Everything else — buttons, tab rows, menus — is restrained so that gesture stands out.

---

## 2. Color System

Keep the base palette neutral and warm-gray (not stark white/black), and let **Space accents** carry the color.

### Base tokens (Light)
| Token | Hex | Use |
|---|---|---|
| `--canvas` | `#FBFAF8` | App background behind webview |
| `--surface` | `#FFFFFF` | Webview / page surface |
| `--sidebar` | `#F3F1ED` | Sidebar background |
| `--ink` | `#1B1C1F` | Primary text/icons |
| `--ink-muted` | `#6E7178` | Secondary text, inactive tab labels |
| `--hairline` | `rgba(20,20,20,0.08)` | Dividers — used sparingly |

### Base tokens (Dark)
| Token | Hex | Use |
|---|---|---|
| `--canvas` | `#15161A` | App background |
| `--surface` | `#1E2024` | Webview surface |
| `--sidebar` | `#191A1E` | Sidebar background |
| `--ink` | `#ECEDEE` | Primary text/icons |
| `--ink-muted` | `#9A9DA6` | Secondary text |
| `--hairline` | `rgba(255,255,255,0.08)` | Dividers |

### Space accent gradients (pick one per Space, user-assignable)
| Name | Gradient |
|---|---|
| Dusk | `#6D5BFF → #FF7AC6` |
| Citrus | `#FF8A3D → #FFD166` |
| Pine | `#1B6E50 → #7FD8A4` |
| Tide | `#1E3A8A → #5FB7F0` |
| Slate | `#3A4150 → #7B8597` (neutral default) |

Rules for using accents:
- Accent appears as a **2–4px gradient edge** along the sidebar's left border, the active tab's left indicator, and the focus ring — never as a full-background fill of buttons or text.
- Only one accent is visible at a time (the active Space's). Switching Spaces cross-fades the accent over ~250ms rather than hard-cutting.
- Functional colors stay separate from accents: destructive `#E5484D`, success `#30A46C`, warning `#F5A623` — these never inherit the Space gradient.

---

## 3. Typography

Two faces, used with restraint:

- **UI face:** *Inter* or *General Sans*, weights 450 (body)/550 (labels)/650 (Space names, command bar input). Tight letter-spacing (-0.01em) at small sizes to avoid the "default Bootstrap" look.
- **Data/mono face:** *JetBrains Mono* or *SF Mono* for URLs, omnibox autocomplete suggestions, and dev-tools-adjacent UI — gives the address bar a slightly technical, precise feel that contrasts nicely with the soft chrome.

Type scale (px, line-height):
| Role | Size | Weight | Line-height |
|---|---|---|---|
| Tab label | 13 | 500 | 18 |
| Sidebar section header | 11 (uppercase, tracked +0.04em) | 600 | 16 |
| Command bar input | 16 | 500 | 22 |
| URL/domain (mono) | 13 | 450 | 18 |
| New tab greeting | 28 | 650 | 34 |
| Body / settings | 14 | 450 | 20 |

---

## 4. Layout & Spacing

- **Grid unit:** 4px, with most paddings landing on 8/12/16.
- **Sidebar width:** 280px expanded, 64px collapsed to icon-only rail. Collapse/expand animates width + label opacity together (150ms ease-out), not a hard cut.
- **Corner radius scale:** `--r-sm: 8px` (buttons, tab items) · `--r-md: 12px` (cards, dropdowns) · `--r-lg: 16px` (command bar, modals) · `--r-pill: 999px` (Space switcher, search pills).
- **Elevation, not borders.** Replace 1px borders between sidebar/webview with a soft shadow: `box-shadow: 0 0 0 1px var(--hairline), 0 8px 24px rgba(0,0,0,0.06)`. Reserve hairlines for dense lists only (history, downloads).

---

## 5. Core Components

**Sidebar / Tab list**
- Tabs are rows, not chips: favicon (16px) + label + close-on-hover (×). Active tab gets a 12px-rounded background fill in `--surface` plus the accent-gradient left edge (3px).
- Group tabs by "Space" with a thin section header; pinned tabs sit in a fixed top section, separated by a hairline only (no heavy divider).
- Hover state: background lifts to `--surface` at 60% opacity, 80ms ease — no shadow on hover, that's reserved for the active state.

**Command Bar** (the signature element)
- Triggered by ⌘L / ⌘T. Appears as a centered floating panel, `--r-lg`, backdrop-blur(20px), `--surface` at 92% opacity, with the elevation shadow from §4.
- Opens with a 120ms scale (0.97→1) + fade, not a slide — slides feel like a menu, scale feels like a focus moment.
- Typed text in mono face; suggestions below in UI face with muted icons; selected suggestion gets a 8px-radius highlight in the Space accent at 12% opacity (never full saturation).

**Toolbar buttons**
- Icon-only, 32×32 hit target, 18px icon. No visible button boundary at rest; a `--r-sm` background appears only on hover (`--ink` at 6% opacity) and press (10% opacity).

**Space switcher**
- Horizontal row of small pill/dot indicators at the sidebar's bottom edge, each filled with its Space's gradient. Active one is slightly larger (8px → 10px) with a soft glow matching its gradient, not a border.

**Context menus / dropdowns**
- `--r-md`, blurred background, 4px internal padding, 32px row height, no dividers between every item — group related actions and use a single hairline between groups only.

**Empty / New Tab page**
- Greeting in the display weight (§3), Space accent shown as a soft radial glow behind the greeting (not a hard gradient block), search/command input front and center reusing the Command Bar styling so the two feel like the same object, not two different search boxes.

---

## 6. Motion Rules

| Interaction | Duration | Easing |
|---|---|---|
| Hover background fade | 80ms | linear |
| Tab open/close | 160ms | ease-out, scale+fade (don't just slide) |
| Sidebar collapse/expand | 150ms | ease-in-out |
| Command bar open/close | 120ms | ease-out scale |
| Space switch (accent cross-fade) | 250ms | ease-in-out |

Guideline: motion should announce *state change*, not decorate idle UI. If an element isn't changing state, it shouldn't be animating. Respect `prefers-reduced-motion` by collapsing all of the above to opacity-only fades.

---

## 7. Implementation Tokens (CSS)

```css
:root {
  --canvas: #FBFAF8;
  --surface: #FFFFFF;
  --sidebar: #F3F1ED;
  --ink: #1B1C1F;
  --ink-muted: #6E7178;
  --hairline: rgba(20,20,20,0.08);

  --accent-a: #6D5BFF; /* swap per Space */
  --accent-b: #FF7AC6;

  --r-sm: 8px;
  --r-md: 12px;
  --r-lg: 16px;
  --r-pill: 999px;

  --shadow-1: 0 0 0 1px var(--hairline), 0 8px 24px rgba(0,0,0,0.06);

  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}

[data-theme="dark"] {
  --canvas: #15161A;
  --surface: #1E2024;
  --sidebar: #191A1E;
  --ink: #ECEDEE;
  --ink-muted: #9A9DA6;
  --hairline: rgba(255,255,255,0.08);
}
```

---

## 8. Quick Self-Audit Before Shipping

- Does any button have a visible border at rest? → remove it, use hover-only background instead.
- Is the accent color showing up on more than 3 elements at once? → pull it back, it should feel like a single thread, not a paint job.
- Does the sidebar feel like a separate app from the page? → soften the divider to the elevation shadow in §4, not a hard line.
- Did you add an animation to something that isn't changing state? → cut it.

---

*Note: this guide borrows Arc's general design language (vertical tabs, colored Spaces, a floating command bar, blur-based depth) as a point of reference, not as assets or trademarks to copy. Treat the hex values and component rules above as your own implementable system.*