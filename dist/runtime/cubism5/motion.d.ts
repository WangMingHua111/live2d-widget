import { Cubism5Model } from './model.js';
/** A parsed motion3.json asset. */
export declare class CubismMotion {
    fadeInSeconds: number;
    fadeOutSeconds: number;
    weight: number;
    offsetSeconds: number;
    isLoop: boolean;
    isLoopFadeIn: boolean;
    private data;
    private areBeziersRestricted;
    private modelCurveIdEyeBlink;
    private modelCurveIdLipSync;
    private modelCurveIdOpacity;
    private eyeBlinkParameterIds;
    private lipSyncParameterIds;
    static load(url: string): Promise<CubismMotion | null>;
    setEffectIds(eyeBlinkIds: string[], lipSyncIds: string[]): void;
    getDuration(): number;
    private parse;
    private evaluateCurve;
    /**
     * Apply this motion to the model at the given time.
     * @param model - Target model.
     * @param userTimeSeconds - Accumulated time in seconds.
     * @param entry - Queue entry tracking start/end times.
     * @returns true while the motion still drives parameters.
     */
    apply(model: Cubism5Model, userTimeSeconds: number, entry: MotionQueueEntry, fadeWeight: number): void;
}
export declare class MotionQueueEntry {
    readonly motion: CubismMotion | CubismExpression;
    available: boolean;
    finished: boolean;
    started: boolean;
    startTime: number;
    fadeInStartTime: number;
    endTime: number;
    fadeOutSeconds: number;
    isTriggeredFadeOut: boolean;
    constructor(motion: CubismMotion | CubismExpression);
    startFadeOut(fadeOutSeconds: number, userTimeSeconds: number): void;
}
/**
 * Base motion queue: manages a list of entries with fade transitions.
 */
export declare class MotionQueueManager {
    protected motions: MotionQueueEntry[];
    protected userTimeSeconds: number;
    isFinished(): boolean;
    stopAllMotions(): void;
    protected setupEntry(entry: MotionQueueEntry, userTimeSeconds: number, motion: CubismMotion): void;
    protected updateFadeWeight(entry: MotionQueueEntry, userTimeSeconds: number, motion: CubismMotion): number;
}
/**
 * Priority-aware motion manager (idle=1 < normal=2 < force=3).
 */
export declare class CubismMotionManager extends MotionQueueManager {
    currentPriority: number;
    reservePriority: number;
    reserveMotion(priority: number): boolean;
    startMotionPriority(motion: CubismMotion, priority: number): MotionQueueEntry;
    /**
     * Advance motions and apply them to the model.
     * @returns true when at least one motion updated parameters.
     */
    updateMotion(model: Cubism5Model, deltaTimeSeconds: number, onFinished?: () => void): boolean;
}
export declare const enum ExpressionBlendType {
    Additive = 0,
    Multiply = 1,
    Overwrite = 2
}
interface ExpressionParameter {
    parameterId: string;
    blendType: ExpressionBlendType;
    value: number;
}
/** A parsed exp3.json expression. */
export declare class CubismExpression {
    fadeInSeconds: number;
    fadeOutSeconds: number;
    readonly parameters: ExpressionParameter[];
    static load(url: string): Promise<CubismExpression | null>;
}
/**
 * Expression manager applying accumulated additive / multiply / overwrite
 * values, matching CubismExpressionMotionManager behaviour.
 */
export declare class CubismExpressionManager extends MotionQueueManager {
    private expressionParameterValues;
    private fadeWeights;
    /** Used by startMotion path for entries created from expressions. */
    startExpression(expression: CubismExpression): MotionQueueEntry;
    updateMotion(model: Cubism5Model, deltaTimeSeconds: number): boolean;
    private calculateExpressionParameters;
    private calculateValue;
}
export {};
