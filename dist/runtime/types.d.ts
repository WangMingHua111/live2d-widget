import { EventBus } from '../core/event-bus.js';
/**
 * Raw model setting JSON (model.json for Cubism 2, model3.json for Cubism 3+).
 */
export type ModelSetting = Record<string, any>;
/**
 * Motion priority levels.
 */
export type MotionPriority = 'idle' | 'normal' | 'force';
/**
 * Numeric values of motion priorities, compatible with Live2D conventions.
 */
export declare const MOTION_PRIORITY: Record<MotionPriority, number>;
/**
 * Events emitted by every runtime implementation.
 */
export type RuntimeEvents = {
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
};
/**
 * Unified interface implemented by both the Cubism 2 and Cubism 5 runtimes.
 *
 * A runtime owns a WebGL context, the render loop, pointer interaction and
 * model-specific animation state for one canvas.
 */
export interface IRuntime {
    /** Cubism core version this runtime drives. */
    readonly version: 2 | 5;
    /** Events emitted by this runtime. */
    readonly events: EventBus<RuntimeEvents>;
    /**
     * Bind the runtime to a canvas and initialize the WebGL context.
     * @param canvas - Target canvas element.
     */
    attach(canvas: HTMLCanvasElement): Promise<void>;
    /**
     * Load (or replace) the current model.
     * @param settingPath - URL of the model setting JSON (used to resolve relative paths).
     * @param setting - Parsed model setting JSON.
     */
    loadModel(settingPath: string, setting: ModelSetting): Promise<void>;
    /**
     * Start a motion.
     * @param group - Motion group name (e.g. 'Idle', 'TapBody'). A random group is used when omitted.
     * @param index - Motion index inside the group. A random one is used when omitted.
     * @param priority - Motion priority (default 'normal').
     * @returns Whether the motion was accepted (not rejected by a higher priority motion).
     */
    startMotion(group?: string, index?: number, priority?: MotionPriority): Promise<boolean>;
    /**
     * Set an expression by name, or a random one when omitted.
     * @param name - Expression name.
     */
    setExpression(name?: string): Promise<void>;
    /**
     * List available motion group names.
     */
    getMotionGroups(): string[];
    /**
     * List available expression names.
     */
    getExpressions(): string[];
    /**
     * Hit test against a named hit area (case-insensitive, e.g. 'head' / 'Body').
     * @param name - Hit area name.
     * @param x - X coordinate in page (client) space.
     * @param y - Y coordinate in page (client) space.
     */
    hitTest(name: string, x: number, y: number): boolean;
    /**
     * Set the normalized drag target (face/eye following), range [-1, 1].
     */
    setDrag(x: number, y: number): void;
    /**
     * Reset the drag target so the model looks straight ahead.
     */
    lookFront(): void;
    /**
     * Multiply the current view scale.
     * @param factor - Scale factor (e.g. 1.1 to zoom in).
     */
    adjustScale(factor: number): void;
    /**
     * Export the current frame as a PNG data URL (null when unavailable).
     */
    snapshot(): string | null;
    /**
     * Release the current model and its GPU resources, keep the context alive.
     */
    releaseModel(): void;
    /**
     * Stop the render loop, unbind DOM listeners and release all resources.
     */
    destroy(): void;
}
