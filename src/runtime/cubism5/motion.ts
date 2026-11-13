/**
 * @file Motion and expression playback for the Cubism 5 runtime.
 *
 * Implements motion3.json curve evaluation (linear / bezier / stepped /
 * inverse-stepped segments), fade-in/out weighting with sine easing, a
 * priority-aware motion queue, and exp3.json expression blending
 * (Add / Multiply / Overwrite), following Cubism SDK semantics.
 * @module runtime/cubism5/motion
 */

import logger from '../../core/logger.js';
import { fetchArrayBuffer } from '../../core/resources.js';
import { cardanoAlgorithmForBezier, getEasingSine } from './math.js';
import type { Cubism5Model } from './model.js';

// ---------------------------------------------------------------- motion data

const enum SegmentType {
  Linear = 0,
  Bezier = 1,
  Stepped = 2,
  InverseStepped = 3,
}

const enum CurveTarget {
  Model = 0,
  Parameter = 1,
  PartOpacity = 2,
}

interface MotionPoint {
  time: number;
  value: number;
}

interface MotionSegment {
  type: SegmentType;
  basePointIndex: number;
}

interface MotionCurve {
  target: CurveTarget;
  id: string;
  baseSegmentIndex: number;
  segmentCount: number;
  fadeInTime: number;
  fadeOutTime: number;
}

interface MotionData {
  duration: number;
  loop: boolean;
  loopFadeIn: boolean;
  fps: number;
  curveCount: number;
  curves: MotionCurve[];
  segments: MotionSegment[];
  points: MotionPoint[];
}

function lerpPoint(a: MotionPoint, b: MotionPoint, t: number): MotionPoint {
  return {
    time: a.time + (b.time - a.time) * t,
    value: a.value + (b.value - a.value) * t,
  };
}

function linearEvaluate(points: MotionPoint[], offset: number, time: number): number {
  const p0 = points[offset];
  const p1 = points[offset + 1];
  let t = (time - p0.time) / (p1.time - p0.time);
  if (t < 0.0) t = 0.0;
  return p0.value + (p1.value - p0.value) * t;
}

function bezierEvaluate(points: MotionPoint[], offset: number, time: number, restricted: boolean): number {
  const p0 = points[offset];
  const p1 = points[offset + 1];
  const p2 = points[offset + 2];
  const p3 = points[offset + 3];

  let t: number;
  if (restricted) {
    // Simple parameterization when beziers are restricted.
    t = (time - p0.time) / (p3.time - p0.time);
    if (t < 0.0) t = 0.0;
  } else {
    const a = p3.time - 3.0 * p2.time + 3.0 * p1.time - p0.time;
    const b = 3.0 * p2.time - 6.0 * p1.time + 3.0 * p0.time;
    const c = 3.0 * p1.time - 3.0 * p0.time;
    const d = p0.time - time;
    t = cardanoAlgorithmForBezier(a, b, c, d);
  }

  const p01 = lerpPoint(p0, p1, t);
  const p12 = lerpPoint(p1, p2, t);
  const p23 = lerpPoint(p2, p3, t);
  const p012 = lerpPoint(p01, p12, t);
  const p123 = lerpPoint(p12, p23, t);
  return lerpPoint(p012, p123, t).value;
}

function steppedEvaluate(points: MotionPoint[], offset: number): number {
  return points[offset].value;
}

function inverseSteppedEvaluate(points: MotionPoint[], offset: number): number {
  return points[offset + 1].value;
}

/** A parsed motion3.json asset. */
export class CubismMotion {
  fadeInSeconds = 1.0;
  fadeOutSeconds = 1.0;
  weight = 1.0;
  offsetSeconds = 0.0;
  isLoop = false;
  isLoopFadeIn = true;

  private data!: MotionData;
  private areBeziersRestricted = false;
  private modelCurveIdEyeBlink = 'EyeBlink';
  private modelCurveIdLipSync = 'LipSync';
  private modelCurveIdOpacity = 'Opacity';

