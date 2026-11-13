/**
 * @file Math utilities for the Cubism 5 runtime.
 *
 * Matrix semantics follow the Cubism conventions: column-major storage where
 * `transformX(src) = tr[0] * src + tr[12]`, and `multiplyByMatrix(m)` computes
 * `this = m * this`.
 * @module runtime/cubism5/math
 */

export const EPSILON = 0.00001;

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function range(value: number, min: number, max: number): number {
  return clamp(value, min, max);
}

/**
 * Sine easing used for motion/expression fades: 0.5 - 0.5 * cos(x * PI),
 * clamped to [0, 1].
 */
export function getEasingSine(value: number): number {
  if (value < 0.0) return 0.0;
  if (value > 1.0) return 1.0;
  return 0.5 - 0.5 * Math.cos(value * Math.PI);
}

export function degreesToRadian(degrees: number): number {
  return (degrees / 180.0) * Math.PI;
}

export function radianToDegrees(radian: number): number {
  return (radian * 180.0) / Math.PI;
}

export function directionToRadian(fromX: number, fromY: number, toX: number, toY: number): number {
  const q1 = Math.atan2(toY, toX);
  const q2 = Math.atan2(fromY, fromX);
  let ret = q1 - q2;
  while (ret < -Math.PI) ret += Math.PI * 2.0;
  while (ret > Math.PI) ret -= Math.PI * 2.0;
  return ret;
}

/** Converts a radian angle to a direction vector: (sin, cos). */
export function radianToDirection(totalAngle: number): { x: number; y: number } {
  return { x: Math.sin(totalAngle), y: Math.cos(totalAngle) };
}

export function cbrt(x: number): number {
  if (x === 0) return x;
  let cx = x;
  const isNegative = cx < 0;
  if (isNegative) cx = -cx;
  let ret: number;
  if (cx === Infinity) {
    ret = Infinity;
  } else {
    ret = Math.exp(Math.log(cx) / 3);
    ret = (cx / (ret * ret) + 2 * ret) / 3;
  }
  return isNegative ? -ret : ret;
}

function quadraticEquation(a: number, b: number, c: number): number {
  if (Math.abs(a) < EPSILON) {
    if (Math.abs(b) < EPSILON) return -c;
    return -c / b;
  }
  return -(b + Math.sqrt(b * b - 4.0 * a * c)) / (2.0 * a);
}

/**
 * Solves a cubic equation with Cardano's formula and returns the root
 * within [0, 1]; used to evaluate restricted Bezier motion segments.
 */
export function cardanoAlgorithmForBezier(a: number, b: number, c: number, d: number): number {
  if (Math.abs(a) < EPSILON) {
    return range(quadraticEquation(b, c, d), 0.0, 1.0);
  }

  const ba = b / a;
  const ca = c / a;
  const da = d / a;

  const p = (3.0 * ca - ba * ba) / 3.0;
  const p3 = p / 3.0;
  const q = (2.0 * ba * ba * ba - 9.0 * ba * ca + 27.0 * da) / 27.0;
  const q2 = q / 2.0;
  const discriminant = q2 * q2 + p3 * p3 * p3;

  const center = 0.5;
  const threshold = center + 0.01;

  if (discriminant < 0.0) {
    const mp3 = -p / 3.0;
    const mp33 = mp3 * mp3 * mp3;
    const r = Math.sqrt(mp33);
    const t = -q / (2.0 * r);
    const cosphi = range(t, -1.0, 1.0);
    const phi = Math.acos(cosphi);
    const crtr = cbrt(r);
    const t1 = 2.0 * crtr;

    const root1 = t1 * Math.cos(phi / 3.0) - ba / 3.0;
    if (Math.abs(root1 - center) < threshold) return range(root1, 0.0, 1.0);

    const root2 = t1 * Math.cos((phi + 2.0 * Math.PI) / 3.0) - ba / 3.0;
    if (Math.abs(root2 - center) < threshold) return range(root2, 0.0, 1.0);

    const root3 = t1 * Math.cos((phi + 4.0 * Math.PI) / 3.0) - ba / 3.0;
    return range(root3, 0.0, 1.0);
  }

  if (discriminant === 0.0) {
    let u1: number;
    if (q2 < 0.0) {
      u1 = cbrt(-q2);
    } else {
      u1 = -cbrt(q2);
    }

    const root1 = 2.0 * u1 - ba / 3.0;
    if (Math.abs(root1 - center) < threshold) return range(root1, 0.0, 1.0);

    const root2 = -u1 - ba / 3.0;
    return range(root2, 0.0, 1.0);
  }

  const sd = Math.sqrt(discriminant);
  const u1 = cbrt(sd - q2);
  const v1 = cbrt(sd + q2);
  const root1 = u1 - v1 - ba / 3.0;
  return range(root1, 0.0, 1.0);
}

