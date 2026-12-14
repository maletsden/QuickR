import QRCodeStyling from 'qr-code-styling';

import './style.css';
import { canCopyImage, copyPngBlob } from './clipboard';
import { contrastWarnings } from './contrast';
import { fileBaseName } from './fileName';
import { ACCEPTED_LOGO_TYPES, loadLogo } from './logo';
import { buildQrOptions, errorCorrectionFor, exportSizePx, minimumSizePx, tryModuleCount } from './qrOptions';
import { loadSettings, openStorage, resetSettings, saveSettings } from './settings';
import { isDownloadShortcut, isTextEntryTarget } from './shortcuts';
import { previewStatus } from './status';
import type { UrlState } from './status';
import { COLOR_SWATCHES, SWATCH_BACKGROUND, matchingSwatch } from './swatches';
import type { ColorSwatch } from './swatches';
import {
  LOGO_SIZE_DEFAULT,
  LOGO_SIZE_MAX,
  LOGO_SIZE_MIN,
  LOGO_SIZE_STEP,
  MARGIN_MODULES_MAX,
  MARGIN_MODULES_MIN,
  SIZE_PRESETS_PX,
  SIZE_PX_MAX,
  SIZE_PX_MIN,
} from './types';
import type { DownloadFormat, PresetId, QrInput, QrSettings, Scheme } from './types';
import { setupLogoDrop } from './ui/dropZone';
import { createStatusView } from './ui/statusView';
import { createDesignThumbnails } from './ui/thumbnails';
import { buildUrl, splitScheme, toQrData } from './url';

const PREVIEW_DEBOUNCE_MS = 150;
// At least twice the largest displayed preview width (.preview-tile in style.css), so the canvas stays sharp on
// high-DPI screens; a scaled SVG shows seams between modules.
const PREVIEW_RENDER_PX = 640;
const COPY_TEXT = 'Copy';
const COPIED_TEXT = 'Copied';
const COPIED_FEEDBACK_MS = 1500;
const COPY_ERROR = 'Could not copy image. Use Download instead.';
const APPLE_PLATFORM_PATTERN = /Mac|iPhone|iPad/;
const APPLE_SHORTCUT_HINT = '⌘S to download';

interface CodeResult
{
  urlState: UrlState;
  // Minimum PNG width when the chosen PNG size is too small; null otherwise.
  pngTooSmallMinimumPx: number | null;
}

function requireElement<T extends HTMLElement>(id: string): T
{
  const element = document.getElementById(id);
  if (element === null)
  {
    throw new Error(`QuickR: element #${id} is missing from index.html.`);
  }
  return element as T;
}

const schemeSelect = requireElement<HTMLSelectElement>('scheme');
const urlInput = requireElement<HTMLInputElement>('url');
const controlsForm = requireElement<HTMLFormElement>('controls');
const designOptions = requireElement<HTMLFieldSetElement>('design-options');
const swatchGroup = requireElement<HTMLDivElement>('swatches');
const swapColorsButton = requireElement<HTMLButtonElement>('swap-colors');
const foregroundInput = requireElement<HTMLInputElement>('foreground');
const backgroundInput = requireElement<HTMLInputElement>('background');
const transparentInput = requireElement<HTMLInputElement>('transparent');
const logoCard = requireElement<HTMLFieldSetElement>('logo-card');
const logoInput = requireElement<HTMLInputElement>('logo');
const logoDrop = requireElement<HTMLLabelElement>('logo-drop');
const logoLoaded = requireElement<HTMLDivElement>('logo-loaded');
const logoThumb = requireElement<HTMLImageElement>('logo-thumb');
const logoName = requireElement<HTMLSpanElement>('logo-name');
const logoRemoveButton = requireElement<HTMLButtonElement>('logo-remove');
const logoSizeInput = requireElement<HTMLInputElement>('logo-size');
const sizeBlock = requireElement<HTMLFieldSetElement>('size-block');
const advancedSummary = requireElement<HTMLSpanElement>('advanced-summary');
const marginInput = requireElement<HTMLInputElement>('margin');
const marginValue = requireElement<HTMLOutputElement>('margin-value');
const sizeChips = requireElement<HTMLDivElement>('size-chips');
const sizeCustomInput = requireElement<HTMLInputElement>('size-custom');
const resetButton = requireElement<HTMLButtonElement>('reset-settings');
const copyButton = requireElement<HTMLButtonElement>('copy');
const downloadButton = requireElement<HTMLButtonElement>('download');
const shortcutHint = requireElement<HTMLParagraphElement>('shortcut-hint');
const previewTile = requireElement<HTMLDivElement>('preview-tile');
const previewEmpty = requireElement<HTMLParagraphElement>('preview-empty');
const statusList = requireElement<HTMLUListElement>('status');