  private eyeBlinkParameterIds: string[] = [];
  private lipSyncParameterIds: string[] = [];

  static async load(url: string): Promise<CubismMotion | null> {
    try {
      const buffer = await fetchArrayBuffer(url);
      const text = new TextDecoder('utf-8').decode(buffer);
      const json = JSON.parse(text);
      const motion = new CubismMotion();
      motion.parse(json);
      return motion;
    } catch (err) {
      logger.error(`Failed to load motion ${url}`, err);
      return null;
    }
  }

  setEffectIds(eyeBlinkIds: string[], lipSyncIds: string[]): void {
    this.eyeBlinkParameterIds = eyeBlinkIds;
    this.lipSyncParameterIds = lipSyncIds;
  }

  getDuration(): number {
    return this.isLoop ? -1.0 : this.data.duration;
  }

  private parse(json: any): void {
    const meta = json.Meta ?? {};
    this.data = {
      duration: meta.Duration ?? 0,
      loop: !!meta.Loop,
      loopFadeIn: meta.LoopFadeIn !== false,
      fps: meta.Fps ?? 30,
      curveCount: meta.CurveCount ?? 0,
      curves: [],
      segments: [],
      points: [],
    };
    this.isLoop = this.data.loop;
    this.isLoopFadeIn = meta.LoopFadeIn !== false;
    this.areBeziersRestricted = !!meta.AreBeziersRestricted;

    this.fadeInSeconds =
      typeof meta.FadeInTime === 'number' ? (meta.FadeInTime < 0 ? 1.0 : meta.FadeInTime) : 1.0;
    this.fadeOutSeconds =
      typeof meta.FadeOutTime === 'number' ? (meta.FadeOutTime < 0 ? 1.0 : meta.FadeOutTime) : 1.0;

    const curvesJson = json.Curves ?? [];
    for (let i = 0; i < curvesJson.length; ++i) {
      const curveJson = curvesJson[i];
      let target: CurveTarget;
      if (curveJson.Target === 'Model') target = CurveTarget.Model;
      else if (curveJson.Target === 'Parameter') target = CurveTarget.Parameter;
      else if (curveJson.Target === 'PartOpacity') target = CurveTarget.PartOpacity;
      else continue;

      const curve: MotionCurve = {
        target,
        id: String(curveJson.Id),
        baseSegmentIndex: this.data.segments.length,
        segmentCount: 0,
        fadeInTime: typeof curveJson.FadeInTime === 'number' ? curveJson.FadeInTime : -1.0,
        fadeOutTime: typeof curveJson.FadeOutTime === 'number' ? curveJson.FadeOutTime : -1.0,
      };

      const segmentsJson: number[] = curveJson.Segments ?? [];
      curve.baseSegmentIndex = this.data.segments.length;
      let position = 0;
      // first point (time, value) has no segment type prefix
      if (segmentsJson.length >= 2) {
        this.data.points.push({ time: segmentsJson[0], value: segmentsJson[1] });
        position = 2;
      }
      while (position < segmentsJson.length) {
        const type = segmentsJson[position] as SegmentType;
        const segment: MotionSegment = {
          type,
          basePointIndex: this.data.points.length - 1,
        };
        switch (type) {
        case SegmentType.Linear:
          this.data.points.push({ time: segmentsJson[position + 1], value: segmentsJson[position + 2] });
          position += 3;
          break;
        case SegmentType.Bezier:
          this.data.points.push(
            { time: segmentsJson[position + 1], value: segmentsJson[position + 2] },
            { time: segmentsJson[position + 3], value: segmentsJson[position + 4] },
            { time: segmentsJson[position + 5], value: segmentsJson[position + 6] }
          );
          position += 7;
          break;
        case SegmentType.Stepped:
        case SegmentType.InverseStepped:
          this.data.points.push({ time: segmentsJson[position + 1], value: segmentsJson[position + 2] });
          position += 3;
          break;
        default:
          logger.warn(`Unknown motion segment type ${type}`);
          position = segmentsJson.length;
          continue;
        }
        this.data.segments.push(segment);
        curve.segmentCount++;
      }

      this.data.curves.push(curve);
    }
    this.data.curveCount = this.data.curves.length;
  }

