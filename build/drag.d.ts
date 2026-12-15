export interface DragOptions {
    handle: () => Element | null;
    window?: Window;
}
export declare function registerDrag(element: HTMLElement, options: DragOptions): () => void;
