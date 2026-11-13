import { Cubism5Model } from './model.js';
/**
 * Automatic eye blinking state machine, applied multiplicatively-free by
 * setting the blink parameter values directly (as the SDK does when no
 * motion is driving them).
 */
export declare class Cubism5EyeBlink {
    private readonly parameterIds;
    private blinkingState;
    private nextBlinkingTime;
    private stateStartTimeSeconds;
    private blinkingIntervalSeconds;
    private closingSeconds;
    private closedSeconds;
    private openingSeconds;
    private userTimeSeconds;
    constructor(parameterIds: string[]);
    updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void;
    private determineNextBlinkingTiming;
}
/**
 * Idle breathing: sinusoidal offsets added to angle/breath parameters,
 * using the SDK's default parameter set.
 */
export declare class Cubism5Breath {
    private currentTime;
    private breathParameters;
    static createDefault(): Cubism5Breath;
    updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void;
}
/**
 * Smoothly interpolated face direction target (acceleration-limited),
 * matching CubismTargetPoint.
 */
export declare class Cubism5TargetPoint {
    private faceTargetX;
    private faceTargetY;
    private faceX;
    private faceY;
    private faceVX;
    private faceVY;
    private lastTimeSeconds;
    private userTimeSeconds;
    set(x: number, y: number): void;
    getX(): number;
    getY(): number;
    update(deltaTimeSeconds: number): void;
}
/**
 * Applies drag (look) parameters: AngleX/Y/Z, BodyAngleX, EyeBallX/Y.
 */
export declare function applyLookParameters(model: Cubism5Model, dragX: number, dragY: number): void;
/**
 * Audio-driven lip sync. Plays motion sounds through an AudioContext with an
 * analyser node and exposes the current RMS level in [0, 1].
 */
export declare class Cubism5LipSync {
    private context;
    private analyser;
    private source;
    private dataArray;
    private currentUrl;
    volume: number;
    /**
     * Play a sound file; resolves when playback has started (or immediately
     * when the file cannot be played, keeping lip sync silent).
     */
    play(url: string): Promise<void>;
    stop(): void;
    /** Current RMS level in [0, 1]; 0 when nothing is playing. */
    getRms(): number;
    /** Add the current RMS value to all lip sync parameters. */
    apply(model: Cubism5Model, lipSyncParameterIds: string[]): void;
    release(): void;
}