  private evaluateCurve(curveIndex: number, time: number): number {
    const curve = this.data.curves[curveIndex];
    const totalSegmentEnd = curve.baseSegmentIndex + curve.segmentCount;
    let target = -1;
    let pointPosition = 0;

    for (let i = curve.baseSegmentIndex; i < totalSegmentEnd; ++i) {
      const segment = this.data.segments[i];
      pointPosition = segment.basePointIndex + (segment.type === SegmentType.Bezier ? 3 : 1);
      if (this.data.points[pointPosition].time > time) {
        target = i;
        break;
      }
    }

    if (target === -1) {
      return this.data.points[pointPosition]?.value ?? 0;
    }

    const segment = this.data.segments[target];
    switch (segment.type) {
    case SegmentType.Linear:
      return linearEvaluate(this.data.points, segment.basePointIndex, time);
    case SegmentType.Bezier:
      return bezierEvaluate(this.data.points, segment.basePointIndex, time, this.areBeziersRestricted);
    case SegmentType.Stepped:
      return steppedEvaluate(this.data.points, segment.basePointIndex);
    case SegmentType.InverseStepped:
      return inverseSteppedEvaluate(this.data.points, segment.basePointIndex);
    }
    return 0;
  }

  /**
   * Apply this motion to the model at the given time.
   * @param model - Target model.
   * @param userTimeSeconds - Accumulated time in seconds.
   * @param entry - Queue entry tracking start/end times.
   * @returns true while the motion still drives parameters.
   */
  apply(model: Cubism5Model, userTimeSeconds: number, entry: MotionQueueEntry, fadeWeight: number): void {
    let timeOffsetSeconds = userTimeSeconds - entry.startTime;
    if (timeOffsetSeconds < 0.0) timeOffsetSeconds = 0.0;

    let lipSyncValue = Number.MAX_VALUE;
    let eyeBlinkValue = Number.MAX_VALUE;

    const tmpFadeIn =
      this.fadeInSeconds <= 0.0
        ? 1.0
        : getEasingSine((userTimeSeconds - entry.fadeInStartTime) / this.fadeInSeconds);
    const tmpFadeOut =
      this.fadeOutSeconds <= 0.0 || entry.endTime < 0.0
        ? 1.0
        : getEasingSine((entry.endTime - userTimeSeconds) / this.fadeOutSeconds);

    let time = timeOffsetSeconds;
    const duration = this.data.duration;
    if (this.isLoop) {
      let loopDuration = duration;
      if (this.data.fps > 0) loopDuration += 1.0 / this.data.fps;
      while (time > loopDuration) time -= loopDuration;
    }

    const curves = this.data.curves;
    let c = 0;

    // Model curves (EyeBlink / LipSync / Opacity)
    for (; c < curves.length && curves[c].target === CurveTarget.Model; ++c) {
      const value = this.evaluateCurve(c, time);
      if (curves[c].id === this.modelCurveIdEyeBlink) {
        eyeBlinkValue = value;
      } else if (curves[c].id === this.modelCurveIdLipSync) {
        lipSyncValue = value;
      } else if (curves[c].id === this.modelCurveIdOpacity) {
        model.modelOpacity = value;
      }
    }

    const maxTargetSize = 64;
    let lipSyncFlags = 0;
    let eyeBlinkFlags = 0;

    // Parameter curves
    for (; c < curves.length && curves[c].target === CurveTarget.Parameter; ++c) {
      const curve = curves[c];
      const parameterIndex = model.getParameterIndex(curve.id);
      if (parameterIndex === -1) continue;

      const sourceValue = model.getParameterValue(parameterIndex);
      let value = this.evaluateCurve(c, time);

      if (eyeBlinkValue !== Number.MAX_VALUE) {
        for (let i = 0; i < this.eyeBlinkParameterIds.length && i < maxTargetSize; ++i) {
          if (this.eyeBlinkParameterIds[i] === curve.id) {
            value *= eyeBlinkValue;
            eyeBlinkFlags |= 1 << i;
            break;
          }
        }
      }
      if (lipSyncValue !== Number.MAX_VALUE) {
        for (let i = 0; i < this.lipSyncParameterIds.length && i < maxTargetSize; ++i) {
          if (this.lipSyncParameterIds[i] === curve.id) {
            value += lipSyncValue;
            lipSyncFlags |= 1 << i;
            break;
          }
        }
      }

      let v: number;
      if (curve.fadeInTime < 0.0 && curve.fadeOutTime < 0.0) {
        v = sourceValue + (value - sourceValue) * fadeWeight;
      } else {
        const fin =
          curve.fadeInTime < 0.0
            ? tmpFadeIn
            : curve.fadeInTime === 0.0
              ? 1.0
              : getEasingSine((userTimeSeconds - entry.fadeInStartTime) / curve.fadeInTime);
        const fout =
          curve.fadeOutTime < 0.0
            ? tmpFadeOut
            : curve.fadeOutTime === 0.0 || entry.endTime < 0.0
              ? 1.0
              : getEasingSine((entry.endTime - userTimeSeconds) / curve.fadeOutTime);
        const paramWeight = this.weight * fin * fout;
        v = sourceValue + (value - sourceValue) * paramWeight;
      }
      model.setParameterValue(parameterIndex, v, 1.0);
    }

    // Eye blink / lip sync targets not overridden by the motion itself
    if (eyeBlinkValue !== Number.MAX_VALUE) {
      for (let i = 0; i < this.eyeBlinkParameterIds.length && i < maxTargetSize; ++i) {
        if ((eyeBlinkFlags >> i) & 0x01) continue;
        const id = this.eyeBlinkParameterIds[i];
        const sourceValue = model.getParameterValueById(id);
        model.setParameterValueById(id, sourceValue + (eyeBlinkValue - sourceValue) * fadeWeight);
      }
    }
    if (lipSyncValue !== Number.MAX_VALUE) {
      for (let i = 0; i < this.lipSyncParameterIds.length && i < maxTargetSize; ++i) {
        if ((lipSyncFlags >> i) & 0x01) continue;
        const id = this.lipSyncParameterIds[i];
        const sourceValue = model.getParameterValueById(id);
        model.setParameterValueById(id, sourceValue + (lipSyncValue - sourceValue) * fadeWeight);
      }
    }

    // Part opacity curves
    for (; c < curves.length && curves[c].target === CurveTarget.PartOpacity; ++c) {
      const curve = curves[c];
      const parameterIndex = model.getParameterIndex(curve.id);
      if (parameterIndex === -1) continue;
      model.setParameterValue(parameterIndex, this.evaluateCurve(c, time));
    }

    if (timeOffsetSeconds >= duration) {
      if (this.isLoop) {
        entry.startTime = userTimeSeconds - time;
        if (this.isLoopFadeIn) {
          entry.fadeInStartTime = userTimeSeconds - time;
        }
      } else {
        entry.finished = true;
      }
    }
  }
}

