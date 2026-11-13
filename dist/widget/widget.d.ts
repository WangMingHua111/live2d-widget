import { EventBus } from '../core/event-bus.js';
import { StateStore } from '../core/state-store.js';
import { ModelInfo, WidgetConfig } from '../domain/types.js';
import { MotionPriority } from '../runtime/types.js';
import { MessageOptions } from '../ui/message-bubble.js';
import { WidgetShell } from '../ui/shell.js';
/** Events emitted by the widget. */
export type WidgetEvents = {
    /** The model body was tapped / clicked. */
    tapBody: undefined;
    /** The model head was tapped / clicked. */
    tapHead: undefined;
    /** The pointer hovers over the model body. */
    hoverBody: undefined;
    /** A motion finished playing. */
    motionFinished: {
        group?: string;
    };
    /** A new model was loaded. */
    modelChanged: {
        modelId: number;
        textureId: number;
        settingPath: string;
        version: 2 | 3;
    };
    /** A new texture (skin) was loaded. */
    textureChanged: {
        modelId: number;
        textureId: number;
        settingPath: string;
    };
    /** A message was shown in the bubble. */
    messageShown: {
        text: string;
    };
    /** The widget was hidden. */
    hidden: undefined;
    /** The widget was destroyed. */
    destroyed: undefined;
};
export interface ChangeOptions {
    /** Skip the built-in success/fail message. */
    silent?: boolean;
}
/**
 * Facade over shell, message bubble, model service and runtimes.
 * Create instances through `initWidget` (see widget/builder).
 */
export declare class Widget {
    private readonly config;
    private readonly shell;
    private readonly store;
    /** Widget-level event bus. */
    readonly events: EventBus<WidgetEvents>;
    private mounted;
    private destroyedFlag;
    private bubble;
    private tips;
    private tipsController;
    private modelService;
    private runtimeFactory;
    private dragController;
    private runtime;
    private runtimeVersion;
    private currentSettingPath;
    private loading;
    private runtimeDisposers;
    constructor(config: WidgetConfig, shell: WidgetShell, store: StateStore);
    /** Whether the widget DOM is mounted and a model can be shown. */
    get isMounted(): boolean;
    /** Whether the widget was destroyed. */
    get isDestroyed(): boolean;
    /** Internal: called by the toggle button. */
    onToggleClick(): Promise<void>;
    /**
     * Mount the DOM, load the tips configuration and the first model.
     * @internal
     */
    wake(): Promise<void>;
    /**
     * Subscribe to a widget event.
     * @param event - Event name (see WidgetEvents).
     * @param handler - Callback receiving the event payload.
     * @returns Unsubscribe function.
     */
    on<K extends keyof WidgetEvents>(event: K, handler: (payload: WidgetEvents[K]) => void): () => void;
    /**
     * Subscribe to a widget event once.
     */
    once<K extends keyof WidgetEvents>(event: K, handler: (payload: WidgetEvents[K]) => void): () => void;
    /**
     * Unsubscribe a widget event handler.
     */
    off<K extends keyof WidgetEvents>(event: K, handler: (payload: WidgetEvents[K]) => void): void;
    /**
     * Show a message in the bubble.
     * @param text - Message text or list of texts (randomly selected).
     */
    showMessage(text: string | string[], options?: MessageOptions): void;
    /**
     * Trigger a motion on the current model.
     * @param group - Motion group (e.g. 'TapBody'); random group when omitted.
     * @param index - Motion index in the group; random when omitted.
     * @param priority - 'idle' | 'normal' | 'force' (default 'normal').
     */
    motion(group?: string, index?: number, priority?: MotionPriority): Promise<boolean>;
    /**
     * Trigger an expression on the current model.
     * @param name - Expression name; random when omitted.
     */
    expression(name?: string): Promise<void>;
    /**
     * Switch the model by list id, or load a model setting URL directly.
     */
    setModel(idOrPath: number | string, options?: ChangeOptions): Promise<void>;
    /**
     * Switch to the next model in the list.
     */
    nextModel(options?: ChangeOptions): Promise<void>;
    /**
     * Switch the texture (skin) by id, or load a setting URL directly.
     */
    setTexture(idOrPath: number | string, options?: ChangeOptions): Promise<void>;
    /**
     * Switch to a random other texture (skin) of the current model.
     */
    randomTexture(options?: ChangeOptions): Promise<void>;
    /**
     * Snapshot of the current state for programmatic consumers.
     */
    getModelInfo(): ModelInfo;
    /**
     * Multiply the current view scale (e.g. 1.1 zoom in, 0.9 zoom out).
     */
    adjustScale(factor: number): void;
    /**
     * Set the normalized drag target (face following), range [-1, 1].
     */
    setDrag(x: number, y: number): void;
    /**
     * Reset the drag target so the model looks straight ahead.
     */
    lookFront(): void;
    /**
     * Hit test against a named hit area using page (client) coordinates.
     */
    hitTest(name: string, x: number, y: number): boolean;
    /**
     * Export the current frame as a PNG data URL.
     * Shows the built-in photo message unless `silent` is set.
     */
    photo(options?: ChangeOptions): string | null;
    /**
     * Hide the widget with the goodbye message and remember the quit time so
     * the toggle button restores it.
     */
    hide(options?: ChangeOptions): void;
    /**
     * Show the widget again after `hide()`.
     */
    show(): void;
    /**
     * Permanently disable the widget until localStorage is cleared.
     */
    disable(): void;
    /**
     * Tear everything down: stop runtimes, remove listeners and DOM nodes.
     */
    destroy(): void;
    /**
     * Whether the widget was recently quit and should stay dormant until the
     * toggle button is clicked.
     * @internal
     */
    static wasRecentlyQuit(store: StateStore): boolean;
    private showBuiltinMessage;
    private applyModel;
    private wireRuntimeEvents;
}
