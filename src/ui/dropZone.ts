const DRAG_ACTIVE_CLASS = 'drag-active';
// DataTransfer type present when the drag holds files from the OS, not text or links from the page.
const FILES_TYPE = 'Files';

function carriesFiles(event: DragEvent): boolean
{
  return event.dataTransfer?.types.includes(FILES_TYPE) ?? false;
}

// Files dropped anywhere on the page load as the logo; other drags keep the browser's behavior.
// dropTarget is highlighted while files are dragged over the page.
export function setupLogoDrop(dropTarget: HTMLElement, onFile: (file: File) => void): void
{
  // dragenter/dragleave fire for every child element crossed, so count them to avoid flicker.
  let dragDepth = 0;

  function endDrag(): void
  {
    dragDepth = 0;
    dropTarget.classList.remove(DRAG_ACTIVE_CLASS);
  }

  document.addEventListener('dragenter', (event) =>
  {
    if (!carriesFiles(event))
    {
      return;
    }
    dragDepth++;
    dropTarget.classList.add(DRAG_ACTIVE_CLASS);
  });
  document.addEventListener('dragleave', (event) =>
  {
    if (!carriesFiles(event))
    {
      return;
    }
    dragDepth--;
    if (dragDepth <= 0)
    {
      endDrag();
    }
  });
  document.addEventListener('dragover', (event) =>
  {
    if (!carriesFiles(event))
    {
      return;
    }
    // Without this the browser opens the dropped file in the tab.
    event.preventDefault();
  });
  document.addEventListener('drop', (event) =>
  {
    if (!carriesFiles(event))
    {
      return;
    }
    event.preventDefault();
    endDrag();
    const file = event.dataTransfer?.files[0];
    if (file === undefined)
    {
      return;
    }
    onFile(file);
  });
}
