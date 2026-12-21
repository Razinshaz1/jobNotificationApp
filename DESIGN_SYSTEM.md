# Job Notification App — Design System Specification

**Version:** 1.0.0  
**Scope:** Design system foundation only (no product features)

---

## 1. Design Philosophy

The Job Notification App visual language is built for a serious B2C SaaS product:

- **Calm, intentional, coherent, confident.** Every element earns its place.
- **No gradients.** All surfaces are flat, solid tones.
- **No glassmorphism.** No translucent blurs or frosted overlays.
- **No neon colors.** Saturation is strictly restrained.
- **No animation noise.** Transitions exist only to confirm state changes.
- **No drop shadows.** Visual hierarchy comes from whitespace, hairline borders, and typography.

---

## 2. File Structure

```text
styles/
  tokens.css        # CSS custom properties (colors, type, spacing, shape, motion)
  base.css          # Reset, typography defaults, accessibility utilities
  layout.css        # Top Bar, Context Header, 70/30 Workspace Split, Proof Footer
  components.css    # Buttons, Badges, Cards, Inputs, Checkboxes, Prompt Box, States
  reference.css     # Documentation/specimen helpers (not needed by product pages)
scripts/
  design-system.js  # Copy-to-clipboard, status preview toggle, checklist summary
tokens.json         # Framework-agnostic token export
index.html          # Live reference shell displaying every foundation and state
```

---

## 3. Color System

| Role | Token | Value | Contrast on `#F7F6F3` | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | `--color-bg` | `#F7F6F3` | — | Global off-white background and flat card/footer surfaces |
| Neutral | `--color-ink` | `#111111` | **17.47:1** (AAA) | Primary text, links, progress, focus rings, and error blocks |
| Neutral | `--color-ink-muted` | `rgba(17,17,17,0.70)` | **8.33:1** (AAA) | Secondary copy |
| Neutral | `--color-ink-subtle` | `rgba(17,17,17,0.60)` | **6.29:1** (AA) | Metadata labels and hints |
| Accent | `--color-accent` | `#8B0000` | **9.26:1** (AAA) | **Primary action buttons only** (hover/active via `brightness`) |
| Success | `--color-success` | `#3B664A` | **6.10:1** (AA) | Muted green for `Shipped` and verified checks |
| Warning | `--color-warning` | `#7F5A1C` | **5.75:1** (AA) | Muted amber for `In Progress` and caution states |

There are **zero extra surface or shade hex codes** (`#FDFCFA`, `#EFEDE7`, `#6E0000`, `#570000` were removed). Aside from the `#F7F6F3` canvas, the interface uses **4 functional color tokens** (`#111111`, `#8B0000`, `#3B664A`, `#7F5A1C`) — 5 hex values total including the background. If a strict 4-hex cap including `#F7F6F3` is required, drop either `#7F5A1C` (warning) or `#3B664A` (success) and map that state to `#111111` opacity tints.

---

## 4. Typography

- **Headings:** `'Source Serif 4', Georgia, 'Times New Roman', serif` — confident, generous vertical rhythm.
- **Body & UI:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` — clean, readable, zero decorative fonts.
- **Monospace:** `'IBM Plex Mono', ui-monospace, Menlo, Consolas, monospace` — used strictly for token values and copyable prompt boxes.
- **Body size:** `16px` (`--text-base`) to `18px` (`--text-lg`).
- **Line height:** `1.65` (`--leading-body`) to `1.75` (`--leading-relaxed`).
- **Max text width:** `720px` (`--measure-text`).

Strict size scale: `12px`, `14px`, `16px`, `18px`, `24px`, `32px`, `40px`, `48px`.

---

## 5. Spacing System

Only five spacing values are permitted across all margins, paddings, and gaps:

| Token | Value |
| :--- | :--- |
| `--space-1` | `8px` |
| `--space-2` | `16px` |
| `--space-3` | `24px` |
| `--space-4` | `40px` |
| `--space-5` | `64px` |

Never introduce arbitrary values such as `13px`, `20px`, or `27px`.

---

## 6. Global Layout Structure

Every page follows the exact sequence:

```text
[Top Bar] -> [Context Header] -> [Primary Workspace (70%)] + [Secondary Panel (30%)] -> [Proof Footer]
```

1. **Top Bar** (`64px` min-height, sticky, hairline bottom border)
   - Left: App name (`Job Notification App`)
   - Center: Progress indicator (`Step X / Y`) with flat accent track
   - Right: Status badge (`Not Started` / `In Progress` / `Shipped`)
2. **Context Header**
   - Large serif headline (`h1`), one-line subtext (`max-width: 720px`), clear purpose, no hype.
3. **Primary Workspace (70%)**
   - Clean bordered cards, predictable components, generous whitespace, no drop shadows.
4. **Secondary Panel (30%)**
   - Step explanation, copyable prompt box with working Copy control, consistently styled buttons.
5. **Proof Footer**
   - Release checklist: `□ UI Built`, `□ Logic Working`, `□ Test Passed`, `□ Deployed`.

---

## 7. Component Rules

- **Border radius:** Uniform `4px` (`--radius`) on buttons, inputs, cards, badges, prompt boxes, alerts, and checkboxes.
- **Primary button:** Solid `#8B0000` fill, `#F7F6F3` label (`.btn .btn--primary`).
- **Secondary button:** Outlined `rgba(17, 17, 17, 0.30)` border, transparent background (`.btn .btn--secondary`).
- **Inputs:** Clean `1px` border, `44px` minimum height, solid `2px solid #111111` focus outline.
- **Cards:** `#F7F6F3` flat surface, `1px solid rgba(17, 17, 17, 0.14)` border, `box-shadow: none`.

---

## 8. Interaction & Motion Rules

- Duration: `150ms`–`180ms` (`--duration-fast`, `--duration-base`).
- Timing function: `ease-in-out` only.
- No bounce, no spring, no parallax.
- `prefers-reduced-motion: reduce` disables transitions automatically.

---

## 9. Error & Empty States

- **Errors** (`.state-error`): Always display two explicit blocks — **What went wrong** and **How to fix it** — in calm, factual language. Never blame the user.
- **Empty states** (`.state-empty`): Never leave blank screens. State clearly why the area is empty and provide a direct primary action to move forward.
