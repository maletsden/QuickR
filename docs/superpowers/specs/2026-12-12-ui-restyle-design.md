# QuickR UI restyle — Design

Date: 2026-12-12
Status: draft, awaiting approval (direction and "Claude's calls" agreed in conversation)
Supersedes the "Name and visual style" and "Layout" parts of `2026-12-12-qr-generator-design.md`. Everything else in
that spec (goals, anti-goals, URL handling, logo rules, contrast check, deploy) still holds.

## Intent

The tool works; it should look and feel better. Move from the soft-clay neumorphic look to a bold, card-based
("modular") look inspired by a mobile app reference the user shared: big heavy headings, chunky rounded cards, black
pill buttons, one strong accent card. Give QuickR a real logo. Tidy the UX so the common path (paste link → download)
is shorter and rarely used controls get out of the way.

## Goals

- Card-based layout: each job (link, design, colors, logo, advanced) is its own card.
- Violet accent palette (below), light theme.
- QuickR logo: the "Q" drawn as a QR finder square; also the favicon.
- One Download button with a PNG / SVG switch, replacing two download buttons.
- Size and margin moved into a collapsed Advanced card.
- Small UX upgrades listed under "UX changes".

## Non-goals

- New features: no "share as card" framed export, no phone/email/Wi-Fi payloads (user: restyle + UX reshuffle only).
- Dark mode.
- Changes to QR generation logic (`qrOptions.ts`, `url.ts`, `contrast.ts`, `logo.ts` validation) beyond what the new
  controls need.

## Anti-goals

- Any network request after page load (fonts, icons, favicon included). Existing rule, still binding.
- Text or focus indicators below WCAG AA contrast.
- A restyle that makes it easier to produce a code that does not scan (e.g. swatches that trip the contrast check).

## Constraints

- Static GitHub Pages site, served from a subpath; Vite `base: './'` stays.
- Settings in `localStorage` keep loading for existing users: new fields get defaults through `sanitizeSettings`.

## Approaches

| Approach | Trade-off | Verdict |
|---|---|---|
| Restyle in place: rewrite `index.html` markup + `style.css`, adjust `main.ts` wiring | Keeps stack, tests and logic; main.ts changes are moderate | **Chosen** (one sensible way, user agreed) |
| Move to React/Svelte for components | Component reuse for ~6 cards does not pay for a framework; original spec already rejected it | Rejected |
| CSS-only reskin, keep current markup | Cannot do the card grouping, single download, Advanced collapse | Rejected |

## Decided by user

- **Scope:** restyle + UX reshuffle only.
- **Palette: "Ink + Violet"** (chosen from 4 mockups).
  - Page surface `#EFEFF4`; cards `#FFFFFF`; text and primary buttons `#111111`.
  - Accent violet `#6D4AFF` (user picked `#7C5CFF`; deepened because white text on `#7C5CFF` is 4.3:1, below AA
    4.5:1 — `#6D4AFF` gives 5.15:1).
  - Pale violet `#E2DCFF` for a secondary card tint.
  - Preview hero card `#111111`.
- **Layout A:** controls (cards) left, preview pinned right (sticky) with format switch, Copy and Download under it.
  Mobile: single column, preview on top.

  ```
  ┌ [Q] QuickR                                  [runs in your browser] ┐
  │ Make a QR code                         ┌──────────────────────┐    │
  │ Paste a link, done.                    │ ███ dark card ██████ │    │
  │ ┌ Link (violet card) ──────────────┐   │    ┌──────────┐      │    │
  │ │ [https ▾] example.com/menu       │   │    │ QR tile  │      │    │
  │ └──────────────────────────────────┘   │    └──────────┘      │    │
  │ ┌ Design: 4 mini-QR thumbnails ────┐   │  [✓ Scannable]       │    │
  │ ┌ Colors ───────┐┌ Logo ───────────┐   └──────────────────────┘    │
  │ │ swatches+pick ││ drop zone+thumb │   [PNG|SVG]                   │
  │ ┌ Advanced ▸  1024 px · margin 4 ──┐   [Copy] [Download        ↓]  │
  └────────────────────────────────────────────────────────────────────┘
  ```

- **Logo: finder-square Q.** Rounded square ring (black, or white on dark), violet rounded inner square, short
  diagonal tail at bottom-right. Shown before the wordmark "Quick**R**" (R in violet). Draft geometry in a 48×48
  viewBox: ring `rect x=6 y=6 w=32 h=32 rx=9 stroke-width=6`, inner `rect x=15 y=15 w=14 h=14 rx=4`, tail line
  `(31,31)→(42,42) stroke-width=6 round caps`. Builder may refine proportions; must stay legible at 16 px.
- **Single Download** with PNG / SVG switch; **size and margin under Advanced**.

## Claude's calls (correct if wrong)

### Look

- **Font:** Plus Jakarta Sans (variable), bundled via an npm `@fontsource` package so it ships with the build — no
  font CDN. Latin subset only, ~30 KB. Fallback `system-ui, sans-serif`.
- **Headings** like the reference: bold title "Make a QR code" with a muted second line "Paste a link, done." in the
  same size in muted grey. Use a solid colour, not opacity, that meets the large-text 3:1 minimum on the surface
  (the line is ≥24 px bold), e.g. `#5f6170`.
- **Cards:** white, radius ~20 px, no shadows or a very soft one; flat look. Link card is the violet accent card
  (white label text, white pill input inside). Advanced card may use pale violet.
