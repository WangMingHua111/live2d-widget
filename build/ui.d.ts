export interface WidgetShell {
    root: HTMLDivElement;
    tips: HTMLDivElement;
    canvasHost: HTMLDivElement;
    show(): void;
    destroy(): void;
}
export declare function createShell(doc?: Document): WidgetShell;
