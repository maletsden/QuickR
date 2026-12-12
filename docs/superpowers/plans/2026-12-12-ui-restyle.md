# QuickR UI Restyle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle QuickR into a bold card-based violet UI with a finder-square Q logo, one Download button with a
PNG/SVG switch, Copy image, a collapsed Advanced card, and the small UX upgrades from the spec. No new QR features.

**Architecture:** Same stack (Vite + TypeScript, no framework). New rules that can be tested (stored format, reset,
swatches, export size, status badges, shortcuts) go in small modules unit-tested in Vitest's `node` environment.
DOM wiring stays in `main.ts`, plus small `src/ui/*.ts` helpers per card. `index.html` and `style.css` are rewritten.

**Tech Stack:** Node 24, Vite, TypeScript strict, Vitest (node env), `qr-code-styling` ^1.9 (`getRawData('png')`
for Copy), new dependency `@fontsource-variable/plus-jakarta-sans`.

**Spec:** `docs/superpowers/specs/2026-12-12-ui-restyle-design.md` (read it; it carries the visual decisions).
The earlier spec `2026-12-12-qr-generator-design.md` still governs URL/logo/contrast/deploy rules.

## Global Constraints

- No network requests after page load. Font is bundled from npm; icons are inline SVG; favicon is a `data:` URL.
- Colors: surface `#EFEFF4`, cards `#FFFFFF`, ink (text, primary buttons, preview card) `#111111`, accent
  `#6D4AFF`, pale accent `#E2DCFF`, muted heading line `#5f6170`. Violet as text only large/bold (wordmark R).
- Focus ring: 3 px solid `#6D4AFF`, offset 2 px, on every control; white ring inside the violet Link card.
- Logo: 48×48 viewBox. Ring `rect x=6 y=6 width=32 height=32 rx=9`, no fill, stroke `currentColor` width 6. Inner
  `rect x=15 y=15 width=14 height=14 rx=4` fill `#6D4AFF`. Tail `path M31 31 L42 42`, stroke `currentColor`
  width 6, round caps. Wordmark `Quick` + `R` in `#6D4AFF`. Must stay readable at 16 px.
- Swatches (foreground on `#ffffff`): Black `#000000`, Violet `#4B2FD1`, Forest `#0B5D3B`, Crimson `#9B1C1C`, Navy
  `#1B2A4A`.
- New setting `format: 'png' | 'svg'`, default `'png'`. Storage key unchanged (`qr-generator.settings`).
- Reset to defaults = `DEFAULT_SETTINGS` but keep current `scheme`; URL and logo kept.
- Copy: PNG always. PNG mode → chosen size, disabled when too small. SVG mode → `max(sizePx, minimumSizePx)`.
  Hidden when `ClipboardItem` is undefined.
- Copy (user-facing strings, exact): `Make a QR code` / `Paste a link, done.` / `Paste a link to start` /
  `✓ Scannable` / `Copied` / `Could not copy image. Use Download instead.` / `Drop an image or click to choose` /
  `Reset to defaults` / `runs in your browser`. Existing error strings in `main.ts` stay unchanged.
- Breakpoint for single column + bottom-fixed export bar: 760 px.
- Light theme only. Respect `prefers-reduced-motion` for any transition.
- Zibra guidelines (`D:/SharedSkills/plugins/zibra-shared-skills/skills/boolkanator/guide.md`): named constants, no
  cryptic abbreviations, comments on their own line saying why, early-out, always brace `if` bodies, Allman braces
  in TS (match existing files), delete replaced code (old neumorphic CSS vars, `#messages`, two download buttons).
- Work on branch `feat/ui-restyle` (created in Task 1); never commit to `main` directly.

## Review Focus

1. **Settings stored by the previous version** (no `format` field, or `format: 'gif'`) → loads with `format: 'png'`,
   other fields kept. Test in Task 1.
2. **SVG mode with a stored size below the URL's minimum** (e.g. 64 px + long URL) → Download (SVG) enabled, Copy
   enabled at the minimum size, no "PNG size too small" badge. Test in Task 2 (`exportSizePx`) and Task 3
   (`previewStatus`).
