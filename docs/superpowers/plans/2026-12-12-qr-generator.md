# QuickR (QR Generator) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Single-page static site that turns a URL into a styled QR code with live preview and PNG/SVG download, hosted on GitHub Pages.

**Architecture:** Vite + TypeScript, no framework. Pure logic modules (URL, QR options, contrast, filename, settings) are unit-tested with Vitest; `main.ts` only wires DOM to them. Rendering/export via `qr-code-styling`; QR capacity and module count via `qrcode-generator` (its own dependency, imported directly). GitHub Actions builds `dist/` and publishes with `actions/deploy-pages`.

**Tech Stack:** Node 24 LTS, Vite (latest, `vanilla-ts` template), TypeScript strict, Vitest, `qr-code-styling` ^1.9, `qrcode-generator` ^1.4, PowerShell 7 for repo scripts.

**Spec:** `docs/superpowers/specs/2026-12-12-qr-generator-design.md`

## Global Constraints

- No network calls after page load; no analytics; URL and logo never leave the browser.
- Vite `base: './'` (works under `<user>.github.io/<repo>/`).
- Presets: Classic (square), Rounded, Dots, Classy — set dot + corner styles only; colors stay user-controlled.
- Scheme selector `https://` / `http://`, default `https`.
- Margin in QR modules 0–8, default 4.
- Size presets 256 / 512 / 1024 / 2048 px + custom (64–4096); default 1024.
- Error correction: `M` without logo, `H` with logo. No user-facing EC control.
- Logo size coefficient max 0.5 (linear) = 25% of code area.
- Filename `qr-<hostname>.<png|svg>`.
- `localStorage` keeps design, colors, transparent flag, margin, size, scheme. Never URL or logo.
- Zibra guidelines (`D:/SharedSkills/plugins/zibra-shared-skills/skills/boolkanator/guide.md`, `ci.md`, `powershell.md`): no magic numbers (named constants), no cryptic abbreviations, comments on own line explaining why, early-out style, always brace `if` bodies.

## Review Focus

1. **URL longer than QR capacity** (e.g. 3000-char tracking URL; capacity lower at EC `H` when logo added) → inline error "URL too long for a QR code", preview cleared, downloads disabled, no exception. Test in Task 2 (`fitsInQr`).
2. **Pasted URL with whitespace or uppercase scheme** (`"  HTTPS://Example.com/a "`) → selector `https`, field `Example.com/a`. Test in Task 1.
3. **Corrupt or stale `localStorage`** (invalid JSON, unknown preset id, margin 99) → silently fall back to defaults per field. Test in Task 4.
4. **Logo not an image or huge** (PDF, 30 MiB photo) → rejected with message, previous logo state unchanged. Test in Task 3 (`validateLogoFile`).
5. **Unusual hosts in filename** (`192.168.1.1:8080`, IDN `münchen.de`, `localhost`) → `qr-192.168.1.1.png`, `qr-xn--mnchen-3ya.de.png`, `qr-localhost.png`; never path separators or empty name. Test in Task 3.

---

## File Structure