// Null when the browser blocks storage; settings are then not remembered.
const storage = openStorage();
let settings: QrSettings = loadSettings(storage);
let logoDataUrl: string | null = null;
let logoError: string | null = null;
// Bumped on every logo pick and removal, so a slow load that finishes late is dropped.
let logoLoadId = 0;
// Valid input of the last render; null while the URL is empty, invalid or too long.
let currentInput: QrInput | null = null;
// Pixel width of the exported file for currentInput; null when the chosen PNG size is too small or there is no code.
let currentExportPx: number | null = null;
// Result of the last code render, kept so the copy result can update the status without redrawing the code.
let lastCode: CodeResult = { urlState: 'empty', pngTooSmallMinimumPx: null };
// Shown until the next successful copy or render.
let copyError: string | null = null;
let preview: QRCodeStyling | null = null;
let renderTimer: number | undefined;
let copiedTimer: number | undefined;
const designThumbnails = createDesignThumbnails(designOptions);
const statusView = createStatusView(statusList, previewEmpty);

function presetRadios(): NodeListOf<HTMLInputElement>
{
  return controlsForm.querySelectorAll<HTMLInputElement>('input[name="preset"]');
}

function formatRadios(): NodeListOf<HTMLInputElement>
{
  return controlsForm.querySelectorAll<HTMLInputElement>('input[name="format"]');
}

function sizeRadios(): NodeListOf<HTMLInputElement>
{
  return sizeChips.querySelectorAll<HTMLInputElement>('input[name="size"]');
}

function createSizeChips(): void
{
  for (const sizePx of SIZE_PRESETS_PX)
  {
    const chip = document.createElement('label');
    chip.className = 'chip';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'size';
    radio.value = String(sizePx);
    const text = document.createElement('span');
    text.textContent = String(sizePx);
    chip.append(radio, text);
    sizeChips.append(chip);
  }
}

function createSwatches(): void
{
  for (const swatch of COLOR_SWATCHES)
  {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.style.background = swatch.foreground;
    button.setAttribute('aria-label', swatch.name);
    button.dataset.foreground = swatch.foreground;
    button.addEventListener('click', () => onSwatchClick(swatch));
    swatchGroup.append(button);
  }
}

function updateSwatches(): void
{
  const active = matchingSwatch(settings.foreground, settings.background, settings.transparentBackground);
  for (const button of swatchGroup.querySelectorAll<HTMLButtonElement>('.swatch'))
  {
    button.setAttribute('aria-pressed', String(button.dataset.foreground === active?.foreground));
  }
}

function applyBounds(): void
{
  logoInput.accept = ACCEPTED_LOGO_TYPES.join(',');
  logoSizeInput.min = String(LOGO_SIZE_MIN);
  logoSizeInput.max = String(LOGO_SIZE_MAX);
  logoSizeInput.step = String(LOGO_SIZE_STEP);
  logoSizeInput.value = String(LOGO_SIZE_DEFAULT);
  marginInput.min = String(MARGIN_MODULES_MIN);
  marginInput.max = String(MARGIN_MODULES_MAX);
  sizeCustomInput.min = String(SIZE_PX_MIN);
  sizeCustomInput.max = String(SIZE_PX_MAX);
}