// -------------------------------------------------------------- motion queue

export class MotionQueueEntry {
  available = true;
  finished = false;
  started = false;
  startTime = -1.0;
  fadeInStartTime = 0.0;
  endTime = -1.0;
  fadeOutSeconds = 0.0;
  isTriggeredFadeOut = false;

  constructor(public readonly motion: CubismMotion | CubismExpression) {}

  startFadeOut(fadeOutSeconds: number, userTimeSeconds: number): void {
    const newEndTime = userTimeSeconds + fadeOutSeconds;
    this.isTriggeredFadeOut = true;
    if (this.endTime < 0.0 || newEndTime < this.endTime) {
      this.endTime = newEndTime;
    }
  }
}

/**
 * Base motion queue: manages a list of entries with fade transitions.
 */
export class MotionQueueManager {
  protected motions: MotionQueueEntry[] = [];
  protected userTimeSeconds = 0.0;

  isFinished(): boolean {
    for (let i = 0; i < this.motions.length; ) {
      const entry = this.motions[i];
      if (!entry.finished) return false;
      this.motions.splice(i, 1);
    }
    return true;
  }

  stopAllMotions(): void {
    this.motions.length = 0;
  }

  protected setupEntry(entry: MotionQueueEntry, userTimeSeconds: number, motion: CubismMotion): void {
    if (entry.started) return;
    entry.started = true;
    entry.startTime = userTimeSeconds - motion.offsetSeconds;
    entry.fadeInStartTime = userTimeSeconds;
    if (entry.endTime < 0.0) {
      const duration = motion.getDuration();
      entry.endTime = duration <= 0.0 ? -1 : entry.startTime + duration;
    }
  }

