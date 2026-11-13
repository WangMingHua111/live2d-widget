/**
 * @file Math utilities for the Cubism 5 runtime.
 *
 * Matrix semantics follow the Cubism conventions: column-major storage where
 * `transformX(src) = tr[0] * src + tr[12]`, and `multiplyByMatrix(m)` computes
 * `this = m * this`.
 * @module runtime/cubism5/math
 */
export declare const EPSILON = 0.00001;
export declare function clamp(value: number, min: number, max: number): number;
export declare function range(value: number, min: number, max: number): number;
/**
 * Sine easing used for motion/expression fades: 0.5 - 0.5 * cos(x * PI),
 * clamped to [0, 1].
 */
export declare function getEasingSine(value: number): number;
export declare function degreesToRadian(degrees: number): number;
export declare function radianToDegrees(radian: number): number;
export declare function directionToRadian(fromX: number, fromY: number, toX: number, toY: number): number;
/** Converts a radian angle to a direction vector: (sin, cos). */
export declare function radianToDirection(totalAngle: number): {
    x: number;
    y: number;
};
export declare function cbrt(x: number): number;
/**
 * Solves a cubic equation with Cardano's formula and returns the root
 * within [0, 1]; used to evaluate restricted Bezier motion segments.
 */
export declare function cardanoAlgorithmForBezier(a: number, b: number, c: number, d: number): number;
/**
 * 4x4 matrix with Cubism conventions (column-major, 2D affine helpers).
 */
export declare class Matrix44 {
    readonly tr: Float32Array<ArrayBuffer>;
    constructor();
    static multiply(a: Float32Array | number[], b: Float32Array | number[], dst: Float32Array): void;
    loadIdentity(): void;
    setMatrix(tr: Float32Array | number[]): void;
    getArray(): Float32Array;
    getScaleX(): number;
    getScaleY(): number;
    getTranslateX(): number;
    getTranslateY(): number;
    transformX(src: number): number;
    transformY(src: number): number;
    invertTransformX(src: number): number;
    invertTransformY(src: number): number;
    /** this = Translate(x, y) * this */
    translateRelative(x: number, y: number): void;
    translate(x: number, y: number): void;
    translateX(x: number): void;
    translateY(y: number): void;
    /** this = Scale(x, y) * this */
    scaleRelative(x: number, y: number): void;
    scale(x: number, y: number): void;
    /** this = m * this (note: matches Cubism's confusing naming). */
    multiplyByMatrix(m: Matrix44): void;
    clone(): Matrix44;
}
/**
 * Model placement matrix built from the model canvas size and Layout section.
 */
export declare class ModelMatrix extends Matrix44 {
    private readonly _width;
    private readonly _height;
    constructor(w: number, h: number);
    setWidth(w: number): void;
    setHeight(h: number): void;
    setPosition(x: number, y: number): void;
    setCenterPosition(x: number, y: number): void;
    top(y: number): void;
    bottom(y: number): void;
    left(x: number): void;
    right(x: number): void;
    centerX(x: number): void;
    centerY(y: number): void;
    setX(x: number): void;
    setY(y: number): void;
    /**
     * Apply a model3.json `Layout` map. Width/height are applied first, then
     * positioning keys, matching CubismModelMatrix.setupFromLayout.
     */
    setupFromLayout(layout: Record<string, number> | undefined): void;
}
/**
 * View matrix with scale limits, matching CubismViewMatrix behaviour used by
 * the widget (uniform scale around the origin).
 */
export declare class ViewMatrix extends Matrix44 {
    private maxScaleValue;
    private minScaleValue;
    private screenLeft;
    private screenRight;
    private screenTop;
    private screenBottom;
    private maxLeft;
    private maxRight;
    private maxTop;
    private maxBottom;
    setMaxScale(v: number): void;
    setMinScale(v: number): void;
    isMaxScale(): boolean;
    isMinScale(): boolean;
    setScreenRect(left: number, right: number, bottom: number, top: number): void;
    setMaxScreenRect(left: number, right: number, bottom: number, top: number): void;
    adjustTranslate(shiftX: number, shiftY: number): void;
    adjustScale(cx: number, cy: number, scaleFactor: number): void;
}
