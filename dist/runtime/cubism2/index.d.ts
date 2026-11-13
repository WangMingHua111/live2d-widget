import { EventBus } from '../../core/event-bus.js';
import { IRuntime, ModelSetting, MotionPriority, RuntimeEvents } from '../types.js';
/**
 * Adapts the classic Cubism 2 stack (live2d.min.js global + LApp* classes)
 * to the unified runtime interface.
 */
export declare class Cubism2Runtime implements IRuntime {
    readonly version: 2;
    readonly events: EventBus<RuntimeEvents>;
    private readonly model;
    attach(canvas: HTMLCanvasElement): Promise<void>;
    loadModel(settingPath: string, setting: ModelSetting): Promise<void>;
    startMotion(group?: string, index?: number, priority?: MotionPriority): Promise<boolean>;
    private randomMotionGroup;
    setExpression(name?: string): Promise<void>;
    getMotionGroups(): string[];
    getExpressions(): string[];
    hitTest(name: string, x: number, y: number): boolean;
    private toViewCoords;
    setDrag(x: number, y: number): void;
    lookFront(): void;
    adjustScale(factor: number): void;
    snapshot(): string | null;
    releaseModel(): void;
    destroy(): void;
}
export default Cubism2Runtime;
