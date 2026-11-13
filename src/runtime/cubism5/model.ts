/**
 * @file Model wrapper over the Cubism Core model instance.
 * @module runtime/cubism5/model
 */

import { clamp } from './math.js';
import { ModelMatrix } from './math.js';

/**
 * Wraps a `Live2DCubismCore.Model` with parameter index caching, weighted
 * parameter updates, save/load of parameter state and drawable accessors.
 */
export class Cubism5Model {
  /** The raw core model. */
  public readonly coreModel: Live2DCubismCore.Model;
  private readonly moc: Live2DCubismCore.Moc;

  private readonly parameterIndices = new Map<string, number>();
  private readonly partIndices = new Map<string, number>();
  private readonly drawableIndices = new Map<string, number>();

  private readonly parameterValues: Float32Array;
  private savedParameters: Float32Array;

  /** Model opacity (0..1), driven by Model/Opacity motion curves. */
  public modelOpacity = 1.0;

  constructor(moc: Live2DCubismCore.Moc, coreModel: Live2DCubismCore.Model) {
    this.moc = moc;
    this.coreModel = coreModel;
    this.parameterValues = coreModel.parameters.values;
    this.savedParameters = new Float32Array(coreModel.parameters.count);
    this.saveParameters();

    const { parameters, parts, drawables } = coreModel;
    for (let i = 0; i < parameters.count; ++i) {
      this.parameterIndices.set(parameters.ids[i], i);
    }
    for (let i = 0; i < parts.count; ++i) {
      this.partIndices.set(parts.ids[i], i);
    }
    for (let i = 0; i < drawables.count; ++i) {
      this.drawableIndices.set(drawables.ids[i], i);
    }
  }

  static create(mocBuffer: ArrayBuffer): Cubism5Model | null {
    const moc = Live2DCubismCore.Moc.fromArrayBuffer(mocBuffer);
    if (!moc) return null;
    const coreModel = Live2DCubismCore.Model.fromMoc(moc);
    if (!coreModel) {
      moc._release();
      return null;
    }
    return new Cubism5Model(moc, coreModel);
  }

  release(): void {
    this.coreModel.release();
    this.moc._release();
  }

  // ---------------------------------------------------------------- parameters

  getParameterCount(): number {
    return this.coreModel.parameters.count;
  }

  getParameterIndex(id: string): number {
    return this.parameterIndices.get(id) ?? -1;
  }

  getParameterValue(index: number): number {
    if (index < 0) return 0;
    return this.parameterValues[index];
  }

  getParameterValueById(id: string): number {
    return this.getParameterValue(this.getParameterIndex(id));
  }

  getParameterMinimum(index: number): number {
    return this.coreModel.parameters.minimumValues[index];
  }

  getParameterMaximum(index: number): number {
    return this.coreModel.parameters.maximumValues[index];
  }

  /**
   * Set a parameter with an optional blend weight; the value is clamped to
   * the parameter range (or wrapped when the parameter repeats).
   */
  setParameterValue(index: number, value: number, weight = 1.0): void {
    if (index < 0) return;
    const { minimumValues, maximumValues, repeats } = this.coreModel.parameters;
    if (repeats && repeats[index] !== 0) {
      const min = minimumValues[index];
      const max = maximumValues[index];
      const size = max - min;
      if (size > 0) {
        if (value > max) value = min + ((value - max) % size);
        else if (value < min) value = max - ((min - value) % size);
      }
    } else {
      value = clamp(value, minimumValues[index], maximumValues[index]);
    }
    this.parameterValues[index] =
      weight === 1 ? value : this.parameterValues[index] * (1 - weight) + value * weight;
  }

  setParameterValueById(id: string, value: number, weight = 1.0): void {
    this.setParameterValue(this.getParameterIndex(id), value, weight);
  }

  addParameterValue(index: number, value: number, weight = 1.0): void {
    if (index < 0) return;
    this.setParameterValue(index, this.getParameterValue(index) + value * weight);
  }

  addParameterValueById(id: string, value: number, weight = 1.0): void {
    this.addParameterValue(this.getParameterIndex(id), value, weight);
  }

  multiplyParameterValue(index: number, value: number, weight = 1.0): void {
    if (index < 0) return;
    this.setParameterValue(
      index,
      this.getParameterValue(index) * (1.0 + (value - 1.0) * weight)
    );
  }

  multiplyParameterValueById(id: string, value: number, weight = 1.0): void {
    this.multiplyParameterValue(this.getParameterIndex(id), value, weight);
  }

  saveParameters(): void {
    this.savedParameters = new Float32Array(this.parameterValues);
  }

  loadParameters(): void {
    const count = Math.min(this.savedParameters.length, this.parameterValues.length);
    for (let i = 0; i < count; ++i) {
      this.parameterValues[i] = this.savedParameters[i];
    }
  }

  // -------------------------------------------------------------------- parts

