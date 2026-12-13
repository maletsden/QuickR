import { isSameStatus } from '../status';
import type { PreviewStatus, StatusBadge } from '../status';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
// Triangle with an exclamation mark, drawn in a 24×24 box.
const WARNING_ICON_PATHS = ['M12 3 2 20h20L12 3z', 'M12 10v4', 'M12 17h.01'];

function warningIcon(): SVGSVGElement
{
  const icon = document.createElementNS(SVG_NAMESPACE, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.classList.add('badge-icon');
  for (const pathData of WARNING_ICON_PATHS)
  {
    const path = document.createElementNS(SVG_NAMESPACE, 'path');
    path.setAttribute('d', pathData);
    icon.append(path);
  }
  return icon;
}

function badgeItem(badge: StatusBadge): HTMLLIElement
{
  const item = document.createElement('li');
  item.className = `badge badge-${badge.tone}`;
  if (badge.tone === 'warning')
  {
    item.append(warningIcon());
  }
  item.append(badge.text);
  return item;
}

// The list and empty text sit inside one role="status" region, so screen readers announce their changes.
export function createStatusView(list: HTMLUListElement, empty: HTMLElement): { show(status: PreviewStatus): void }
{
  let shown: PreviewStatus | null = null;
  return {
    show(status: PreviewStatus): void
    {
      if (shown !== null && isSameStatus(shown, status))
      {
        return;
      }
      shown = status;
      list.replaceChildren(...status.badges.map(badgeItem));
      empty.hidden = status.emptyText === null;
      empty.textContent = status.emptyText ?? '';
    },
  };
}