function populateControls(): void
{
  schemeSelect.value = settings.scheme;
  for (const radio of presetRadios())
  {
    radio.checked = radio.value === settings.preset;
  }
  for (const radio of formatRadios())
  {
    radio.checked = radio.value === settings.format;
  }
  foregroundInput.value = settings.foreground;
  backgroundInput.value = settings.background;
  transparentInput.checked = settings.transparentBackground;
  marginInput.value = String(settings.marginModules);
  for (const radio of sizeRadios())
  {
    radio.checked = Number(radio.value) === settings.sizePx;
  }
  sizeCustomInput.value = String(settings.sizePx);
}

function readSizeFromControls(): number
{
  const checked = sizeChips.querySelector<HTMLInputElement>('input[name="size"]:checked');
  if (checked !== null)
  {
    return Number(checked.value);
  }
  const custom = Number(sizeCustomInput.value);
  if (!Number.isInteger(custom))
  {
    return settings.sizePx;
  }
  return Math.min(Math.max(custom, SIZE_PX_MIN), SIZE_PX_MAX);
}

function readSettingsFromControls(): QrSettings
{
  const checkedPreset = controlsForm.querySelector<HTMLInputElement>('input[name="preset"]:checked');
  const checkedFormat = controlsForm.querySelector<HTMLInputElement>('input[name="format"]:checked');
  return {
    preset: checkedPreset === null ? settings.preset : (checkedPreset.value as PresetId),
    foreground: foregroundInput.value,
    background: backgroundInput.value,
    transparentBackground: transparentInput.checked,
    marginModules: Number(marginInput.value),
    sizePx: readSizeFromControls(),
    scheme: schemeSelect.value as Scheme,
    format: checkedFormat === null ? settings.format : (checkedFormat.value as DownloadFormat),
  };
}

function updateAdvancedSummary(): void
{
  const marginText = `margin ${settings.marginModules}`;
  // SVG is vector, so its pixel size is not a choice the user makes.
  advancedSummary.textContent = settings.format === 'svg' ? marginText : `${settings.sizePx} px · ${marginText}`;
}

function clearPreview(): void
{
  currentInput = null;
  currentExportPx = null;
  previewTile.hidden = true;
  setExportEnabled(false);
}

function setExportEnabled(enabled: boolean): void
{
  downloadButton.disabled = !enabled;
  copyButton.disabled = !enabled;
}

function render(): void
{
  // A direct render replaces one still waiting in the debounce.
  window.clearTimeout(renderTimer);
  // The copy error described the previous image; any change makes it stale.
  copyError = null;
  settings = readSettingsFromControls();
  saveSettings(storage, settings);
  marginValue.textContent = `${settings.marginModules} modules`;
  backgroundInput.disabled = settings.transparentBackground;
  sizeBlock.hidden = settings.format === 'svg';
  updateAdvancedSummary();
  updateSwatches();
  designThumbnails.update(settings);

  lastCode = renderCode(logoDataUrl !== null);
  refreshStatus();
}

function refreshStatus(): void
{
  statusView.show(previewStatus({
    urlState: lastCode.urlState,
    hasLogo: logoDataUrl !== null,
    logoError,
    contrast: contrastWarnings(settings.foreground, settings.background, settings.transparentBackground),
    scheme: settings.scheme,
    pngTooSmallMinimumPx: lastCode.pngTooSmallMinimumPx,
    copyError,
  }));
}

// Draws the preview and updates the export state from the current settings and URL.
function renderCode(hasLogo: boolean): CodeResult
{
  if (urlInput.value.trim() === '')
  {
    clearPreview();
    return { urlState: 'empty', pngTooSmallMinimumPx: null };
  }

  const url = buildUrl(settings.scheme, urlInput.value);
  if (url === null)
  {
    clearPreview();
    return { urlState: 'invalid', pngTooSmallMinimumPx: null };
  }

  const data = toQrData(url);
  const moduleCount = tryModuleCount(data, errorCorrectionFor(hasLogo));
  if (moduleCount === null)
  {
    clearPreview();
    return { urlState: 'too-long', pngTooSmallMinimumPx: null };
  }

  currentInput = { data, settings, logoDataUrl, logoSize: Number(logoSizeInput.value), moduleCount };
  const options = buildQrOptions(currentInput, PREVIEW_RENDER_PX, 'canvas');
  if (preview === null)
  {
    preview = new QRCodeStyling(options);
    preview.append(previewTile);
  }
  else
  {
    preview.update(options);
  }
  previewTile.hidden = false;
  previewTile.classList.toggle('transparent', settings.transparentBackground);
  previewTile.classList.toggle('edge-to-edge', settings.marginModules === 0);

  const minimumPngSizePx = minimumSizePx(moduleCount, settings.marginModules);
  currentExportPx = exportSizePx(settings.format, settings.sizePx, minimumPngSizePx);
  // In SVG mode the copied PNG is raised to the minimum, so both buttons follow the same rule.
  setExportEnabled(currentExportPx !== null);
  return { urlState: 'ok', pngTooSmallMinimumPx: currentExportPx === null ? minimumPngSizePx : null };
}

