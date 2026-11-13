/**
 * @file DOM skeleton of the widget (mount / show / hide / destroy).
 * @module ui/shell
 */
export interface ShellElements {
    root: HTMLElement;
    tips: HTMLElement;
    canvasWrap: HTMLElement;
    canvas: HTMLCanvasElement;
    toggle: HTMLElement | null;
}
/**
 * Owns every DOM node created by the widget.
 */
export declare class WidgetShell {
    private elements;
    private toggleEl;
    /**
     * Mount the widget skeleton (without the toggle button).
     */
    mount(): ShellElements;
    /**
     * Mount the toggle button used to bring the widget back after hiding.
     */
    mountToggle(onClick: () => void): HTMLElement;
    get(): ShellElements | null;
    /** Slide the widget in. */
    activate(): void;
    /**
     * Slide the widget out; when animated, keep it visible for the goodbye
     * message before setting display:none.
     */
    hide(animated?: boolean): void;
    show(): void;
    showToggle(): void;
    hideToggle(): void;
    destroy(): void;
}