3. **Paste while typing in the URL field or the custom-size box** → normal paste, not hijacked. Ctrl+S with the URL
   empty → browser save dialog still suppressed, nothing downloads, no error. Test in Task 4.
4. **Logo error while the URL is empty** → error badge still shows, along with the empty-state text. Test in Task 3.
5. **Transparent background + dark code in the dark preview card** → code visible on a checkerboard. Manual check
   in Task 9 (CSS, no unit test possible in node env).

---

## File Structure

| File | Change | Responsibility |
|---|---|---|
| `src/types.ts` | Modify | Add `DOWNLOAD_EXTENSIONS`, `DownloadExtension` (moved from `fileName.ts`), `format` in `QrSettings` / `DEFAULT_SETTINGS`. |
| `src/fileName.ts` | Modify | Import `DownloadExtension` from `types.ts` instead of defining it. |
| `src/settings.ts` | Modify | Sanitize `format`; add `resetSettings`. |
| `src/swatches.ts` | Create | Swatch list + matching active swatch. |
| `src/qrOptions.ts` | Modify | Add `exportSizePx`. |
| `src/status.ts` | Create | Pure model of empty-state text + badges (replaces message building in `main.ts`). |
| `src/shortcuts.ts` | Create | Paste-target and Ctrl/Cmd+S detection. |
| `src/dom.ts` | Create | `requireElement` (moved from `main.ts`). |
| `src/clipboard.ts` | Create | `canCopyImage`, `copyPngBlob`. |
| `src/ui/thumbnails.ts` | Create | Mini-QR preset thumbnails. |
| `src/ui/dropZone.ts` | Create | Logo drop zone + page-wide drag/drop. |
| `src/ui/statusView.ts` | Create | Render `PreviewStatus` into the DOM. |
| `src/main.ts` | Modify | Wire new controls; state stays here. |
| `index.html` | Rewrite | Card markup, inline logo, favicon data URL. |
| `src/style.css` | Rewrite | New tokens, cards, pills, layout, mobile bar. |
| `tests/settings.test.ts`, `tests/swatches.test.ts`, `tests/qrOptions.test.ts`, `tests/status.test.ts`, `tests/shortcuts.test.ts` | Modify/Create | Unit tests. |
| `README.md` | Modify | Mention single download, copy, shortcuts. |

### DOM ids (produced by Task 5, used by Tasks 5–10)

`scheme`, `url` (kept) · `design-options` (fieldset, radios `name="preset"`, each label holds
`<span class="thumb" data-preset="<id>">`) · `swatches`, `foreground`, `background`, `transparent`, `swap-colors` ·
`logo-drop` (label wrapping `logo` file input), `logo-loaded` (hidden when no logo), `logo-thumb` (img),
`logo-name`, `logo-remove`, `logo-size` · `advanced` (`<details>`), `advanced-summary`, `size-block`, `size-chips`,
`size-custom`, `margin`, `margin-value`, `reset-settings` · `preview-tile` (QR mount; class `transparent` toggles
checkerboard), `preview-empty`, `status` (`<ul role="status">`) · radios `name="format"` values `png`/`svg`,
`copy`, `download`, `shortcut-hint`.

---

### Task 1: Stored `format` setting and reset

**Files:**
- Modify: `src/types.ts`, `src/fileName.ts`, `src/settings.ts`
- Test: `tests/settings.test.ts`

**Interfaces:**
- Produces (`src/types.ts`): `export const DOWNLOAD_EXTENSIONS = ['png', 'svg'] as const;`
  `export type DownloadExtension = (typeof DOWNLOAD_EXTENSIONS)[number];` `QrSettings.format: DownloadExtension`;
  `DEFAULT_SETTINGS.format = 'png'`.
- Produces (`src/settings.ts`): `resetSettings(current: QrSettings): QrSettings` → `{ ...DEFAULT_SETTINGS, scheme: current.scheme }`.

- [ ] **Step 1: Branch and commit the spec.** `git switch -c feat/ui-restyle`; `git add docs/superpowers/specs/2026-12-12-ui-restyle-design.md docs/superpowers/plans/2026-12-12-ui-restyle.md`; commit `docs: add UI restyle design and plan`.
- [ ] **Step 2: Write failing tests** in `tests/settings.test.ts`:

