import { MessageBubble } from './message-bubble.js';
import { Tips } from '../domain/types.js';
/**
 * Registers all window-level listeners defined by the tips configuration.
 * Call `dispose()` to remove them.
 */
export declare class TipsController {
    private readonly tips;
    private readonly bubble;
    private readonly disposers;
    private idleTimer;
    private messageTimer;
    constructor(tips: Tips, bubble: MessageBubble);
    start(): void;
    /** Show the time/referrer based welcome message. */
    showWelcome(): void;
    /** Show the hitokoto-style message with source attribution. */
    showAttributed(message: string, template: string, from: string, creator: string): void;
    dispose(): void;
}