- **Buttons:** pill-shaped. Download = black pill with a white circle holding the ↓ icon at the right end (reference
  style). Copy = white pill.
- **Icons:** small inline SVGs in a round light-grey chip per card label (link, palette, image, gear). No icon font,
  no external sprite.
- **Focus ring:** 3 px violet `#6D4AFF` outline, offset 2 px. Violet on the surface is 4.5:1 and on white 5.15:1,
  above the 3:1 non-text minimum. On the violet Link card use a white ring.
- **Violet as text** only where large/bold (the wordmark R); violet on surface is exactly 4.5:1, so don't use it for
  small body text.
- **Favicon:** the Q logo as an inline `data:image/svg+xml` URL in `<link rel="icon">` — replaces the current empty
  `data:,` icon and still makes no request.

### UX changes

- **Download:** a segmented PNG / SVG switch above one "Download" pill. Choice persisted as new setting `format`
  (`'png' | 'svg'`, default `'png'`). When PNG is too small for the URL, Download disables and the existing message
  shows as a warning badge (same rule as today, only applied when format is PNG).
- **Copy:** "Copy" pill copies a PNG at the chosen size to the clipboard (`navigator.clipboard.write` with a
  `ClipboardItem` of `image/png`), regardless of format switch — clipboards take PNG everywhere. In PNG mode it uses the chosen size and follows the
  same too-small rule as Download. In SVG mode (Size hidden) it copies at `max(sizePx, minimumSizePx(...))`, so it is
  never disabled for a reason the user cannot see. Hidden when `ClipboardItem` is unavailable. Brief "Copied"
  feedback on the button; on failure a warning badge "Could not copy image. Use Download instead."
- **Advanced card:** native `<details>`, collapsed by default; summary line shows current values
  ("1024 px · margin 4"). Contains Size (chips + custom, as today) and Margin (slider). Size block hidden when format
  is SVG (SVG is vector). Add a "Reset to defaults" text button at the bottom: resets all settings to
  `DEFAULT_SETTINGS` except `scheme`, and keeps URL and logo — the scheme is part of the encoded link, so reset must
  not silently turn `http://` into `https://`.
- **Design card:** the four presets as buttons showing a real mini QR rendered with qr-code-styling (fixed sample data
  e.g. `https://example.com`, ~48 px, current colors), name underneath. Radio semantics kept (fieldset + radio
  inputs, visually styled).
- **Colors card:** 5 swatches, each a dark code colour on white background: Black `#000000` (21:1; matches the
  current default, so the swatch shows active for new users — defaults unchanged), Violet
  `#4B2FD1` (8.0:1), Forest `#0B5D3B` (8.0:1), Crimson `#9B1C1C` (8.2:1), Navy `#1B2A4A` (14.2:1) — all pass the
  4:1 scan threshold in `contrast.ts`. Clicking a swatch sets foreground to it and background to `#ffffff`. The
  active swatch is marked when current colors match. Below: the two custom colour pickers, a swap button
  (exchanges code/background; will trigger the existing inverted warning if light-on-dark, that's fine), and the
  "Transparent background" checkbox.
- **Logo card:** drop zone ("Drop an image or click to choose") wrapping the hidden file input. With a logo: a
  thumbnail, file name, Remove button, and the size slider. Dragging a file anywhere over the page highlights the
  drop zone; dropping anywhere loads it through the existing `loadLogo` (same validation and errors).
- **Status:** messages move from the list under the preview into badges inside the dark preview card.
  "✓ Scannable" badge in violet when there are no warnings and a valid code; warnings (contrast, inverted, PNG too
  small, http note, logo error) as dark-grey badges with a ⚠ icon; "Enter a valid URL." / too-long errors as the
  empty-state text in the card. Keep `role="status"` so screen readers announce changes.
- **Preview tile:** the dark card holds the rendered code as-is (its own background and margin, rounded corners).
  With transparent background, a light checkerboard sits behind the code, so a dark code never vanishes into the dark
  card and a light-on-dark code does not look deceptively fine.
- **Empty state:** dark card shows a faint placeholder QR outline and "Paste a link to start".
- **Shortcuts:** paste (Ctrl/Cmd+V) while focus is not in a text field puts the clipboard text into the URL field
  (through the existing scheme split). Ctrl/Cmd+S triggers Download when enabled (preventDefault on the browser save
  dialog). Shown as a small hint line under Download.
- **Mobile (< ~760 px):** single column; preview card first; format switch + Copy + Download in a bar fixed to the
  bottom of the viewport.
- **Header:** logo + wordmark left, "runs in your browser" pill right (kept).

### Code

- `QrSettings` gains `format`; `sanitizeSettings` defaults it; tests updated. Storage key unchanged.
- `DownloadExtension` (fileName.ts) is reused as the format type.
- Swatch list and copy logic live in small pure modules where testable (e.g. `swatches.ts` with a test asserting
  every swatch passes `contrastWarnings` with no warnings).
- Old neumorphic CSS (`--raised`, `--pressed`, shadow vars) removed entirely.
- README screenshots/description updated if they mention the old look.

## Left to the builder

- Exact spacing, radii, type scale, icon drawings, breakpoints, animation (keep subtle; respect
  `prefers-reduced-motion`).
- Logo proportion tuning within the described concept.
- Whether the design thumbnails re-render on colour change immediately or debounced with the main preview.
- Module split of `main.ts` (it will grow; splitting UI wiring per card is fine).