```ts
it('defaults a missing format to png', () => {
  const stored = JSON.stringify({ ...DEFAULT_SETTINGS, format: undefined, preset: 'dots' });
  expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored }))).toEqual({ ...DEFAULT_SETTINGS, preset: 'dots' });
});
it('rejects an unknown format', () => {
  const stored = JSON.stringify({ format: 'gif' });
  expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored })).format).toBe('png');
});
it('round-trips svg format', () => { /* save { ...DEFAULT_SETTINGS, format: 'svg' }, load, expect equal */ });

describe('resetSettings', () => {
  it('restores defaults but keeps the scheme', () => {
    const current: QrSettings = { ...DEFAULT_SETTINGS, preset: 'classy', format: 'svg', sizePx: 256, scheme: 'http' };
    expect(resetSettings(current)).toEqual({ ...DEFAULT_SETTINGS, scheme: 'http' });
  });
});
```

- [ ] **Step 3: Run** `npx vitest run tests/settings.test.ts` — expect FAIL (`resetSettings` not exported / `format` missing).
- [ ] **Step 4: Implement.** Types as above; move `DownloadExtension` out of `fileName.ts` (import it there);
  `isDownloadExtension` guard + `format` line in `sanitizeSettings`; `resetSettings`. Add `format` to
  `readSettingsFromControls` in `main.ts` as `settings.format` for now (the switch arrives in Task 5) so it compiles.
- [ ] **Step 5: Run** `npm test && npx tsc --noEmit` — expect all PASS, no type errors.
- [ ] **Step 6: Commit** `feat: persist download format and add settings reset`.

### Task 2: Swatches and export size

**Files:**
- Create: `src/swatches.ts`
- Modify: `src/qrOptions.ts`
- Test: `tests/swatches.test.ts`, `tests/qrOptions.test.ts`

**Interfaces:**
- Produces (`src/swatches.ts`): `interface ColorSwatch { name: string; foreground: string }`;
  `COLOR_SWATCHES: readonly ColorSwatch[]` (5 entries, values in Global Constraints, in that order);
  `SWATCH_BACKGROUND = '#ffffff'`;
  `matchingSwatch(foreground: string, background: string, transparentBackground: boolean): ColorSwatch | null` —
  case-insensitive hex match; `null` when background is not white or transparent is on.
- Produces (`src/qrOptions.ts`): `exportSizePx(format: DownloadExtension, sizePx: number, minimumPx: number): number | null`
  — `png`: `sizePx` if `>= minimumPx`, else `null`; `svg`: `Math.max(sizePx, minimumPx)`. Used for Copy (and PNG download check).

- [ ] **Step 1: Write failing tests.**

```ts
// swatches.test.ts
it.each(COLOR_SWATCHES)('$name passes the scan contrast check on white', (swatch) => {
  expect(contrastWarnings(swatch.foreground, SWATCH_BACKGROUND, false)).toEqual([]);
});
it('matches the default colors to Black', () => {
  expect(matchingSwatch(DEFAULT_SETTINGS.foreground, DEFAULT_SETTINGS.background, false)?.name).toBe('Black');
});
it('matches case-insensitively', () => { expect(matchingSwatch('#4b2fd1', '#FFFFFF', false)?.name).toBe('Violet'); });
it('does not match on a non-white or transparent background', () => {
  expect(matchingSwatch('#000000', '#eeeeee', false)).toBeNull();
  expect(matchingSwatch('#000000', '#ffffff', true)).toBeNull();
});
// qrOptions.test.ts
describe('exportSizePx', () => {
  it('uses the chosen PNG size when large enough', () => { expect(exportSizePx('png', 1024, 200)).toBe(1024); });
  it('refuses a PNG size below the minimum', () => { expect(exportSizePx('png', 64, 200)).toBeNull(); });
  it('raises the size to the minimum in SVG mode', () => { expect(exportSizePx('svg', 64, 200)).toBe(200); });
  it('keeps a larger size in SVG mode', () => { expect(exportSizePx('svg', 2048, 200)).toBe(2048); });
});
```