/**
 * 4x4 matrix with Cubism conventions (column-major, 2D affine helpers).
 */
export class Matrix44 {
  public readonly tr = new Float32Array(16);

  constructor() {
    this.loadIdentity();
  }

  static multiply(a: Float32Array | number[], b: Float32Array | number[], dst: Float32Array): void {
    const c = new Float32Array(16);
    for (let i = 0; i < 4; ++i) {
      for (let j = 0; j < 4; ++j) {
        for (let k = 0; k < 4; ++k) {
          c[j + i * 4] += a[k + i * 4] * b[j + k * 4];
        }
      }
    }
    dst.set(c);
  }

  loadIdentity(): void {
    this.tr.fill(0);
    this.tr[0] = this.tr[5] = this.tr[10] = this.tr[15] = 1.0;
  }

  setMatrix(tr: Float32Array | number[]): void {
    for (let i = 0; i < 16; ++i) this.tr[i] = tr[i];
  }

  getArray(): Float32Array {
    return this.tr;
  }

  getScaleX(): number {
    return this.tr[0];
  }

  getScaleY(): number {
    return this.tr[5];
  }

  getTranslateX(): number {
    return this.tr[12];
  }

  getTranslateY(): number {
    return this.tr[13];
  }

  transformX(src: number): number {
    return this.tr[0] * src + this.tr[12];
  }

  transformY(src: number): number {
    return this.tr[5] * src + this.tr[13];
  }

  invertTransformX(src: number): number {
    return (src - this.tr[12]) / this.tr[0];
  }

  invertTransformY(src: number): number {
    return (src - this.tr[13]) / this.tr[5];
  }

  /** this = Translate(x, y) * this */
  translateRelative(x: number, y: number): void {
    const tr1 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]);
    Matrix44.multiply(tr1, this.tr, this.tr);
  }

  translate(x: number, y: number): void {
    this.tr[12] = x;
    this.tr[13] = y;
  }

  translateX(x: number): void {
    this.tr[12] = x;
  }

  translateY(y: number): void {
    this.tr[13] = y;
  }

  /** this = Scale(x, y) * this */
  scaleRelative(x: number, y: number): void {
    const tr1 = new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    Matrix44.multiply(tr1, this.tr, this.tr);
  }

  scale(x: number, y: number): void {
    this.tr[0] = x;
    this.tr[5] = y;
  }

  /** this = m * this (note: matches Cubism's confusing naming). */
  multiplyByMatrix(m: Matrix44): void {
    Matrix44.multiply(m.getArray(), this.tr, this.tr);
  }

  clone(): Matrix44 {
    const m = new Matrix44();
    m.setMatrix(this.tr);
    return m;
  }
}

/**
 * Model placement matrix built from the model canvas size and Layout section.
 */
export class ModelMatrix extends Matrix44 {
  private readonly _width: number;
  private readonly _height: number;

  constructor(w: number, h: number) {
    super();
    this._width = w;
    this._height = h;
    this.setHeight(2.0);
  }

  setWidth(w: number): void {
    const scaleX = w / this._width;
    this.scale(scaleX, scaleX);
  }

  setHeight(h: number): void {
    const scaleX = h / this._height;
    this.scale(scaleX, scaleX);
  }

  setPosition(x: number, y: number): void {
    this.translate(x, y);
  }

  setCenterPosition(x: number, y: number): void {
    this.centerX(x);
    this.centerY(y);
  }

  top(y: number): void {
    this.setY(y);
  }

  bottom(y: number): void {
    const h = this._height * this.getScaleY();
    this.translateY(y - h);
  }

  left(x: number): void {
    this.setX(x);
  }

  right(x: number): void {
    const w = this._width * this.getScaleX();
    this.translateX(x - w);
  }

  centerX(x: number): void {
    const w = this._width * this.getScaleX();
    this.translateX(x - w / 2.0);
  }

