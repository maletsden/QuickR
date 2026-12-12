import QRCodeStyling from 'qr-code-styling';

import './style.css';
import { contrastWarnings } from './contrast';
import type { ContrastWarning } from './contrast';
import { requireElement } from './dom';
import { fileBaseName } from './fileName';
import { ACCEPTED_LOGO_TYPES, loadLogo } from './logo';
import { buildQrOptions, errorCorrectionFor, exportSizePx, minimumSizePx, tryModuleCount } from './qrOptions';
import { loadSettings, openStorage, saveSettings } from './settings';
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
import type { DownloadExtension, PresetId, QrInput, QrSettings, Scheme } from './types';
import { buildUrl, splitScheme, toQrData } from './url';

const PREVIEW_DEBOUNCE_MS = 150;
// At least twice the largest displayed preview width (.preview-tile in style.css), so the canvas stays sharp on
// high-DPI screens; a scaled SVG shows seams between modules.
const PREVIEW_RENDER_PX = 640;
const EMPTY_TEXT = 'Paste a link to start';

const CONTRAST_MESSAGES: Record<ContrastWarning, string> = {
  'low-contrast': 'Low contrast between code and background. Some scanners may fail to read it.',
  inverted: 'Light code on a dark background. Some scanners cannot read inverted codes.',
};
const HTTP_NOTE = 'Some phones warn before opening http:// links.';

const schemeSelect = requireElement<HTMLSelectElement>('scheme');
const urlInput = requireElement<HTMLInputElement>('url');
const controlsForm = requireElement<HTMLFormElement>('controls');
const foregroundInput = requireElement<HTMLInputElement>('foreground');
const backgroundInput = requireElement<HTMLInputElement>('background');
const transparentInput = requireElement<HTMLInputElement>('transparent');
const logoInput = requireElement<HTMLInputElement>('logo');
const logoRemoveButton = requireElement<HTMLButtonElement>('logo-remove');
const logoSizeInput = requireElement<HTMLInputElement>('logo-size');
const sizeBlock = requireElement<HTMLFieldSetElement>('size-block');
const advancedSummary = requireElement<HTMLSpanElement>('advanced-summary');
const marginInput = requireElement<HTMLInputElement>('margin');
const marginValue = requireElement<HTMLOutputElement>('margin-value');
const sizeChips = requireElement<HTMLDivElement>('size-chips');
const sizeCustomInput = requireElement<HTMLInputElement>('size-custom');
const downloadButton = requireElement<HTMLButtonElement>('download');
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
let preview: QRCodeStyling | null = null;
let renderTimer: number | undefined;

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
    format: checkedFormat === null ? settings.format : (checkedFormat.value as DownloadExtension),
  };
}

function showMessages(messages: string[]): void
{
  statusList.replaceChildren(...messages.map((message) =>
  {
    const item = document.createElement('li');
    item.textContent = message;
    return item;
  }));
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
  previewEmpty.hidden = false;
  previewEmpty.textContent = EMPTY_TEXT;
  downloadButton.disabled = true;
}

function render(): void
{
  settings = readSettingsFromControls();
  saveSettings(storage, settings);
  marginValue.textContent = `${settings.marginModules} modules`;
  backgroundInput.disabled = settings.transparentBackground;
  sizeBlock.hidden = settings.format === 'svg';
  updateAdvancedSummary();

  const messages: string[] = [];
  if (logoError !== null)
  {
    messages.push(logoError);
  }

  if (urlInput.value.trim() === '')
  {
    clearPreview();
    showMessages(messages);
    return;
  }

  const url = buildUrl(settings.scheme, urlInput.value);
  if (url === null)
  {
    clearPreview();
    showMessages([...messages, 'Enter a valid URL.']);
    return;
  }

  const data = toQrData(url);
  const hasLogo = logoDataUrl !== null;
  const errorCorrection = errorCorrectionFor(hasLogo);
  const moduleCount = tryModuleCount(data, errorCorrection);
  if (moduleCount === null)
  {
    clearPreview();
    showMessages([...messages, hasLogo ? 'URL too long for a QR code with a logo.' : 'URL too long for a QR code.']);
    return;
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
  previewEmpty.hidden = true;

  const minimumPngSizePx = minimumSizePx(moduleCount, settings.marginModules);
  currentExportPx = exportSizePx(settings.format, settings.sizePx, minimumPngSizePx);
  downloadButton.disabled = currentExportPx === null;
  if (currentExportPx === null)
  {
    messages.push(`PNG size too small for this URL. Use at least ${minimumPngSizePx} px.`);
  }

  for (const warning of contrastWarnings(settings.foreground, settings.background, settings.transparentBackground))
  {
    messages.push(CONTRAST_MESSAGES[warning]);
  }
  if (settings.scheme === 'http')
  {
    messages.push(HTTP_NOTE);
  }
  showMessages(messages);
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

async function onLogoChange(): Promise<void>
{
  const file = logoInput.files?.[0];
  // Clear the picker so choosing the same file again still fires `change`.
  logoInput.value = '';
  if (file === undefined)
  {
    return;
  }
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
  logoRemoveButton.disabled = false;
  logoSizeInput.disabled = false;
  render();
}

function onLogoRemove(): void
{
  logoLoadId++;
  logoDataUrl = null;
  logoError = null;
  logoRemoveButton.disabled = true;
  logoSizeInput.disabled = true;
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
  window.clearTimeout(renderTimer);
  render();
  if (currentInput === null || currentExportPx === null)
  {
    return;
  }
  const extension = currentInput.settings.format;
  const type = extension === 'png' ? 'canvas' : 'svg';
  const code = new QRCodeStyling(buildQrOptions(currentInput, currentExportPx, type));
  await code.download({ name: fileBaseName(currentInput.data), extension });
}

createSizeChips();
applyBounds();
populateControls();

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
logoInput.addEventListener('change', () => void onLogoChange());
logoRemoveButton.addEventListener('click', onLogoRemove);
for (const radio of sizeRadios())
{
  radio.addEventListener('change', onSizeChipChange);
}
sizeCustomInput.addEventListener('input', onSizeCustomInput);
sizeCustomInput.addEventListener('change', onSizeCustomChange);
downloadButton.addEventListener('click', () => void download());

render();