- [ ] **Step 2: Run** `npx vitest run tests/swatches.test.ts tests/qrOptions.test.ts` — expect FAIL (modules/exports missing).
- [ ] **Step 3: Implement** per Interfaces.
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: add color swatches and export size rule`.

### Task 3: Preview status model

**Files:**
- Create: `src/status.ts`
- Test: `tests/status.test.ts`

**Interfaces:**
- Consumes: `ContrastWarning` (`contrast.ts`), `Scheme` (`types.ts`).
- Produces (`src/status.ts`):

```ts
export type UrlState = 'empty' | 'invalid' | 'too-long' | 'ok';
export interface StatusBadge { tone: 'ok' | 'warning'; text: string }
export interface PreviewStatus { emptyText: string | null; badges: StatusBadge[] }
export interface StatusInput
{
  urlState: UrlState;
  hasLogo: boolean;
  logoError: string | null;
  contrast: ContrastWarning[];
  scheme: Scheme;
  // Minimum PNG px when format is png and the chosen size is below it; null otherwise (always null in svg mode).
  pngTooSmallMinimumPx: number | null;
  copyError: string | null;
}
export function previewStatus(input: StatusInput): PreviewStatus;
```

  Rules: `emptyText` = `Paste a link to start` (empty) / `Enter a valid URL.` (invalid) / `URL too long for a QR code
  with a logo.` or `URL too long for a QR code.` (too-long) / `null` (ok). Warning badges, in order: logo error (any
  state); then only when ok: contrast messages (move `CONTRAST_MESSAGES` from `main.ts`), PNG too small
  (`PNG size too small for this URL. Use at least ${px} px.`), http note (move `HTTP_NOTE`), copy error. The ok
  badge `✓ Scannable` comes first, only when `urlState === 'ok'` and `contrast` is empty (*plan's call: http note
  and PNG size do not affect whether the code scans*).

- [ ] **Step 1: Write failing tests** — one per rule:

```ts
const base: StatusInput = { urlState: 'ok', hasLogo: false, logoError: null, contrast: [], scheme: 'https', pngTooSmallMinimumPx: null, copyError: null };
it('shows only Scannable for a clean code', () => {
  expect(previewStatus(base)).toEqual({ emptyText: null, badges: [{ tone: 'ok', text: '✓ Scannable' }] });
});
it('shows the start text when empty', () => { expect(previewStatus({ ...base, urlState: 'empty' })).toEqual({ emptyText: 'Paste a link to start', badges: [] }); });
it('keeps a logo error badge while the URL is empty', () => {
  expect(previewStatus({ ...base, urlState: 'empty', logoError: 'Logo must be 5 MiB or smaller.' }).badges)
    .toEqual([{ tone: 'warning', text: 'Logo must be 5 MiB or smaller.' }]);
});
it('names the logo in the too-long text', () => { expect(previewStatus({ ...base, urlState: 'too-long', hasLogo: true }).emptyText).toBe('URL too long for a QR code with a logo.'); });
it('drops Scannable on a contrast warning', () => { /* contrast: ['inverted'] → badges = [warning inverted text] */ });
it('keeps Scannable with the http note and PNG size warning', () => { /* scheme 'http', pngTooSmallMinimumPx 210 → ok badge, then PNG-size warning, then http note */ });
it('adds the copy error last', () => { /* copyError set → last badge */ });
```

- [ ] **Step 2: Run** `npx vitest run tests/status.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `previewStatus`.
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: add preview status model`.

### Task 4: Keyboard shortcut rules

**Files:**
- Create: `src/shortcuts.ts`
- Test: `tests/shortcuts.test.ts`

**Interfaces:**
- Produces:
  - `isTextEntryTarget(target: { tagName?: string; isContentEditable?: boolean; type?: string } | null): boolean` —
    true for `TEXTAREA`, `SELECT`, contenteditable, and `INPUT` whose `type` is a text-entry type (`text`, `number`,
    `url`, `search`, `email`, `tel`, `password`, or empty). Checkbox/radio/range/file/color inputs → false.
  - `isDownloadShortcut(event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): boolean`
    — `key` `s`/`S` with Ctrl or Meta, no Alt, no Shift.

- [ ] **Step 1: Write failing tests:**

```ts
it('treats the URL and custom size fields as text entry', () => {
  expect(isTextEntryTarget({ tagName: 'INPUT', type: 'text' })).toBe(true);
  expect(isTextEntryTarget({ tagName: 'INPUT', type: 'number' })).toBe(true);
});
it('does not treat radios, sliders or buttons as text entry', () => {
  expect(isTextEntryTarget({ tagName: 'INPUT', type: 'radio' })).toBe(false);
  expect(isTextEntryTarget({ tagName: 'INPUT', type: 'range' })).toBe(false);
  expect(isTextEntryTarget({ tagName: 'BUTTON' })).toBe(false);
  expect(isTextEntryTarget(null)).toBe(false);
});
it('treats contenteditable as text entry', () => { expect(isTextEntryTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true); });
it('detects Ctrl+S and Cmd+S', () => { /* ctrl s → true; meta S → true */ });
it('ignores Ctrl+Shift+S, Alt+S and plain s', () => { /* all false */ });
```

- [ ] **Step 2: Run** `npx vitest run tests/shortcuts.test.ts` — expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: add keyboard shortcut rules`.

