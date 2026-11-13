import { default as LAppLive2DManager } from './LAppLive2DManager.js';
import { EventBus } from '../../core/event-bus.js';
import { RuntimeEvents } from '../types.js';
import { Live2DModelSetting } from './types.js';
/**
 * Drives one Cubism 2 model on a canvas: WebGL context, render loop,
 * pointer interaction and view matrices.
 */
declare class Cubism2Model {
    live2DMgr: LAppLive2DManager;
    isDrawStart: boolean;
    gl: WebGL2RenderingContext | null;
    canvas: HTMLCanvasElement | null;
    private events;
    private dragMgr;
    private viewMatrix;
    private projMatrix;
    private deviceToScreen;
    private oldLen;
    private _boundMouseEvent;
    private _boundTouchEvent;
    private _drawFrameId;
    constructor(events?: EventBus<RuntimeEvents> | null);
    private bindCanvasEvents;
    private unbindCanvasEvents;
    /**
     * Bind a canvas element, create the WebGL context and view matrices.
     * @param canvas - Target canvas.
     */
    attach(canvas: HTMLCanvasElement): Promise<void>;
    /**
     * Load a model from a setting JSON and start the render loop.
     * @param modelSettingPath - Setting JSON URL (base for relative paths).
     * @param modelSetting - Parsed setting JSON.
     */
    loadModel(modelSettingPath: string, modelSetting: Live2DModelSetting): Promise<void>;
    destroy(): void;
    startDraw(): void;
    stopDraw(): void;
    draw(): void;
    changeModel(modelSettingPath: string): Promise<void>;
    changeModelWithJSON(modelSettingPath: string, modelSetting: Live2DModelSetting): Promise<void>;
    modelScaling(scale: number): void;
    modelTurnHead(event: MouseEvent | Touch): void;
    followPointer(event: MouseEvent | Touch): void;
    lookFront(): void;
    /**
     * Set the normalized drag target directly (range [-1, 1]).
     * @param vx - Horizontal target.
     * @param vy - Vertical target.
     */
    setDragTarget(vx: number, vy: number): void;
    mouseEvent(e: MouseEvent | WheelEvent): void;
    touchEvent(e: TouchEvent): void;
    transformViewX(deviceX: number): number;
    transformViewY(deviceY: number): number;
    transformScreenX(deviceX: number): number;
    transformScreenY(deviceY: number): number;
}
export default Cubism2Model;
