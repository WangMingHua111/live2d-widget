/**
 * @file Dragging of the whole widget container.
 * @module ui/drag-controller
 */
/**
 * Makes the widget root draggable with the mouse, keeping it inside the
 * viewport. Replaces the former global `registerDrag` function with a
 * disposable controller.
 */
export declare class DragController {
    private readonly element;
    private readonly canvas;
    private winWidth;
    private winHeight;
    private readonly onMouseDown;
    private readonly onWindowResize;
    private onDocumentMouseMove;
    private onDocumentMouseUp;
    constructor(element: HTMLElement, canvas: HTMLElement);
    private handleMouseDown;
    destroy(): void;
}
