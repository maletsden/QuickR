import QRCodeStyling from 'qr-code-styling';

import { buildQrOptions, errorCorrectionFor, tryModuleCount } from '../qrOptions';
import { isPresetId } from '../settings';
import { LOGO_SIZE_DEFAULT } from '../types';
import type { PresetId, QrSettings } from '../types';

const SAMPLE_DATA = 'https://example.com';
// Whole pixels per module keep the SVG free of seams; CSS scales the result to the thumbnail box.
const THUMBNAIL_PX_PER_MODULE = 4;

interface DesignThumbnails
{
  update(settings: QrSettings): void;
}

// Thumbnails show the sample code in the current colors, without logo or margin.
export function createDesignThumbnails(container: HTMLElement): DesignThumbnails
{
  const moduleCount = tryModuleCount(SAMPLE_DATA, errorCorrectionFor(false));
  if (moduleCount === null)
  {
    throw new Error('QuickR: thumbnail sample data does not fit in a QR code.');
  }
  const widthPx = moduleCount * THUMBNAIL_PX_PER_MODULE;
  const thumbnails: { preset: PresetId; code: QRCodeStyling | null; mount: HTMLElement }[] = [];
  for (const mount of container.querySelectorAll<HTMLElement>('.thumb[data-preset]'))
  {
    const preset = mount.dataset.preset;
    if (!isPresetId(preset))
    {
      throw new Error(`QuickR: unknown thumbnail preset "${preset}".`);
    }
    thumbnails.push({ preset, code: null, mount });
  }

  // Colors drawn last time; thumbnails only change with colors, so other settings skip the redraw.
  let drawnColorsKey = '';
  return {
    update(settings: QrSettings): void
    {
      const colorsKey = `${settings.foreground}|${settings.background}|${settings.transparentBackground}`;
      if (colorsKey === drawnColorsKey)
      {
        return;
      }
      drawnColorsKey = colorsKey;
      for (const thumbnail of thumbnails)
      {
        const input = {
          data: SAMPLE_DATA,
          settings: { ...settings, preset: thumbnail.preset, marginModules: 0 },
          logoDataUrl: null,
          logoSize: LOGO_SIZE_DEFAULT,
          moduleCount,
        };
        const options = buildQrOptions(input, widthPx, 'svg');
        if (thumbnail.code === null)
        {
          thumbnail.code = new QRCodeStyling(options);
          thumbnail.code.append(thumbnail.mount);
          continue;
        }
        thumbnail.code.update(options);
      }
    },
  };
}