  getPartIndex(id: string): number {
    return this.partIndices.get(id) ?? -1;
  }

  getPartOpacity(index: number): number {
    if (index < 0) return 0;
    return this.coreModel.parts.opacities[index];
  }

  setPartOpacity(index: number, value: number): void {
    if (index < 0) return;
    this.coreModel.parts.opacities[index] = clamp(value, 0.0, 1.0);
  }

  // ---------------------------------------------------------------- drawables

  getDrawableCount(): number {
    return this.coreModel.drawables.count;
  }

  getDrawableIndex(id: string): number {
    return this.drawableIndices.get(id) ?? -1;
  }

  getDrawableVertices(index: number): Float32Array {
    return this.coreModel.drawables.vertexPositions[index];
  }

  getDrawableVertexUvs(index: number): Float32Array {
    return this.coreModel.drawables.vertexUvs[index];
  }

  getDrawableVertexIndices(index: number): Uint16Array {
    return this.coreModel.drawables.indices[index];
  }

  getDrawableVertexIndexCount(index: number): number {
    return this.coreModel.drawables.indexCounts[index];
  }

  getDrawableVertexCount(index: number): number {
    return this.coreModel.drawables.vertexCounts[index];
  }

  getDrawableOpacity(index: number): number {
    return this.coreModel.drawables.opacities[index];
  }

  getDrawableTextureIndex(index: number): number {
    return this.coreModel.drawables.textureIndices[index];
  }

  /**
   * Render orders per drawable. Newer cores expose Model.getRenderOrders();
   * older ones (<= 5.1) only provide drawables.renderOrders.
   */
  getDrawableRenderOrders(): Int32Array {
    const anyModel = this.coreModel as any;
    if (typeof anyModel.getRenderOrders === 'function') {
      return anyModel.getRenderOrders();
    }
    return this.coreModel.drawables.renderOrders as unknown as Int32Array;
  }

  getDrawableDynamicFlags(): Uint8Array {
    return this.coreModel.drawables.dynamicFlags;
  }

  getDrawableConstantFlags(): Uint8Array {
    return this.coreModel.drawables.constantFlags;
  }

  getDrawableMasks(): Int32Array[] {
    return this.coreModel.drawables.masks;
  }

  getDrawableMaskCounts(): Int32Array {
    return this.coreModel.drawables.maskCounts;
  }

  getDrawableMultiplyColor(index: number): { r: number; g: number; b: number; a: number } {
    const colors = this.coreModel.drawables.multiplyColors;
    if (!colors) return { r: 1, g: 1, b: 1, a: 1 };
    const i = index * 4;
    return { r: colors[i], g: colors[i + 1], b: colors[i + 2], a: colors[i + 3] };
  }

  getDrawableScreenColor(index: number): { r: number; g: number; b: number; a: number } {
    const colors = this.coreModel.drawables.screenColors;
    if (!colors) return { r: 0, g: 0, b: 0, a: 0 };
    const i = index * 4;
    return { r: colors[i], g: colors[i + 1], b: colors[i + 2], a: colors[i + 3] };
  }

  isDrawableVisible(index: number): boolean {
    return Live2DCubismCore.Utils.hasIsVisibleBit(this.coreModel.drawables.dynamicFlags[index]);
  }

  isDrawableInvertedMask(index: number): boolean {
    return Live2DCubismCore.Utils.hasIsInvertedMaskBit(this.coreModel.drawables.constantFlags[index]);
  }

  isDrawableDoubleSided(index: number): boolean {
    return Live2DCubismCore.Utils.hasIsDoubleSidedBit(this.coreModel.drawables.constantFlags[index]);
  }

  isDrawableAdditiveBlend(index: number): boolean {
    return Live2DCubismCore.Utils.hasBlendAdditiveBit(this.coreModel.drawables.constantFlags[index]);
  }

  isDrawableMultiplicativeBlend(index: number): boolean {
    return Live2DCubismCore.Utils.hasBlendMultiplicativeBit(this.coreModel.drawables.constantFlags[index]);
  }

  // ------------------------------------------------------------------- canvas

  getPixelsPerUnit(): number {
    return this.coreModel.canvasinfo.PixelsPerUnit;
  }

  getCanvasWidth(): number {
    return this.coreModel.canvasinfo.CanvasWidth / this.coreModel.canvasinfo.PixelsPerUnit;
  }

  getCanvasHeight(): number {
    return this.coreModel.canvasinfo.CanvasHeight / this.coreModel.canvasinfo.PixelsPerUnit;
  }

  createModelMatrix(): ModelMatrix {
    return new ModelMatrix(this.getCanvasWidth(), this.getCanvasHeight());
  }

  /** Advance the core model (recompute drawables from parameters). */
  update(): void {
    this.coreModel.update();
    this.coreModel.drawables.resetDynamicFlags();
  }
}
