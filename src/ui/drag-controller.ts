/**
 * @file Dragging of the whole widget container.
 * @module ui/drag-controller
 */

/**
 * Makes the widget root draggable with the mouse, keeping it inside the
 * viewport. Replaces the former global `registerDrag` function with a
 * disposable controller.
 */
export class DragController {
  private winWidth = window.innerWidth;
  private winHeight = window.innerHeight;
  private readonly onMouseDown: (event: MouseEvent) => void;
  private readonly onWindowResize: () => void;
  private onDocumentMouseMove: ((event: MouseEvent) => void) | null = null;
  private onDocumentMouseUp: (() => void) | null = null;

  constructor(
    private readonly element: HTMLElement,
    private readonly canvas: HTMLElement
  ) {
    this.onMouseDown = (event: MouseEvent) => this.handleMouseDown(event);
    this.onWindowResize = () => {
      this.winWidth = window.innerWidth;
      this.winHeight = window.innerHeight;
    };
    element.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('resize', this.onWindowResize);
  }

  private handleMouseDown(event: MouseEvent): void {
    if (event.button === 2) return; // ignore right button
    if (event.target !== this.canvas) return;
    event.preventDefault();

    const imgWidth = this.element.offsetWidth;
    const imgHeight = this.element.offsetHeight;
    const offsetX = event.offsetX;
    const offsetY = event.offsetY;

    this.onDocumentMouseMove = (moveEvent: MouseEvent) => {
      let left = moveEvent.clientX - offsetX;
      let top = moveEvent.clientY - offsetY;
      if (top < 0) {
        top = 0;
      } else if (top >= this.winHeight - imgHeight) {
        top = this.winHeight - imgHeight;
      }
      if (left < 0) {
        left = 0;
      } else if (left >= this.winWidth - imgWidth) {
        left = this.winWidth - imgWidth;
      }
      this.element.style.top = `${top}px`;
      this.element.style.left = `${left}px`;
    };
    this.onDocumentMouseUp = () => {
      if (this.onDocumentMouseMove) {
        document.removeEventListener('mousemove', this.onDocumentMouseMove);
        this.onDocumentMouseMove = null;
      }
      if (this.onDocumentMouseUp) {
        document.removeEventListener('mouseup', this.onDocumentMouseUp);
        this.onDocumentMouseUp = null;
      }
    };
    document.addEventListener('mousemove', this.onDocumentMouseMove);
    document.addEventListener('mouseup', this.onDocumentMouseUp);
  }

  destroy(): void {
    this.element.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('resize', this.onWindowResize);
    this.onDocumentMouseUp?.();
  }
}