### Task 5: New shell — markup, styles, font, logo, single Download

The largest task: after it the page has the new look and layout with every card in place. Cards whose behavior
comes later render static (no thumbnails yet, plain swatches container, plain status list).

**Files:**
- Rewrite: `index.html`, `src/style.css`
- Create: `src/dom.ts`
- Modify: `src/main.ts`, `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: `exportSizePx` (Task 2), `DownloadExtension` / `format` (Task 1). Messages still use the old list
  builder, rendered into `#status`, until Task 9.
- Produces: all DOM ids listed in "DOM ids" above; `requireElement<T extends HTMLElement>(id: string): T` in `src/dom.ts`.

- [ ] **Step 1: Font.** `npm i @fontsource-variable/plus-jakarta-sans`. Import only the Latin variable CSS in
  `main.ts` (check the package folder for a latin-only `*.css`; fall back to `index.css` if none exists).
  `font-family: "Plus Jakarta Sans Variable", system-ui, sans-serif`.
- [ ] **Step 2: Markup** (`index.html`) per spec layout A: header (inline logo SVG with `aria-hidden`, wordmark
  `<h1>` Quick<span>R</span>, pill tag); left column title + muted line, then cards Link (violet), Design, Colors +
  Logo (side by side ≥ 760 px), Advanced (`<details>`, closed); right column sticky: dark preview card
  (`preview-tile`, `preview-empty`, `status`), format switch (two radios styled as a segmented pill), Copy, Download
  (black pill with white ↓ circle), `shortcut-hint` text `Ctrl+S to download` (`⌘S` on Apple platforms is
  left to the builder). Favicon: `<link rel="icon" href="data:image/svg+xml,...">` with the logo SVG URL-encoded,
  replacing `data:,`. Each card label gets a small inline SVG icon (link, palette, image, gear) in a round
  light-grey chip, `aria-hidden`. Keep every form control labelled (visible label or `aria-label`).
- [ ] **Step 3: Styles** (`style.css`): replace everything. CSS vars for every color in Global Constraints; cards
  radius ~20 px, flat; pill buttons; focus ring rules; ≤ 760 px: single column, preview first, export controls in a
  bar `position: fixed; bottom: 0` with page bottom padding equal to its height. Delete all neumorphic vars/classes.
- [ ] **Step 4: Wire single Download** in `main.ts`: move `requireElement` to `src/dom.ts`; remove
  `download-png`/`download-svg`, add `download` + format radios; `readSettingsFromControls` reads format;
  `populateControls` checks the stored format; `download()` uses `settings.format`. Download disabled when no valid
  code, or format is png and `exportSizePx` returns null. `#size-block` gets `hidden` when format is svg.
  `#advanced-summary` text `${sizePx} px · margin ${marginModules}` (svg: `margin ${marginModules}`).
  Message list renders into `#status` for now; preview mounts into `#preview-tile`.