| File | Responsibility |
|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore` | Tooling. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `preview`. |
| `index.html` | Static markup of the single screen. |
| `src/style.css` | Layout: controls left, preview right, stack under 720 px. |
| `src/types.ts` | `Scheme`, `PresetId`, `QrSettings`, `QrInput` types + `DEFAULT_SETTINGS`. |
| `src/url.ts` | Scheme split / URL build + validation. |
| `src/presets.ts` | Preset id → dot/corner styles. |
| `src/qrOptions.ts` | Capacity check, module count, margin px, `qr-code-styling` options. |
| `src/contrast.ts` | WCAG luminance/contrast, warnings. |
| `src/fileName.ts` | Download filename. |
| `src/logo.ts` | Logo file validation + read to data URL. |
| `src/settings.ts` | Load/save `QrSettings` in storage with per-field validation. |
| `src/main.ts` | DOM wiring, debounce, render preview, download. |
| `tests/*.test.ts` | Vitest unit tests, one per logic module. |
| `scripts/check-dont-submit.ps1` | Fails if any tracked file contains `DONT SUBMIT`. |
| `.github/workflows/deploy.yml` | Check + test + build + deploy to Pages. |
| `README.md` | What it is, `npm` commands, Pages setup note. |

---

### Task 1: Scaffold + URL handling

**Files:**
- Create: tooling files above, `index.html` (placeholder `<div id="app">`), `src/main.ts` (empty entry), `src/types.ts`, `src/url.ts`
- Test: `tests/url.test.ts`

**Interfaces:**
- Produces (`src/types.ts`): `type Scheme = 'https' | 'http'`
- Produces (`src/url.ts`):
  - `splitScheme(input: string): { scheme: Scheme | null; rest: string }` — trims; matches `^(https?)://` case-insensitively; `scheme` null when absent.
  - `buildUrl(scheme: Scheme, rest: string): string | null` — trims `rest`; returns `${scheme}://${rest}` if `new URL()` parses it and hostname is non-empty and contains no spaces; else `null`.

- [ ] **Step 1: Repo + scaffold.** `git init -b main`; commit existing `docs/` as "docs: add QR generator design and plan"; `git switch -c feature/qr-generator`. Run `npm create vite@latest . -- --template vanilla-ts`, delete template demo files (`counter.ts`, `typescript.svg`, demo CSS/markup), `npm i qr-code-styling qrcode-generator`, `npm i -D vitest`. Set `base: './'` and Vitest `environment: 'node'` in `vite.config.ts`. `.gitignore`: `node_modules/`, `dist/`, `.superpowers/` (local mockup server files).
- [ ] **Step 2: Write failing tests** in `tests/url.test.ts`:

```ts
expect(splitScheme('example.com/a')).toEqual({ scheme: null, rest: 'example.com/a' });
expect(splitScheme('http://example.com')).toEqual({ scheme: 'http', rest: 'example.com' });
expect(splitScheme('  HTTPS://Example.com/a ')).toEqual({ scheme: 'https', rest: 'Example.com/a' });
expect(splitScheme('ftp://x.com')).toEqual({ scheme: null, rest: 'ftp://x.com' });
expect(buildUrl('https', 'example.com/path?q=1#h')).toBe('https://example.com/path?q=1#h');
expect(buildUrl('http', ' 192.168.1.1:8080 ')).toBe('http://192.168.1.1:8080');
expect(buildUrl('https', '')).toBeNull();
expect(buildUrl('https', 'exa mple.com')).toBeNull();
expect(buildUrl('https', 'ftp://x.com')).toBeNull();
```

- [ ] **Step 3:** `npx vitest run tests/url.test.ts` → FAIL (module missing).
- [ ] **Step 4:** Implement `src/types.ts` (`Scheme` only for now) and `src/url.ts`. `ftp://x.com` as `rest` must yield `null` (resulting `https://ftp://x.com` has hostname `ftp` but path starting `//` — reject when `rest` contains `://`).
- [ ] **Step 5:** `npm test` → PASS; `npm run build` → succeeds.
- [ ] **Step 6:** Commit "feat: scaffold Vite TS project and URL handling".

### Task 2: Presets + QR options

**Files:**
- Create: `src/presets.ts`, `src/qrOptions.ts`; Modify: `src/types.ts`
- Test: `tests/qrOptions.test.ts`

**Interfaces:**
- Consumes: nothing beyond types.
- Produces (`src/types.ts`):

```ts
type PresetId = 'classic' | 'rounded' | 'dots' | 'classy';
interface QrSettings { preset: PresetId; foreground: string; background: string; transparentBackground: boolean;
                       marginModules: number; sizePx: number; scheme: Scheme; }
interface QrInput { data: string; settings: QrSettings; logoDataUrl: string | null; logoSize: number; }
const DEFAULT_SETTINGS: QrSettings = { preset: 'classic', foreground: '#000000', background: '#ffffff',
  transparentBackground: false, marginModules: 4, sizePx: 1024, scheme: 'https' };
```

  Plus exported constants: `MARGIN_MODULES_MIN = 0`, `MARGIN_MODULES_MAX = 8`, `SIZE_PX_MIN = 64`, `SIZE_PX_MAX = 4096`, `SIZE_PRESETS_PX = [256, 512, 1024, 2048]`, `LOGO_SIZE_MAX = 0.5`, `LOGO_SIZE_DEFAULT = 0.3`.
- Produces (`src/presets.ts`): `PRESET_IDS: readonly PresetId[]`, `presetStyles(id: PresetId): { dotsType: DotType; cornersSquareType: CornerSquareType; cornersDotType: CornerDotType }` (types from `qr-code-styling`). Mapping: classic → square/square/square; rounded → rounded/extra-rounded/dot; dots → dots/dot/dot; classy → classy-rounded/extra-rounded/square.
- Produces (`src/qrOptions.ts`):
  - `errorCorrectionFor(hasLogo: boolean): 'M' | 'H'`
  - `fitsInQr(data: string, errorCorrection: 'M' | 'H'): boolean` — `qrcode-generator` with type 0, `addData(data, 'Byte')`, `make()` in try/catch.
  - `moduleCount(data: string, errorCorrection: 'M' | 'H'): number` — same encoder, `getModuleCount()`; caller guarantees `fitsInQr`.
  - `marginPx(widthPx: number, modules: number, marginModules: number): number` = `Math.round(widthPx * marginModules / (modules + 2 * marginModules))` (library margin is inside `width`).
  - `buildQrOptions(input: QrInput, widthPx: number, type: 'canvas' | 'svg'): Options` — `data`, `width`/`height` = `widthPx`, `type`, `margin` via `marginPx`, `qrOptions.errorCorrectionLevel` via `errorCorrectionFor`, preset styles with `color = foreground` on dots and both corner types, `backgroundOptions.color` = `background` or `'rgba(0,0,0,0)'` when transparent, `image` = `logoDataUrl ?? undefined`, `imageOptions: { imageSize: Math.min(logoSize, LOGO_SIZE_MAX), hideBackgroundDots: true, margin: 0 }`.

- [ ] **Step 1: Write failing tests:**

```ts
expect(errorCorrectionFor(false)).toBe('M');
expect(errorCorrectionFor(true)).toBe('H');
expect(fitsInQr('https://example.com', 'M')).toBe(true);
expect(fitsInQr('https://example.com/' + 'a'.repeat(3000), 'M')).toBe(false);
// fits at M, not at H (H byte capacity v40 = 1273)
expect(fitsInQr('https://e.com/' + 'a'.repeat(1500), 'M')).toBe(true);
expect(fitsInQr('https://e.com/' + 'a'.repeat(1500), 'H')).toBe(false);
expect(moduleCount('https://example.com', 'M')).toBe(25);
expect(marginPx(1000, 25, 4)).toBe(121);
expect(marginPx(1000, 25, 0)).toBe(0);
const o = buildQrOptions({ data: 'https://x.com', settings: { ...DEFAULT_SETTINGS, preset: 'dots', transparentBackground: true },
                           logoDataUrl: 'data:image/png;base64,AA', logoSize: 0.9 }, 512, 'svg');
expect(o.qrOptions?.errorCorrectionLevel).toBe('H');
expect(o.imageOptions?.imageSize).toBe(0.5);
expect(o.dotsOptions?.type).toBe('dots');
expect(o.backgroundOptions?.color).toBe('rgba(0,0,0,0)');
expect(o.type).toBe('svg');
expect(PRESET_IDS.every(id => presetStyles(id).dotsType)).toBe(true);
```

- [ ] **Step 2:** `npx vitest run tests/qrOptions.test.ts` → FAIL.
- [ ] **Step 3:** Implement `src/types.ts` additions, `src/presets.ts`, `src/qrOptions.ts`. If `moduleCount('https://example.com','M')` is not 25 with `qrcode-generator`, fix the test value from actual output and note why (version 2-M holds 26 bytes → 25 modules expected).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit "feat: QR presets and option building".

### Task 3: Contrast, filename, logo

**Files:**
- Create: `src/contrast.ts`, `src/fileName.ts`, `src/logo.ts`
- Test: `tests/contrast.test.ts`, `tests/fileName.test.ts`, `tests/logo.test.ts`

**Interfaces:**
- Produces (`src/contrast.ts`):
  - `contrastRatio(foreground: string, background: string): number` — WCAG 2 relative luminance, `#rrggbb` input.
  - `contrastWarnings(foreground: string, background: string, transparentBackground: boolean): ContrastWarning[]`, `type ContrastWarning = 'low-contrast' | 'inverted'`. Transparent background is evaluated as `#ffffff`. `low-contrast` when ratio < `MIN_SCAN_CONTRAST_RATIO = 4`; `inverted` when foreground luminance > background luminance.
- Produces (`src/fileName.ts`): `fileName(url: string, extension: 'png' | 'svg'): string` — `qr-${new URL(url).hostname}.${extension}`; hostname chars outside `[a-z0-9.-]` replaced by `-`; fallback `qr.${extension}` on parse failure/empty host.
- Produces (`src/logo.ts`):
  - `LOGO_MAX_BYTES = 5 * 1024 * 1024` (5 MiB).
  - `validateLogoFile(file: { type: string; size: number }): string | null` — error message or null. Accepts `image/png`, `image/jpeg`, `image/svg+xml`, `image/webp`, `image/gif`.
  - `readLogo(file: File): Promise<string>` — FileReader → data URL (not unit-tested; browser API).

- [ ] **Step 1: Write failing tests:**

```ts
expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
expect(contrastWarnings('#000000', '#ffffff', false)).toEqual([]);
expect(contrastWarnings('#ffffff', '#000000', false)).toEqual(['inverted']);
expect(contrastWarnings('#cccccc', '#ffffff', false)).toEqual(['low-contrast']);
// transparent bg evaluated as white: white on white → low contrast, equal luminance → not inverted
expect(contrastWarnings('#ffffff', '#000000', true)).toEqual(['low-contrast']);
expect(fileName('https://example.com/a?b', 'png')).toBe('qr-example.com.png');
expect(fileName('http://192.168.1.1:8080/x', 'svg')).toBe('qr-192.168.1.1.svg');
expect(fileName('https://münchen.de', 'png')).toBe('qr-xn--mnchen-3ya.de.png');
expect(fileName('http://localhost', 'png')).toBe('qr-localhost.png');
expect(fileName('not a url', 'png')).toBe('qr.png');
expect(validateLogoFile({ type: 'image/png', size: 1000 })).toBeNull();
expect(validateLogoFile({ type: 'application/pdf', size: 1000 })).toMatch(/image/i);
expect(validateLogoFile({ type: 'image/jpeg', size: 30 * 1024 * 1024 })).toMatch(/5 MiB/);
```

- [ ] **Step 2:** `npx vitest run tests/contrast.test.ts tests/fileName.test.ts tests/logo.test.ts` → FAIL.
- [ ] **Step 3:** Implement the three modules. Error copy: `"Logo must be a PNG, JPEG, SVG, WebP or GIF image."`, `"Logo must be 5 MiB or smaller."`
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit "feat: contrast check, download filename, logo validation".

### Task 4: Settings persistence

**Files:**
- Create: `src/settings.ts`
- Test: `tests/settings.test.ts`

**Interfaces:**
- Consumes: `QrSettings`, `DEFAULT_SETTINGS`, bounds constants (Task 2), `PRESET_IDS`.
- Produces: `SETTINGS_STORAGE_KEY = 'qr-generator.settings'`; `loadSettings(storage: Pick<Storage, 'getItem'>): QrSettings`; `saveSettings(storage: Pick<Storage, 'setItem'>, settings: QrSettings): void`. Load validates each field independently (colors `^#[0-9a-f]{6}$`i, preset in `PRESET_IDS`, integers within bounds, scheme in `https|http`, boolean); invalid field → default. Any storage/JSON exception → `DEFAULT_SETTINGS`.

- [ ] **Step 1: Write failing tests** with an in-memory fake storage:

```ts
expect(loadSettings(fake({}))).toEqual(DEFAULT_SETTINGS);
expect(loadSettings(fake({ [SETTINGS_STORAGE_KEY]: '{not json' }))).toEqual(DEFAULT_SETTINGS);
expect(loadSettings(fake({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ preset: 'bogus', marginModules: 99, foreground: '#123456' }) })))
  .toEqual({ ...DEFAULT_SETTINGS, foreground: '#123456' });
const s = { ...DEFAULT_SETTINGS, preset: 'rounded' as const, sizePx: 2048, scheme: 'http' as const };
const store = fake({}); saveSettings(store, s); expect(loadSettings(store)).toEqual(s);
expect(() => loadSettings({ getItem: () => { throw new Error('denied'); } })).not.toThrow();
```

- [ ] **Step 2:** `npx vitest run tests/settings.test.ts` → FAIL.
- [ ] **Step 3:** Implement `src/settings.ts`. `saveSettings` swallows storage exceptions (private mode / quota) — persistence is a convenience.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit "feat: persist settings in localStorage".

### Task 5: UI

**Files:**
- Modify: `index.html`, `src/main.ts`, `src/style.css`

**Interfaces:**
- Consumes: everything from Tasks 1–4.

- [ ] **Step 1: Markup** in `index.html` matching the spec sketch: scheme `<select>` + URL `<input>`; preset radio group (4); fg/bg `<input type="color">`, transparent checkbox; logo file input + remove button + size range (0.1–0.5, step 0.05, default `LOGO_SIZE_DEFAULT`); margin range 0–8 with value label; size radios for `SIZE_PRESETS_PX` + custom number input (64–4096); Download PNG / Download SVG buttons; preview container; message area (`role="status"`) for URL/length/contrast/logo/http notes. `<title>QuickR</title>`; `<h1>` logo `Quick<span>R</span>`.
- [ ] **Step 2: Wiring** in `src/main.ts`:
  - On load: `loadSettings(localStorage)` → populate controls.
  - URL `input` event: run `splitScheme`; if scheme found, set selector and replace field value with `rest`.
  - Any change → debounce `PREVIEW_DEBOUNCE_MS = 150` → `render()`: `buildUrl`; null → clear preview, disable downloads, show "Enter a valid URL" (none if field empty); `!fitsInQr` → clear, disable, show "URL too long for a QR code" (+ " with a logo" when logo set); else render one `QRCodeStyling` instance with `buildQrOptions(input, PREVIEW_SIZE_PX = 320, 'svg')` via `update()`; show contrast warnings and http note; `saveSettings`.
  - Logo: `validateLogoFile` → message on error, keep previous state; else `readLogo` → re-render. Remove clears it.
  - Download: new `QRCodeStyling(buildQrOptions(input, settings.sizePx, ext === 'png' ? 'canvas' : 'svg'))`, `download({ name, extension })` with name from `fileName` without extension.
- [ ] **Step 3: Style** `src/style.css` per spec "Name and visual style" (Soft clay): colors as CSS custom properties (`--surface: #eceff3`, `--text: #1f2933`, `--muted: #7b8794`, `--accent-text: #0a7f74`, `--accent: #0fb5a6`, `--shadow-dark: #cfd4da`, `--shadow-light: #ffffff`); raised vs pressed-in shadows as spec lists; `:focus-visible` ring in `--accent` on every control; header logo `Quick<span>R</span>` + pill "runs in your browser". Layout: two-column grid, preview `max-width: 320px` square, stack below 720 px. Light theme only.
- [ ] **Step 4: Verify.** `npm run build` → succeeds, no TS errors. `npm run dev`, manually check in browser:
  - Typing `example.com` updates preview within ~150 ms; pasting `http://x.com` flips selector to http and shows the http note.
  - Each preset visibly differs; colors apply; transparent PNG has alpha (open in image viewer).
  - Logo PNG appears centered; PDF rejected with message.
  - Margin 0 vs 8 visibly changes border.
  - PNG at 2048 downloads as 2048×2048 named `qr-x.com.png`; SVG opens in browser.
  - 3000-char URL shows "URL too long" and disables downloads.
  - Reload keeps design/colors/size, not URL.
  - **Scan** downloaded PNG of each preset + logo variant with a phone camera.
  - DevTools Network: no requests after initial load.
- [ ] **Step 5:** Commit "feat: QR generator UI".

### Task 6: Deploy pipeline

**Files:**
- Create: `scripts/check-dont-submit.ps1` (executable bit), `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1: Script** `scripts/check-dont-submit.ps1` per `powershell.md`: `#!/usr/bin/env pwsh`, `git grep -n "DONT SUBMIT"` excluding the script itself; exit 1 listing hits, exit 0 otherwise. `git update-index --chmod=+x scripts/check-dont-submit.ps1`; verify `git ls-files -s` shows `100755`.
- [ ] **Step 2: Workflow** `.github/workflows/deploy.yml` per `ci.md`:
  - Triggers: `push` to `main`, `pull_request` (build + test only), `workflow_dispatch`.
  - `concurrency: { group: pages-${{ github.ref }}, cancel-in-progress: false }` (publishing must not be cut mid-deploy).
  - Job `checks` (`ubuntu-24.04`, `timeout-minutes: 10`, `permissions: contents: read`): checkout, `actions/setup-node` (node 24, npm cache), steps each `shell: pwsh`: Check DONT SUBMIT (`./scripts/check-dont-submit.ps1`), Install (`npm ci`), Test (`npm test`), Build (`npm run build`), `actions/upload-pages-artifact` with `path: dist` (only on `main`).
  - Job `deploy` (`needs: checks`, `if: github.ref == 'refs/heads/main'`, `timeout-minutes: 10`, `permissions: { pages: write, id-token: write }`, `environment: github-pages`): `actions/deploy-pages`.
  - Current major versions of all `actions/*`; timeout comment states sizing rationale.
- [ ] **Step 3: README** titled "QuickR": one-paragraph purpose, `npm ci` / `npm run dev` / `npm test` / `npm run build`, and "Settings → Pages → Source: GitHub Actions".
- [ ] **Step 4: Verify.** `pwsh ./scripts/check-dont-submit.ps1` → exit 0. `npm ci && npm test && npm run build` clean. `npm run preview` serves `dist/` with working page (relative asset paths). Workflow YAML validated by pushing to GitHub (user creates remote; no push without user OK).
- [ ] **Step 5:** Commit "ci: build and deploy to GitHub Pages".

### Task 7: Run boolkanator

- [ ] Invoke `zibra-shared-skills:boolkanator` with "Run boolkanator". Scope pre-answered: branch diff `feature/qr-generator` vs `main` (local; no remote yet — use `origin/main` if remote exists by then) plus uncommitted changes. Show findings; apply fixes only after user OKs.

### Task 8: Sync with Linear

- [ ] Per zibra-linear skill, section "Plan sync" (if skill not installed, ask user which Linear team/project to sync to, via Linear MCP).
