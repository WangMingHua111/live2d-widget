import { ModelMatrix } from './math.js';
/**
 * Wraps a `Live2DCubismCore.Model` with parameter index caching, weighted
 * parameter updates, save/load of parameter state and drawable accessors.
 */
export declare class Cubism5Model {
    /** The raw core model. */
    readonly coreModel: Live2DCubismCore.Model;
    private readonly moc;
    private readonly parameterIndices;
    private readonly partIndices;
    private readonly drawableIndices;
    private readonly parameterValues;
    private savedParameters;
    /** Model opacity (0..1), driven by Model/Opacity motion curves. */
    modelOpacity: number;
    constructor(moc: Live2DCubismCore.Moc, coreModel: Live2DCubismCore.Model);
    static create(mocBuffer: ArrayBuffer): Cubism5Model | null;
    release(): void;
    getParameterCount(): number;
    getParameterIndex(id: string): number;
    getParameterValue(index: number): number;
    getParameterValueById(id: string): number;
    getParameterMinimum(index: number): number;
    getParameterMaximum(index: number): number;
    /**
     * Set a parameter with an optional blend weight; the value is clamped to
     * the parameter range (or wrapped when the parameter repeats).
     */
    setParameterValue(index: number, value: number, weight?: number): void;
    setParameterValueById(id: string, value: number, weight?: number): void;
    addParameterValue(index: number, value: number, weight?: number): void;
    addParameterValueById(id: string, value: number, weight?: number): void;
    multiplyParameterValue(index: number, value: number, weight?: number): void;
    multiplyParameterValueById(id: string, value: number, weight?: number): void;
    saveParameters(): void;
    loadParameters(): void;
    getPartIndex(id: string): number;
    getPartOpacity(index: number): number;
    setPartOpacity(index: number, value: number): void;
    getDrawableCount(): number;
    getDrawableIndex(id: string): number;
    getDrawableVertices(index: number): Float32Array;
    getDrawableVertexUvs(index: number): Float32Array;
    getDrawableVertexIndices(index: number): Uint16Array;
    getDrawableVertexIndexCount(index: number): number;
    getDrawableVertexCount(index: number): number;
    getDrawableOpacity(index: number): number;
    getDrawableTextureIndex(index: number): number;
    /**
     * Render orders per drawable. Newer cores expose Model.getRenderOrders();
     * older ones (<= 5.1) only provide drawables.renderOrders.
     */
    getDrawableRenderOrders(): Int32Array;
    getDrawableDynamicFlags(): Uint8Array;
    getDrawableConstantFlags(): Uint8Array;
    getDrawableMasks(): Int32Array[];
    getDrawableMaskCounts(): Int32Array;
    getDrawableMultiplyColor(index: number): {
        r: number;
        g: number;
        b: number;
        a: number;
    };
    getDrawableScreenColor(index: number): {
        r: number;
        g: number;
        b: number;
        a: number;
    };
    isDrawableVisible(index: number): boolean;
    isDrawableInvertedMask(index: number): boolean;
    isDrawableDoubleSided(index: number): boolean;
    isDrawableAdditiveBlend(index: number): boolean;
    isDrawableMultiplicativeBlend(index: number): boolean;
    getPixelsPerUnit(): number;
    getCanvasWidth(): number;
    getCanvasHeight(): number;
    createModelMatrix(): ModelMatrix;
    /** Advance the core model (recompute drawables from parameters). */
    update(): void;
}