- [ ] **Step 5: Verify.** `npm test && npm run build` — PASS. `npm run dev`, check in browser: new look matches
  the spec sketch; PNG/SVG switch toggles size block and downloads the right file type; reload keeps the format;
  tab through every control and see the violet ring; DevTools Network after load shows no requests while typing;
  width 375 px shows preview first and a bottom bar. `dist/index.html` contains `data:image/svg+xml`.
- [ ] **Step 6: Commit** `feat: card-based violet UI shell with single download`.

### Task 6: Copy image and Advanced reset

**Files:**
- Create: `src/clipboard.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `exportSizePx` (Task 2), `resetSettings` (Task 1), `minimumSizePx` (existing).
- Produces (`src/clipboard.ts`): `canCopyImage(): boolean` (`typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write !== undefined`);
  `copyPngBlob(blob: Blob): Promise<void>` (writes `new ClipboardItem({ 'image/png': blob })`).
- Produces (`main.ts` state): `copyError: string | null`, cleared on next successful copy or any settings change.

- [ ] **Step 1: Copy.** Hide `#copy` when `!canCopyImage()`. On click: flush pending render (like `download()`),
  size = `exportSizePx(settings.format, settings.sizePx, minimumSizePx(...))`; return if null; build a canvas
  `QRCodeStyling` at that size, `getRawData('png')`, `copyPngBlob`. Success → button text `Copied` for ~1.5 s
  (named constant), then back to `Copy`. Failure (null blob or rejected write) → `copyError =
  'Could not copy image. Use Download instead.'` and re-render. Copy enabled under the same rule as Download in png
  mode; in svg mode whenever a valid code exists.
- [ ] **Step 2: Reset.** `#reset-settings` click → `settings = resetSettings(settings)`, `saveSettings`,
  `populateControls()`, `render()`. URL field and logo untouched.
- [ ] **Step 3: Verify.** `npm test && npm run build` — PASS. In browser: Copy then paste into an image-accepting app
  (e.g. Paint/Slack) gives the code; SVG mode with custom size 64 and a long URL → Copy works; Reset with `http`
  selected keeps `http` and the URL, resets colors/preset/format/size/margin.
- [ ] **Step 4: Commit** `feat: copy image to clipboard and reset settings`.

### Task 7: Design thumbnails and color swatches

**Files:**
- Create: `src/ui/thumbnails.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `buildQrOptions` (existing), `COLOR_SWATCHES`, `SWATCH_BACKGROUND`, `matchingSwatch` (Task 2).
- Produces: `createDesignThumbnails(container: HTMLElement): { update(settings: QrSettings): void }` — for each
  `.thumb[data-preset]` keeps one `QRCodeStyling` (`svg` type, 48 px, sample data `https://example.com`, margin 0,
  no logo) and updates its preset style and current colors in `update`.

- [ ] **Step 1: Thumbnails.** Implement; call `update(settings)` from `render()` (re-render only when preset/colors
  changed is fine but not required).
- [ ] **Step 2: Swatches.** Build buttons into `#swatches` from `COLOR_SWATCHES` (`aria-label` = swatch name,
  `aria-pressed` = active via `matchingSwatch`). Click → foreground = swatch, background = `SWATCH_BACKGROUND`,
  transparent off, render. `#swap-colors` swaps the two picker values and renders (transparent flag unchanged).
- [ ] **Step 3: Verify.** `npm test && npm run build` — PASS. In browser: thumbnails show the four styles in the
  current colors; default page shows Black pressed; Violet click recolors preview; swap black/white shows the
  inverted warning.
- [ ] **Step 4: Commit** `feat: preset thumbnails and color swatches`.

### Task 8: Logo drop zone