  centerY(y: number): void {
    const h = this._height * this.getScaleY();
    this.translateY(y - h / 2.0);
  }

  setX(x: number): void {
    this.translateX(x);
  }

  setY(y: number): void {
    this.translateY(y);
  }

  /**
   * Apply a model3.json `Layout` map. Width/height are applied first, then
   * positioning keys, matching CubismModelMatrix.setupFromLayout.
   */
  setupFromLayout(layout: Record<string, number> | undefined): void {
    if (!layout) return;
    if (layout.width !== undefined) this.setWidth(layout.width);
    if (layout.height !== undefined) this.setHeight(layout.height);

    if (layout.x !== undefined) this.setX(layout.x);
    if (layout.y !== undefined) this.setY(layout.y);
    if (layout.center_x !== undefined) this.centerX(layout.center_x);
    if (layout.center_y !== undefined) this.centerY(layout.center_y);
    if (layout.top !== undefined) this.top(layout.top);
    if (layout.bottom !== undefined) this.bottom(layout.bottom);
    if (layout.left !== undefined) this.left(layout.left);
    if (layout.right !== undefined) this.right(layout.right);
  }
}

/**
 * View matrix with scale limits, matching CubismViewMatrix behaviour used by
 * the widget (uniform scale around the origin).
 */
export class ViewMatrix extends Matrix44 {
  private maxScaleValue = Number.MAX_VALUE;
  private minScaleValue = 0.0;
  private screenLeft = 0;
  private screenRight = 0;
  private screenTop = 0;
  private screenBottom = 0;
  private maxLeft = 0;
  private maxRight = 0;
  private maxTop = 0;
  private maxBottom = 0;

  setMaxScale(v: number): void {
    this.maxScaleValue = v;
  }

  setMinScale(v: number): void {
    this.minScaleValue = v;
  }

  isMaxScale(): boolean {
    return this.getScaleX() >= this.maxScaleValue;
  }

  isMinScale(): boolean {
    return this.getScaleX() <= this.minScaleValue;
  }

  setScreenRect(left: number, right: number, bottom: number, top: number): void {
    this.screenLeft = left;
    this.screenRight = right;
    this.screenTop = top;
    this.screenBottom = bottom;
  }

  setMaxScreenRect(left: number, right: number, bottom: number, top: number): void {
    this.maxLeft = left;
    this.maxRight = right;
    this.maxTop = top;
    this.maxBottom = bottom;
  }

  adjustTranslate(shiftX: number, shiftY: number): void {
    if (this.tr[0] * this.maxLeft + (this.tr[12] + shiftX) > this.screenLeft) {
      shiftX = this.screenLeft - this.tr[0] * this.maxLeft - this.tr[12];
    }
    if (this.tr[0] * this.maxRight + (this.tr[12] + shiftX) < this.screenRight) {
      shiftX = this.screenRight - this.tr[0] * this.maxRight - this.tr[12];
    }
    if (this.tr[5] * this.maxTop + (this.tr[13] + shiftY) < this.screenTop) {
      shiftY = this.screenTop - this.tr[5] * this.maxTop - this.tr[13];
    }
    if (this.tr[5] * this.maxBottom + (this.tr[13] + shiftY) > this.screenBottom) {
      shiftY = this.screenBottom - this.tr[5] * this.maxBottom - this.tr[13];
    }
    const tr1 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, shiftX, shiftY, 0, 1]);
    Matrix44.multiply(tr1, this.tr, this.tr);
  }

  adjustScale(cx: number, cy: number, scaleFactor: number): void {
    const targetScale = scaleFactor * this.tr[0];
    let scale = scaleFactor;
    if (targetScale < this.minScaleValue) {
      if (this.tr[0] > 0) scale = this.minScaleValue / this.tr[0];
    } else if (targetScale > this.maxScaleValue) {
      if (this.tr[0] > 0) scale = this.maxScaleValue / this.tr[0];
    }
    const tr1 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cx, cy, 0, 1]);
    const tr2 = new Float32Array([scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const tr3 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -cx, -cy, 0, 1]);
    Matrix44.multiply(tr3, this.tr, this.tr);
    Matrix44.multiply(tr2, this.tr, this.tr);
    Matrix44.multiply(tr1, this.tr, this.tr);
  }
}
