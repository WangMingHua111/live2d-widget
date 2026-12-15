export declare const MESSAGE_PRIORITY: {
    readonly greeting: 10;
    readonly automatic: 9;
    readonly rule: 8;
    readonly page: 100;
};
export interface PresentMessageOptions {
    priority: number;
    duration?: number;
    html?: boolean;
}
export declare class MessagePresenter {
    private readonly tips;
    private timer;
    private currentPriority;
    constructor(tips: HTMLElement);
    show(text: string, options: PresentMessageOptions): boolean;
    clear(): void;
    destroy(): void;
    private clearTimer;
}
