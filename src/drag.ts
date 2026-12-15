export interface DragOptions {
  handle: () => Element | null;
  window?: Window;
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), Math.max(max, 0));
}

export function registerDrag(
  element: HTMLElement,
  options: DragOptions,
): () => void {
  const win = options.window ?? window;
  let dragging = false;
  let moved = false;
  let offsetX = 0;
  let offsetY = 0;

  const applyPosition = (left: number, top: number) => {
    const width = element.offsetWidth || element.getBoundingClientRect().width;
    const height = element.offsetHeight || element.getBoundingClientRect().height;
    const clampedLeft = clamp(left, win.innerWidth - width);
    const clampedTop = clamp(top, win.innerHeight - height);
    element.style.left = `${clampedLeft}px`;
    element.style.top = `${clampedTop}px`;
    element.style.right = 'auto';
    element.style.bottom = 'auto';
    moved = true;
  };

  const onPointerDown = (event: MouseEvent) => {
    if (event.button !== 0 || (event as PointerEvent).isPrimary === false) return;
    const handle = options.handle();
    const target = event.target;
    if (!handle || !(target instanceof Node) || !handle.contains(target)) return;

    event.preventDefault();
    const rect = element.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    dragging = true;
    win.addEventListener('pointermove', onPointerMove);
    win.addEventListener('pointerup', stopDragging);
    win.addEventListener('pointercancel', stopDragging);
  };

  const onPointerMove = (event: MouseEvent) => {
    if (!dragging) return;
    event.preventDefault();
    applyPosition(event.clientX - offsetX, event.clientY - offsetY);
  };

  const stopDragging = () => {
    dragging = false;
    win.removeEventListener('pointermove', onPointerMove);
    win.removeEventListener('pointerup', stopDragging);
    win.removeEventListener('pointercancel', stopDragging);
  };

  const onResize = () => {
    if (!moved) return;
    const rect = element.getBoundingClientRect();
    const left = parseFloat(element.style.left);
    const top = parseFloat(element.style.top);
    applyPosition(Number.isFinite(left) ? left : rect.left, Number.isFinite(top) ? top : rect.top);
  };

  element.addEventListener('pointerdown', onPointerDown);
  win.addEventListener('resize', onResize);

  return () => {
    stopDragging();
    element.removeEventListener('pointerdown', onPointerDown);
    win.removeEventListener('resize', onResize);
  };
}