function scheduleRender(): void
{
  window.clearTimeout(renderTimer);
  renderTimer = window.setTimeout(render, PREVIEW_DEBOUNCE_MS);
}

function onUrlInput(): void
{
  const { scheme, rest } = splitScheme(urlInput.value);
  if (scheme !== null)
  {
    schemeSelect.value = scheme;
    urlInput.value = rest;
  }
  scheduleRender();
}

function onLogoInputChange(): void
{
  const file = logoInput.files?.[0];
  // Clear the picker so choosing the same file again still fires `change`.
  logoInput.value = '';
  if (file === undefined)
  {
    return;
  }
  void loadLogoFile(file);
}

// Shows the loaded logo's thumbnail and name, or the empty drop zone when fileName is null.
function updateLogoCard(fileName: string | null): void
{
  logoDrop.hidden = fileName !== null;
  logoLoaded.hidden = fileName === null;
  logoName.textContent = fileName ?? '';
  if (logoDataUrl === null)
  {
    logoThumb.removeAttribute('src');
    return;
  }
  logoThumb.src = logoDataUrl;
}

async function loadLogoFile(file: File): Promise<void>
{
  logoLoadId++;
  const loadId = logoLoadId;
  const result = await loadLogo(file);
  if (loadId !== logoLoadId)
  {
    return;
  }
  if ('error' in result)
  {
    // Keep the previous logo, if any.
    logoError = result.error;
    render();
    return;
  }
  logoDataUrl = result.dataUrl;
  logoError = null;
  // The focused file input is about to be hidden; move focus to the control that replaces it.
  const dropZoneHadFocus = logoDrop.contains(document.activeElement);
  updateLogoCard(file.name);
  if (dropZoneHadFocus)
  {
    logoRemoveButton.focus();
  }
  render();
}

function onLogoRemove(): void
{
  logoLoadId++;
  logoDataUrl = null;
  logoError = null;
  updateLogoCard(null);
  // The focused Remove button is now hidden; keep keyboard focus in the logo card.
  logoInput.focus();
  render();
}

function onSizeChipChange(): void
{
  sizeCustomInput.value = String(readSizeFromControls());
  scheduleRender();
}

function onSizeCustomInput(): void
{
  // A typed size overrides the presets; re-check the chip when the value matches one.
  const custom = Number(sizeCustomInput.value);
  for (const radio of sizeRadios())
  {
    radio.checked = Number(radio.value) === custom;
  }
  scheduleRender();
}

function onSizeCustomChange(): void
{
  // Show the clamped value the download will use.
  sizeCustomInput.value = String(readSizeFromControls());
}

async function download(): Promise<void>
{
  // Apply a change still waiting in the debounce, so the file matches the controls.
  render();
  if (currentInput === null || currentExportPx === null)
  {
    return;
  }
  const format = currentInput.settings.format;
  const type = format === 'png' ? 'canvas' : 'svg';
  const code = new QRCodeStyling(buildQrOptions(currentInput, currentExportPx, type));
  await code.download({ name: fileBaseName(currentInput.data), extension: format });
}

async function rasterPng(code: QRCodeStyling): Promise<Blob>
{
  const data = await code.getRawData('png');
  // In the browser qr-code-styling returns a Blob; null means the canvas could not be encoded.
  if (!(data instanceof Blob))
  {
    throw new Error('QuickR: PNG could not be rendered for the clipboard.');
  }
  return data;
}