  protected updateFadeWeight(entry: MotionQueueEntry, userTimeSeconds: number, motion: CubismMotion): number {
    const fadeIn =
      motion.fadeInSeconds === 0.0
        ? 1.0
        : getEasingSine((userTimeSeconds - entry.fadeInStartTime) / motion.fadeInSeconds);
    const fadeOut =
      motion.fadeOutSeconds === 0.0 || entry.endTime < 0.0
        ? 1.0
        : getEasingSine((entry.endTime - userTimeSeconds) / motion.fadeOutSeconds);
    return motion.weight * fadeIn * fadeOut;
  }
}

/**
 * Priority-aware motion manager (idle=1 < normal=2 < force=3).
 */
export class CubismMotionManager extends MotionQueueManager {
  currentPriority = 0;
  reservePriority = 0;

  reserveMotion(priority: number): boolean {
    if (priority <= this.reservePriority || priority <= this.currentPriority) {
      return false;
    }
    this.reservePriority = priority;
    return true;
  }

  startMotionPriority(motion: CubismMotion, priority: number): MotionQueueEntry {
    if (priority === this.reservePriority) {
      this.reservePriority = 0;
    }
    this.currentPriority = priority;

    // fade out the currently running entries using their own fade-out time
    for (const entry of this.motions) {
      entry.fadeOutSeconds = (entry.motion as CubismMotion).fadeOutSeconds;
      entry.isTriggeredFadeOut = true;
    }
    const entry = new MotionQueueEntry(motion);
    this.motions.push(entry);
    return entry;
  }

  /**
   * Advance motions and apply them to the model.
   * @returns true when at least one motion updated parameters.
   */
  updateMotion(model: Cubism5Model, deltaTimeSeconds: number, onFinished?: () => void): boolean {
    this.userTimeSeconds += deltaTimeSeconds;
    let updated = false;

    for (let i = 0; i < this.motions.length; ) {
      const entry = this.motions[i];
      const motion = entry.motion as CubismMotion;

      this.setupEntry(entry, this.userTimeSeconds, motion);
      const fadeWeight = this.updateFadeWeight(entry, this.userTimeSeconds, motion);
      motion.apply(model, this.userTimeSeconds, entry, fadeWeight);
      updated = true;

      if (entry.endTime > 0 && entry.endTime < this.userTimeSeconds) {
        entry.finished = true;
      }

      if (entry.finished) {
        this.motions.splice(i, 1);
        onFinished?.();
        continue;
      }

      if (entry.isTriggeredFadeOut) {
        entry.startFadeOut(entry.fadeOutSeconds, this.userTimeSeconds);
      }
      ++i;
    }

    if (this.motions.length === 0) {
      this.currentPriority = 0;
    }
    return updated;
  }
}

// --------------------------------------------------------------- expression

export const enum ExpressionBlendType {
  Additive = 0,
  Multiply = 1,
  Overwrite = 2,
}

interface ExpressionParameter {
  parameterId: string;
  blendType: ExpressionBlendType;
  value: number;
}

interface ExpressionParameterValue {
  parameterId: string;
  additiveValue: number;
  multiplyValue: number;
  overwriteValue: number;
}

