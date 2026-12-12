# QR Generator — Design

Date: 2026-12-12
Status: draft, awaiting approval

## Intent

Personal tool to turn a URL into a good-looking static QR code fast, then download it in the format
and resolution needed (screen, print, slides). Hosted on GitHub Pages, so everything runs in the browser.

## Goals

- Paste URL → live preview, no button press.
- Pick from a few design presets; override colors; optional center logo.
- Control size and margin.
- Download PNG (chosen resolution) and SVG.

## Non-goals

- Dynamic / repointable codes, short links, redirects (dropped; may return as separate project).
- Scan analytics.
- Non-URL payloads (Wi-Fi, vCard, text), batch generation.

## Anti-goals

- URL or logo leaving the browser. No network calls after page load, no analytics scripts.
- Producing a code that looks fine but does not scan (bad contrast, oversized logo).

## Constraints

- GitHub Pages: static files only.
- Must work from a project-page subpath (`<user>.github.io/<repo>/`).

## Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| A. Plain HTML/JS, vendored library, no build | Zero tooling; no types/tests, manual lib updates | Rejected |
| B. Vite + TypeScript, GitHub Actions deploy | Needs Node + one workflow; typed, tested, pinned deps | **Chosen** (user) |
| C. React/Svelte SPA | Framework weight for one screen | Dropped |

Rendering: **qr-code-styling** library (dot/corner styles, colors, logo with clearance, PNG/SVG export)
instead of a custom renderer over a bare encoder — avoids rebuilding a few hundred lines it already has.
*(Claude's call.)*

## Decided by user

- Static only, few design presets, multiple sizes, margin control, PNG + SVG download, colors, logo.
- Vite + TypeScript, deployed to GitHub Pages.

## Name and visual style (decided by user)

- **Name: QuickR.** Page title "QuickR", logo text `Quick` + accent-colored `R`.
- **Style: "Soft clay"** (chosen from mockups: light, modern, flat — no gradients).
  - Surface `#eceff3`; text `#1f2933`; muted labels `#5f6b78` (mockup's `#7b8794` is 3.2:1 on the surface,
    below the 4.5:1 text needs).
  - Controls look raised (outer shadows `#cfd4da` bottom-right, `#ffffff` top-left) or pressed in (same, inset).
    Inputs and active chips are pressed in; idle chips, buttons and preview card are raised.
  - One teal accent. Claude's call: `#08736a` for anything carrying text (primary button bg with white text,
    active chip text, logo `R`, pill tag) — passes WCAG AA 4.5:1 both with white and on the surface; brighter
    `#0fb5a6` only for the slider fill. Mockup's `#0fb5a6` fails contrast for text.
  - Visible focus ring on every control (neumorphic styles hide focus otherwise), in the text accent: the brighter
    teal is 2.2:1 on the surface, below the 3:1 a focus indicator needs.
  - Small pill tag next to logo: "runs in your browser" (mockup's "offline-ready" dropped — no offline support).
  - Light theme only (no dark mode).

## Claude's calls (correct if wrong)

- **Layout:** single page, controls left, live preview right; stacks on mobile.

  ```
  ┌────────────────────────────────────────────────────┐
  │ URL [https ▾][ example.com/..................... ] │
  ├──────────────────────────┬─────────────────────────┤
  │ Design  (o)Classic ( )Rounded ( )Dots ( )Classy    │
  │ Colors  fg [■]  bg [□]  [ ] transparent bg         │
  │ Logo    [Choose file] [x]   size ──●──             │
  │ Margin  ──●── 4 modules     │      ┌─────────┐     │
  │ Size    256 512 [1024] 2048 │      │ ▓▓ ▓ ▓▓ │     │
  │                             │      │ ▓ ▓▓▓ ▓ │     │
  │ [Download PNG] [Download SVG]      └─────────┘     │
  └────────────────────────────────────────────────────┘
  ```

- **Presets:** Classic (square), Rounded, Dots, Classy — each sets dot + corner styles; colors stay user-controlled.
- **URL input:** `https://` / `http://` selector before the field (default `https`; user-requested). Pasting a URL
  that has a scheme sets the selector to it and strips it from the field. `http` shows a note that some phones warn
  before opening http links. Empty/invalid → placeholder, downloads disabled.
- **Margin:** set in QR modules (0–8, default 4 = spec quiet zone), converted to px for the library.
- **Size:** presets 256/512/1024/2048 px + custom number. Applies to PNG; SVG is vector (size sets viewBox only).
- **Logo:** local file only (read via FileReader). When present, error correction forced to H and logo size
  capped at ~25% of code area. Without logo, error correction M. No user-facing EC control.
- **Contrast check:** warn when fg/bg contrast is low or colors are inverted (light on dark) — many scanners fail.
- **Filename:** `qr-<hostname>.png|svg`.
- **Remember last settings** (design, colors, margin, size) in `localStorage`; URL and logo not stored.
- **Deploy:** GitHub Actions — `npm ci && npm run build`, publish `dist/` via `actions/deploy-pages`.
  Vite `base: './'` so subpath hosting works.
- **Tests:** Vitest on pure modules — URL scheme split/normalization, margin modules→px, filename, contrast check,
  preset → library options mapping. Manual check that downloaded files scan with a phone.

## Left to the builder

- Exact styling/CSS, preset visual tuning, component/module split, debounce interval.
