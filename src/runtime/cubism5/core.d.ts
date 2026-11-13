/**
 * @file Type declarations for the external Cubism Core (live2dcubismcore.min.js).
 *
 * The Core is loaded at runtime through the `cubism5Path` configuration and
 * exposes the global `Live2DCubismCore` namespace. It only provides moc3
 * parsing and raw model data; rendering and animation are implemented by this
 * runtime on top of it.
 * @module runtime/cubism5/core
 */

declare namespace Live2DCubismCore {
  /** Canvas information of a model. */
  interface CanvasInfo {
    CanvasWidth: number;
    CanvasHeight: number;
    CanvasOriginX: number;
    CanvasOriginY: number;
    PixelsPerUnit: number;
  }

  /** Model parameters. */
  interface Parameters {
    count: number;
    ids: string[];
    minimumValues: Float32Array;
    maximumValues: Float32Array;
    defaultValues: Float32Array;
    values: Float32Array;
    types: Int32Array;
    repeats: Int32Array;
    keyCounts: Int32Array;
    keyValues: Float32Array[];
  }

  /** Model parts. */
  interface Parts {
    count: number;
    ids: string[];
    opacities: Float32Array;
    parentIndices: Int32Array;
  }

  /** Model drawables (art meshes). */
  interface Drawables {
    count: number;
    ids: string[];
    constantFlags: Uint8Array;
    dynamicFlags: Uint8Array;
    textureIndices: Int32Array;
    drawOrders: Int32Array;
    /** Present on cores <= 5.1 (newer cores use Model.getRenderOrders()). */
    renderOrders?: Int32Array;
    opacities: Float32Array;
    maskCounts: Int32Array;
    masks: Int32Array[];
    vertexCounts: Int32Array;
    /** Interleaved x/y vertex positions in model units. */
    vertexPositions: Float32Array[];
    /** Interleaved u/v texture coordinates. */
    vertexUvs: Float32Array[];
    indexCounts: Int32Array;
    indices: Uint16Array[];
    multiplyColors: Float32Array;
    screenColors: Float32Array;
    parentPartIndices: Int32Array;
    resetDynamicFlags(): void;
  }

  /** A loaded moc. */
  class Moc {
    static fromArrayBuffer(buffer: ArrayBuffer): Moc | null;
    _release(): void;
    _ptr: number;
  }

  /** A model instance created from a moc. */
  class Model {
    static fromMoc(moc: Moc): Model | null;
    parameters: Parameters;
    parts: Parts;
    drawables: Drawables;
    canvasinfo: CanvasInfo;
    /** Only available on cores newer than 5.1. */
    getRenderOrders?(): Int32Array;
    update(): void;
    release(): void;
    _ptr: number;
  }

  /** Bit-field helpers for drawable flags. */
  class Utils {
    static hasBlendAdditiveBit(bitfield: number): boolean;
    static hasBlendMultiplicativeBit(bitfield: number): boolean;
    static hasIsDoubleSidedBit(bitfield: number): boolean;
    static hasIsInvertedMaskBit(bitfield: number): boolean;
    static hasIsVisibleBit(bitfield: number): boolean;
    static hasVisibilityDidChangeBit(bitfield: number): boolean;
    static hasOpacityDidChangeBit(bitfield: number): boolean;
    static hasDrawOrderDidChangeBit(bitfield: number): boolean;
    static hasRenderOrderDidChangeBit(bitfield: number): boolean;
    static hasVertexPositionsDidChangeBit(bitfield: number): boolean;
  }

  /** Core version utilities. */
  class Version {
    static csmGetVersion(): number;
    static csmGetLatestMocVersion(): number;
    static csmGetMocVersion(moc: Moc | ArrayBuffer, mocBytes?: ArrayBuffer): number;
  }
}
