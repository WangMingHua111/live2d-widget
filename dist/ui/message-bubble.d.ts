/**
 * @file Speech bubble above the model (priority-aware message display).
 * @module ui/message-bubble
 */
export interface MessageOptions {
    /** Display duration in milliseconds (default 4000). */
    timeout?: number;
    /** Priority; higher priority messages override lower ones (default 8). */
    priority?: number;
    /** Whether a same-priority message may override the current one (default true). */
    override?: boolean;
    /** Show the message without the fade-in animation class. */
    silent?: boolean;
}
/**
 * Instance-scoped replacement of the former global `showMessage` function.
 */
export declare class MessageBubble {
    private readonly element;
    private readonly events?;
    private timer;
    private currentPriority;
    constructor(element: HTMLElement, events?: {
        emit(event: 'messageShown', payload: {
            text: string;
        }): void;
    });
    /**
     * Display a message when its priority allows it.
     * @param text - Message text or list of texts (randomly selected).
     */
    show(text: string | string[], options?: MessageOptions): void;
    /** Hide the current message immediately. */
    clear(): void;
}
/**
 * Build the welcome message based on time of day and referrer.
 */
export declare function welcomeMessage(time: {
    hour: string;
    text: string;
}[], welcomeTemplate?: string, referrerTemplate?: string): string;
/**
 * Replace $1..$n placeholders in a template.
 */
export declare function i18n(template: string, ...args: string[]): string;