**Files:**
- Create: `src/ui/dropZone.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: existing `loadLogo` path in `onLogoChange`.
- Produces: `setupLogoDrop(dropZone: HTMLElement, onFile: (file: File) => void): void` — `dragover`/`drop` on
  `document`: `preventDefault` only when the drag carries files; adds class `drag-active` to `dropZone` while
  files are dragged over the page (counter on `dragenter`/`dragleave` to avoid flicker); on drop passes the first
  file to `onFile`.

- [ ] **Step 1: Refactor** `onLogoChange` into `loadLogoFile(file: File): Promise<void>` used by both the file input
  and `setupLogoDrop`.
- [ ] **Step 2: Loaded state.** When a logo is set: hide `#logo-drop`, show `#logo-loaded` with `#logo-thumb.src` =
  data URL and `#logo-name` = file name; Remove restores the drop zone. Size slider lives in `#logo-loaded`.
- [ ] **Step 3: Verify.** `npm run build` — PASS. Browser: drop a PNG anywhere → logo applied; drop a PDF → logo
  error badge, previous logo kept; click the zone opens the picker; keyboard focus on the zone + Enter opens picker.
- [ ] **Step 4: Commit** `feat: logo drop zone`.

### Task 9: Status badges, preview tile, empty state

**Files:**
- Create: `src/ui/statusView.ts`
- Modify: `src/main.ts`, `src/style.css`

**Interfaces:**
- Consumes: `previewStatus`, `StatusInput`, `PreviewStatus` (Task 3).
- Produces: `renderStatus(list: HTMLUListElement, empty: HTMLElement, status: PreviewStatus): void` — badges as
  `<li class="badge badge-ok|badge-warning">` (warning badges prefixed with an inline ⚠ icon, `aria-hidden`);
  `empty` text set and shown when `emptyText !== null`, hidden otherwise.

- [ ] **Step 1: Replace** message building in `render()` with a `StatusInput` + `renderStatus`; delete
  `showMessages`, `CONTRAST_MESSAGES`, `HTTP_NOTE` from `main.ts`. `pngTooSmallMinimumPx` only in png mode.
- [ ] **Step 2: Preview tile.** Toggle `.transparent` on `#preview-tile` from settings; CSS draws a light
  checkerboard (`conic-gradient`, light greys) behind the code. Empty state: faint placeholder QR outline + text.
- [ ] **Step 3: Verify.** `npm test && npm run build` — PASS. Browser: clean code → `✓ Scannable`; light grey code →
  warning, no Scannable; transparent + black code is visible on the checkerboard; screen reader / DevTools
  accessibility tree shows the `status` live region updating.
- [ ] **Step 4: Commit** `feat: status badges and preview states`.

### Task 10: Keyboard shortcuts and README

**Files:**
- Modify: `src/main.ts`, `README.md`

**Interfaces:**
- Consumes: `isTextEntryTarget`, `isDownloadShortcut` (Task 4); `splitScheme` path via `onUrlInput`.

- [ ] **Step 1: Paste.** `document` `paste` listener: skip when `isTextEntryTarget(document.activeElement)`;
  otherwise take `clipboardData.getData('text')`, if non-empty put it into `#url`, run `onUrlInput()`, focus the URL
  field, `preventDefault`.
- [ ] **Step 2: Ctrl/Cmd+S.** `keydown` on `document`: when `isDownloadShortcut`, always `preventDefault`; call
  `download()` only if `#download` is enabled.
- [ ] **Step 3: README.** Update the first paragraph: single Download with PNG/SVG, Copy image, paste-anywhere and
  Ctrl+S shortcuts.
- [ ] **Step 4: Verify.** `npm test && npm run build` — PASS. Browser: with focus on body, Ctrl+V fills the URL
  (scheme split works); Ctrl+V inside the custom size box pastes normally; Ctrl+S downloads; Ctrl+S with empty URL
  does nothing and no save dialog. Scan a downloaded PNG, a downloaded SVG and a copied image with a phone.
- [ ] **Step 5: Commit** `feat: paste and save shortcuts`.

### Task 11: Run boolkanator

- [ ] Invoke `zibra-shared-skills:boolkanator` with "Run boolkanator". Scope pre-answered: branch diff
  `feat/ui-restyle` vs `origin/main` plus uncommitted changes; don't ask again. Show findings; apply fixes only after
  the user OKs them.

### Task 12: Sync with Linear

- [ ] Per the zibra-linear skill, section "Plan sync". If that skill is not installed, ask the user which Linear team
  and project to sync to and use the Linear MCP tools.