/** A parsed exp3.json expression. */
export class CubismExpression {
  fadeInSeconds = 1.0;
  fadeOutSeconds = 1.0;
  readonly parameters: ExpressionParameter[] = [];

  static async load(url: string): Promise<CubismExpression | null> {
    try {
      const buffer = await fetchArrayBuffer(url);
      const text = new TextDecoder('utf-8').decode(buffer);
      const json = JSON.parse(text);
      const expression = new CubismExpression();
      expression.fadeInSeconds = typeof json.FadeInTime === 'number' ? json.FadeInTime : 1.0;
      expression.fadeOutSeconds = typeof json.FadeOutTime === 'number' ? json.FadeOutTime : 1.0;
      for (const param of json.Parameters ?? []) {
        let blendType = ExpressionBlendType.Additive;
        if (param.Blend === 'Multiply') blendType = ExpressionBlendType.Multiply;
        else if (param.Blend === 'Overwrite') blendType = ExpressionBlendType.Overwrite;
        expression.parameters.push({
          parameterId: String(param.Id),
          blendType,
          value: Number(param.Value ?? 0),
        });
      }
      return expression;
    } catch (err) {
      logger.error(`Failed to load expression ${url}`, err);
      return null;
    }
  }
}

/**
 * Expression manager applying accumulated additive / multiply / overwrite
 * values, matching CubismExpressionMotionManager behaviour.
 */
export class CubismExpressionManager extends MotionQueueManager {
  private expressionParameterValues: ExpressionParameterValue[] = [];
  private fadeWeights: number[] = [];

  /** Used by startMotion path for entries created from expressions. */
  startExpression(expression: CubismExpression): MotionQueueEntry {
    for (const entry of this.motions) {
      entry.isTriggeredFadeOut = true;
      entry.fadeOutSeconds = (entry.motion as CubismExpression).fadeOutSeconds;
    }
    const entry = new MotionQueueEntry(expression);
    this.motions.push(entry);
    return entry;
  }

  updateMotion(model: Cubism5Model, deltaTimeSeconds: number): boolean {
    this.userTimeSeconds += deltaTimeSeconds;
    let updated = false;
    let expressionWeight = 0.0;
    let expressionIndex = 0;

    for (let i = 0; i < this.motions.length; ) {
      const entry = this.motions[i];
      const expression = entry.motion as CubismExpression;

      // register all parameters referenced by active expressions
      for (const param of expression.parameters) {
        if (this.expressionParameterValues.some((v) => v.parameterId === param.parameterId)) continue;
        this.expressionParameterValues.push({
          parameterId: param.parameterId,
          additiveValue: 0.0,
          multiplyValue: 1.0,
          overwriteValue: model.getParameterValueById(param.parameterId),
        });
      }

      if (!entry.started) {
        entry.started = true;
        entry.startTime = this.userTimeSeconds;
        entry.fadeInStartTime = this.userTimeSeconds;
        entry.endTime = -1.0;
      }

      const fadeIn =
        expression.fadeInSeconds === 0.0
          ? 1.0
          : getEasingSine((this.userTimeSeconds - entry.fadeInStartTime) / expression.fadeInSeconds);
      const fadeOut =
        expression.fadeOutSeconds === 0.0 || entry.endTime < 0.0
          ? 1.0
          : getEasingSine((entry.endTime - this.userTimeSeconds) / expression.fadeOutSeconds);
      const fadeWeight = Math.min(1, fadeIn * fadeOut);
      this.fadeWeights[expressionIndex] = fadeWeight;

      this.calculateExpressionParameters(model, entry, expression, expressionIndex, fadeWeight);

      expressionWeight += fadeIn;
      updated = true;

      if (entry.finished) {
        this.motions.splice(i, 1);
        this.fadeWeights.splice(expressionIndex, 1);
        continue;
      }
      if (entry.isTriggeredFadeOut && entry.endTime < 0.0) {
        entry.startFadeOut(entry.fadeOutSeconds, this.userTimeSeconds);
      }
      if (entry.endTime > 0 && entry.endTime < this.userTimeSeconds) {
        entry.finished = true;
        this.motions.splice(i, 1);
        this.fadeWeights.splice(expressionIndex, 1);
        continue;
      }
      ++i;
      ++expressionIndex;
    }

    // drop older expressions once the newest one has fully faded in
    if (this.motions.length > 1) {
      const latestFadeWeight = this.fadeWeights[this.fadeWeights.length - 1] ?? 0;
      if (latestFadeWeight >= 1.0) {
        for (let i = this.motions.length - 2; i >= 0; --i) {
          this.motions.splice(i, 1);
          this.fadeWeights.splice(i, 1);
        }
      }
    }

    if (expressionWeight > 1.0) expressionWeight = 1.0;

    for (const value of this.expressionParameterValues) {
      model.setParameterValueById(
        value.parameterId,
        (value.overwriteValue + value.additiveValue) * value.multiplyValue,
        expressionWeight
      );
      value.additiveValue = 0.0;
      value.multiplyValue = 1.0;
    }

    return updated;
  }