function showCopied(): void
{
  copyError = null;
  copyButton.textContent = COPIED_TEXT;
  window.clearTimeout(copiedTimer);
  copiedTimer = window.setTimeout(() =>
  {
    copyButton.textContent = COPY_TEXT;
  }, COPIED_FEEDBACK_MS);
  refreshStatus();
}

function showCopyFailed(): void
{
  // A failure after a quick earlier success must not leave 'Copied' on the button.
  window.clearTimeout(copiedTimer);
  copyButton.textContent = COPY_TEXT;
  copyError = COPY_ERROR;
  refreshStatus();
}

function copyImage(): void
{
  // Apply a change still waiting in the debounce, so the image matches the controls.
  render();
  if (currentInput === null || currentExportPx === null)
  {
    return;
  }
  // Clipboards take PNG everywhere, so Copy rasterizes even in SVG mode.
  const code = new QRCodeStyling(buildQrOptions(currentInput, currentExportPx, 'canvas'));
  copyPngBlob(rasterPng(code)).then(showCopied, showCopyFailed);
}

function onSwatchClick(swatch: ColorSwatch): void
{
  foregroundInput.value = swatch.foreground;
  backgroundInput.value = SWATCH_BACKGROUND;
  transparentInput.checked = false;
  render();
}

function onSwapColors(): void
{
  const foreground = foregroundInput.value;
  foregroundInput.value = backgroundInput.value;
  backgroundInput.value = foreground;
  render();
}

function onDocumentPaste(event: ClipboardEvent): void
{
  // Text fields keep their normal paste.
  if (isTextEntryTarget(document.activeElement))
  {
    return;
  }
  const text = event.clipboardData?.getData('text') ?? '';
  if (text.trim() === '')
  {
    return;
  }
  event.preventDefault();
  urlInput.value = text;
  urlInput.focus();
  onUrlInput();
}

function onDocumentKeyDown(event: KeyboardEvent): void
{
  if (!isDownloadShortcut(event))
  {
    return;
  }
  // Always suppress the browser's save-page dialog; download() itself skips when there is no valid code.
  event.preventDefault();
  // A held key repeats keydown; one press saves one file.
  if (event.repeat)
  {
    return;
  }
  void download();
}

function onReset(): void
{
  // URL and logo are content, not settings, so they stay.
  settings = resetSettings(settings);
  saveSettings(storage, settings);
  populateControls();
  render();
}

createSizeChips();
createSwatches();
applyBounds();
populateControls();
copyButton.hidden = !canCopyImage();
if (APPLE_PLATFORM_PATTERN.test(navigator.userAgent))
{
  shortcutHint.textContent = APPLE_SHORTCUT_HINT;
}

urlInput.addEventListener('input', onUrlInput);
controlsForm.addEventListener('input', (event) =>
{
  const target = event.target;
  // These controls have their own handlers that schedule the render.
  if (target === urlInput || target === sizeCustomInput || target === logoInput)
  {
    return;
  }
  if (target instanceof HTMLInputElement && target.name === 'size')
  {
    return;
  }
  // The format switch shows or hides the size block, so it renders at once instead of after the debounce.
  if (target instanceof HTMLInputElement && target.name === 'format')
  {
    render();
    return;
  }
  scheduleRender();
});
controlsForm.addEventListener('submit', (event) => event.preventDefault());
logoInput.addEventListener('change', onLogoInputChange);
setupLogoDrop(logoCard, (file) => void loadLogoFile(file));
logoRemoveButton.addEventListener('click', onLogoRemove);
for (const radio of sizeRadios())
{
  radio.addEventListener('change', onSizeChipChange);
}
sizeCustomInput.addEventListener('input', onSizeCustomInput);
sizeCustomInput.addEventListener('change', onSizeCustomChange);
copyButton.addEventListener('click', copyImage);
downloadButton.addEventListener('click', () => void download());
resetButton.addEventListener('click', onReset);
swapColorsButton.addEventListener('click', onSwapColors);
document.addEventListener('paste', onDocumentPaste);
document.addEventListener('keydown', onDocumentKeyDown);

render();