  private calculateExpressionParameters(
    model: Cubism5Model,
    entry: MotionQueueEntry,
    expression: CubismExpression,
    expressionIndex: number,
    fadeWeight: number
  ): void {
    for (const expressionParameterValue of this.expressionParameterValues) {
      const currentParameterValue = (expressionParameterValue.overwriteValue =
        model.getParameterValueById(expressionParameterValue.parameterId));

      const expressionParameter = expression.parameters.find(
        (p) => p.parameterId === expressionParameterValue.parameterId
      );

      if (!expressionParameter) {
        if (expressionIndex === 0) {
          expressionParameterValue.additiveValue = 0.0;
          expressionParameterValue.multiplyValue = 1.0;
          expressionParameterValue.overwriteValue = currentParameterValue;
        } else {
          expressionParameterValue.additiveValue = this.calculateValue(
            expressionParameterValue.additiveValue, 0.0, fadeWeight
          );
          expressionParameterValue.multiplyValue = this.calculateValue(
            expressionParameterValue.multiplyValue, 1.0, fadeWeight
          );
          expressionParameterValue.overwriteValue = this.calculateValue(
            expressionParameterValue.overwriteValue, currentParameterValue, fadeWeight
          );
        }
        continue;
      }

      const value = expressionParameter.value;
      let newAdditiveValue: number;
      let newMultiplyValue: number;
      let newOverwriteValue: number;
      switch (expressionParameter.blendType) {
      case ExpressionBlendType.Additive:
        newAdditiveValue = value;
        newMultiplyValue = 1.0;
        newOverwriteValue = currentParameterValue;
        break;
      case ExpressionBlendType.Multiply:
        newAdditiveValue = 0.0;
        newMultiplyValue = value;
        newOverwriteValue = currentParameterValue;
        break;
      case ExpressionBlendType.Overwrite:
        newAdditiveValue = 0.0;
        newMultiplyValue = 1.0;
        newOverwriteValue = value;
        break;
      default:
        return;
      }

      if (expressionIndex === 0) {
        expressionParameterValue.additiveValue = newAdditiveValue;
        expressionParameterValue.multiplyValue = newMultiplyValue;
        expressionParameterValue.overwriteValue = newOverwriteValue;
      } else {
        expressionParameterValue.additiveValue = this.calculateValue(
          expressionParameterValue.additiveValue, newAdditiveValue, fadeWeight
        );
        expressionParameterValue.multiplyValue = this.calculateValue(
          expressionParameterValue.multiplyValue, newMultiplyValue, fadeWeight
        );
        expressionParameterValue.overwriteValue = this.calculateValue(
          expressionParameterValue.overwriteValue, newOverwriteValue, fadeWeight
        );
      }
    }
  }

  private calculateValue(source: number, destination: number, fadeWeight: number): number {
    return source * (1.0 - fadeWeight) + destination * fadeWeight;
  }
}
