/**
 * @file physics3.json pendulum simulation for the Cubism 5 runtime.
 *
 * Faithful compact implementation of the Cubism physics rig: normalized
 * parameter inputs drive a particle strand; outputs are derived from particle
 * translations/angles with fixed-timestep substepping and interpolation.
 * @module runtime/cubism5/physics
 */

import logger from '../../core/logger.js';
import { fetchArrayBuffer } from '../../core/resources.js';
import { directionToRadian, radianToDirection } from './math.js';
import type { Cubism5Model } from './model.js';

const AIR_RESISTANCE = 5.0;
const MAXIMUM_WEIGHT = 100.0;
const MOVEMENT_THRESHOLD = 0.001;
const MAX_DELTA_TIME = 5.0;

interface Vector2 {
  x: number;
  y: number;
}

const enum PhysicsSourceType {
  X = 0,
  Y = 1,
  Angle = 2,
}

interface PhysicsInput {
  sourceId: string;
  sourceParameterIndex: number;
  weight: number;
  type: PhysicsSourceType;
  reflect: boolean;
}

interface PhysicsOutput {
  destinationId: string;
  destinationParameterIndex: number;
  vertexIndex: number;
  scale: number;
  weight: number;
  type: PhysicsSourceType;
  reflect: boolean;
  valueBelowMinimum: number;
  valueExceededMaximum: number;
}

interface PhysicsParticle {
  initialPosition: Vector2;
  position: Vector2;
  lastPosition: Vector2;
  lastGravity: Vector2;
  velocity: Vector2;
  force: Vector2;
  mobility: number;
  delay: number;
  acceleration: number;
  radius: number;
}

interface PhysicsNormalization {
  minimum: number;
  defalut: number;
  maximum: number;
}

interface PhysicsSubRig {
  inputs: PhysicsInput[];
  outputs: PhysicsOutput[];
  particles: PhysicsParticle[];
  normalizationPosition: PhysicsNormalization;
  normalizationAngle: PhysicsNormalization;
}

function sign(value: number): number {
  if (value > 0.0) return 1;
  if (value < 0.0) return -1;
  return 0;
}

function getRangeValue(min: number, max: number): number {
  return Math.abs(Math.max(min, max) - Math.min(min, max));
}

function getDefaultValue(min: number, max: number): number {
  return Math.min(min, max) + getRangeValue(min, max) / 2.0;
}

function normalizeParameterValue(
  value: number,
  parameterMinimum: number,
  parameterMaximum: number,
  normalizedMinimum: number,
  normalizedMaximum: number,
  normalizedDefault: number,
  isInverted: boolean
): number {
  let result = 0.0;

  const maxValue = Math.max(parameterMaximum, parameterMinimum);
  if (maxValue < value) value = maxValue;
  const minValue = Math.min(parameterMaximum, parameterMinimum);
  if (minValue > value) value = minValue;

  const minNormValue = Math.min(normalizedMinimum, normalizedMaximum);
  const maxNormValue = Math.max(normalizedMinimum, normalizedMaximum);
  const middleNormValue = normalizedDefault;

  const middleValue = getDefaultValue(minValue, maxValue);
  const paramValue = value - middleValue;

  switch (sign(paramValue)) {
  case 1: {
    const nLength = maxNormValue - middleNormValue;
    const pLength = maxValue - middleValue;
    if (pLength !== 0.0) {
      result = paramValue * (nLength / pLength) + middleNormValue;
    }
    break;
  }
  case -1: {
    const nLength = minNormValue - middleNormValue;
    const pLength = minValue - middleValue;
    if (pLength !== 0.0) {
      result = paramValue * (nLength / pLength) + middleNormValue;
    }
    break;
  }
  case 0: {
    result = middleNormValue;
    break;
  }
  }

  return isInverted ? result : result * -1.0;
}

/**
 * Pendulum physics rig parsed from physics3.json.
 */
export class Cubism5Physics {
  private subRigs: PhysicsSubRig[] = [];
  private fps = 0.0;
  private gravity: Vector2 = { x: 0.0, y: -1.0 };
  private wind: Vector2 = { x: 0.0, y: 0.0 };

  private currentRemainTime = 0.0;
  private parameterCaches: Float32Array | null = null;
  private parameterInputCaches: Float32Array | null = null;
  private currentRigOutputs: number[][] = [];
  private previousRigOutputs: number[][] = [];

  static async load(url: string): Promise<Cubism5Physics | null> {
    try {
      const buffer = await fetchArrayBuffer(url);
      const text = new TextDecoder('utf-8').decode(buffer);
      const json = JSON.parse(text);
      const physics = new Cubism5Physics();
      physics.parse(json);
      return physics;
    } catch (err) {
      logger.error(`Failed to load physics ${url}`, err);
      return null;
    }
  }

  private parse(json: any): void {
    const settings = json?.PhysicsSettings ?? [];
    this.fps = json?.Meta?.Fps ?? 0.0;

    for (const setting of settings) {
      const subRig: PhysicsSubRig = {
        inputs: (setting.Input ?? []).map((input: any) => ({
          sourceId: String(input.Source?.Id ?? ''),
          sourceParameterIndex: -1,
          weight: Number(input.Weight ?? 0),
          type:
            input.Type === 'X'
              ? PhysicsSourceType.X
              : input.Type === 'Y'
                ? PhysicsSourceType.Y
                : PhysicsSourceType.Angle,
          reflect: !!input.Reflect,
        })),
        outputs: (setting.Output ?? []).map((output: any) => ({
          destinationId: String(output.Destination?.Id ?? ''),
          destinationParameterIndex: -1,
          vertexIndex: Number(output.VertexIndex ?? 0),
          scale: Number(output.Scale ?? 0),
          weight: Number(output.Weight ?? 0),
          type:
            output.Type === 'X'
              ? PhysicsSourceType.X
              : output.Type === 'Y'
                ? PhysicsSourceType.Y
                : PhysicsSourceType.Angle,
          reflect: !!output.Reflect,
          valueBelowMinimum: 0.0,
          valueExceededMaximum: 0.0,
        })),
        particles: (setting.Vertices ?? []).map((vertex: any) => ({
          initialPosition: { x: 0, y: 0 },
          position: { x: Number(vertex.Position?.X ?? 0), y: Number(vertex.Position?.Y ?? 0) },
          lastPosition: { x: 0, y: 0 },
          lastGravity: { x: 0, y: 1 },
          velocity: { x: 0, y: 0 },
          force: { x: 0, y: 0 },
          mobility: Number(vertex.Mobility ?? 1),
          delay: Number(vertex.Delay ?? 1),
          acceleration: Number(vertex.Acceleration ?? 1),
          radius: Number(vertex.Radius ?? 0),
        })),
        normalizationPosition: {
          minimum: Number(setting.Normalization?.Position?.Minimum ?? -10),
          defalut: Number(setting.Normalization?.Position?.Default ?? 0),
          maximum: Number(setting.Normalization?.Position?.Maximum ?? 10),
        },
        normalizationAngle: {
          minimum: Number(setting.Normalization?.Angle?.Minimum ?? -10),
          defalut: Number(setting.Normalization?.Angle?.Default ?? 0),
          maximum: Number(setting.Normalization?.Angle?.Maximum ?? 10),
        },
      };
      this.subRigs.push(subRig);
      this.currentRigOutputs.push(new Array(subRig.outputs.length).fill(0));
      this.previousRigOutputs.push(new Array(subRig.outputs.length).fill(0));
    }

    this.initializeStrands();
  }

  private initializeStrands(): void {
    for (const subRig of this.subRigs) {
      const strand = subRig.particles;
      if (strand.length === 0) continue;
      strand[0].initialPosition = { x: 0.0, y: 0.0 };
      strand[0].position = { x: 0.0, y: 0.0 };
      strand[0].lastPosition = { x: 0.0, y: 0.0 };
      strand[0].lastGravity = { x: 0.0, y: 1.0 };
      strand[0].velocity = { x: 0.0, y: 0.0 };
      strand[0].force = { x: 0.0, y: 0.0 };

      for (let i = 1; i < strand.length; ++i) {
        const radius = { x: 0.0, y: strand[i].radius };
        strand[i].initialPosition = {
          x: strand[i - 1].initialPosition.x + radius.x,
          y: strand[i - 1].initialPosition.y + radius.y,
        };
        strand[i].position = { ...strand[i].initialPosition };
        strand[i].lastPosition = { ...strand[i].initialPosition };
        strand[i].lastGravity = { x: 0.0, y: 1.0 };
        strand[i].velocity = { x: 0.0, y: 0.0 };
        strand[i].force = { x: 0.0, y: 0.0 };
      }
    }
  }

  /**
   * Evaluate the physics rig and write output parameters into the model.
   */
  evaluate(model: Cubism5Model, deltaTimeSeconds: number): void {
    if (deltaTimeSeconds <= 0.0 || this.subRigs.length === 0) return;

    const parameterCount = model.getParameterCount();
    if (!this.parameterCaches || this.parameterCaches.length < parameterCount) {
      this.parameterCaches = new Float32Array(parameterCount);
    }
    if (!this.parameterInputCaches || this.parameterInputCaches.length < parameterCount) {
      this.parameterInputCaches = new Float32Array(parameterCount);
      for (let j = 0; j < parameterCount; ++j) {
        this.parameterInputCaches[j] = model.getParameterValue(j);
      }
    }

    this.currentRemainTime += deltaTimeSeconds;
    if (this.currentRemainTime > MAX_DELTA_TIME) {
      this.currentRemainTime = 0.0;
    }

    const physicsDeltaTime = this.fps > 0.0 ? 1.0 / this.fps : deltaTimeSeconds;

    while (this.currentRemainTime >= physicsDeltaTime) {
      // copy current outputs to previous
      for (let i = 0; i < this.subRigs.length; ++i) {
        for (let j = 0; j < this.currentRigOutputs[i].length; ++j) {
          this.previousRigOutputs[i][j] = this.currentRigOutputs[i][j];
        }
      }

      // interpolate input cache towards live parameter values
      const inputWeight = physicsDeltaTime / this.currentRemainTime;
      for (let j = 0; j < parameterCount; ++j) {
        this.parameterCaches[j] =
          this.parameterInputCaches[j] * (1.0 - inputWeight) + model.getParameterValue(j) * inputWeight;
        this.parameterInputCaches[j] = this.parameterCaches[j];
      }

      for (let settingIndex = 0; settingIndex < this.subRigs.length; ++settingIndex) {
        const subRig = this.subRigs[settingIndex];
        let totalAngle = 0.0;
        const totalTranslation = { x: 0.0, y: 0.0 };

        // inputs
        for (const input of subRig.inputs) {
          if (input.sourceParameterIndex === -1) {
            input.sourceParameterIndex = model.getParameterIndex(input.sourceId);
          }
          if (input.sourceParameterIndex < 0) continue;

          const weight = input.weight / MAXIMUM_WEIGHT;
          const value = this.parameterCaches[input.sourceParameterIndex];
          const min = model.getParameterMinimum(input.sourceParameterIndex);
          const max = model.getParameterMaximum(input.sourceParameterIndex);

          if (input.type === PhysicsSourceType.X) {
            totalTranslation.x +=
              normalizeParameterValue(
                value, min, max,
                subRig.normalizationPosition.minimum,
                subRig.normalizationPosition.maximum,
                subRig.normalizationPosition.defalut,
                input.reflect
              ) * weight;
          } else if (input.type === PhysicsSourceType.Y) {
            totalTranslation.y +=
              normalizeParameterValue(
                value, min, max,
                subRig.normalizationPosition.minimum,
                subRig.normalizationPosition.maximum,
                subRig.normalizationPosition.defalut,
                input.reflect
              ) * weight;
          } else {
            totalAngle +=
              normalizeParameterValue(
                value, min, max,
                subRig.normalizationAngle.minimum,
                subRig.normalizationAngle.maximum,
                subRig.normalizationAngle.defalut,
                input.reflect
              ) * weight;
          }
        }

        // rotate translation by total angle (quirky order preserved from SDK)
        const radAngle = (-totalAngle * Math.PI) / 180.0;
        const rotatedX =
          totalTranslation.x * Math.cos(radAngle) - totalTranslation.y * Math.sin(radAngle);
        totalTranslation.y = rotatedX * Math.sin(radAngle) + totalTranslation.y * Math.cos(radAngle);
        totalTranslation.x = rotatedX;

        this.updateParticles(
          subRig.particles,
          totalTranslation,
          totalAngle,
          MOVEMENT_THRESHOLD * subRig.normalizationPosition.maximum,
          physicsDeltaTime
        );

        // outputs (write into caches so settings can chain)
        for (let i = 0; i < subRig.outputs.length; ++i) {
          const output = subRig.outputs[i];
          const particleIndex = output.vertexIndex;
          if (output.destinationParameterIndex === -1) {
            output.destinationParameterIndex = model.getParameterIndex(output.destinationId);
          }
          if (particleIndex < 1 || particleIndex >= subRig.particles.length) continue;

          const translation = {
            x: subRig.particles[particleIndex].position.x - subRig.particles[particleIndex - 1].position.x,
            y: subRig.particles[particleIndex].position.y - subRig.particles[particleIndex - 1].position.y,
          };

          const outputValue = this.getOutputValue(output, translation, subRig.particles, particleIndex);
          this.currentRigOutputs[settingIndex][i] = outputValue;

          if (output.destinationParameterIndex >= 0) {
            this.parameterCaches[output.destinationParameterIndex] = this.updateOutputParameterValue(
              this.parameterCaches[output.destinationParameterIndex],
              model.getParameterMinimum(output.destinationParameterIndex),
              model.getParameterMaximum(output.destinationParameterIndex),
              outputValue,
              output
            );
          }
        }
      }

      this.currentRemainTime -= physicsDeltaTime;
      if (physicsDeltaTime <= 0) break;
    }

    const alpha = physicsDeltaTime > 0 ? this.currentRemainTime / physicsDeltaTime : 0;
    this.interpolate(model, alpha);
  }

  private getOutputValue(
    output: PhysicsOutput,
    translation: Vector2,
    particles: PhysicsParticle[],
    particleIndex: number
  ): number {
    let outputValue: number;
    if (output.type === PhysicsSourceType.X) {
      outputValue = translation.x;
    } else if (output.type === PhysicsSourceType.Y) {
      outputValue = translation.y;
    } else {
      let parentGravity: Vector2;
      if (particleIndex >= 2) {
        parentGravity = {
          x: particles[particleIndex - 1].position.x - particles[particleIndex - 2].position.x,
          y: particles[particleIndex - 1].position.y - particles[particleIndex - 2].position.y,
        };
      } else {
        parentGravity = { x: -this.gravity.x, y: -this.gravity.y };
      }
      outputValue = directionToRadian(parentGravity.x, parentGravity.y, translation.x, translation.y);
    }
    if (output.reflect) outputValue *= -1.0;
    return outputValue;
  }

  private updateOutputParameterValue(
    parameterValue: number,
    parameterValueMinimum: number,
    parameterValueMaximum: number,
    translation: number,
    output: PhysicsOutput
  ): number {
    let value = translation * output.scale;

    if (value < parameterValueMinimum) {
      if (value < output.valueBelowMinimum) output.valueBelowMinimum = value;
      value = parameterValueMinimum;
    } else if (value > parameterValueMaximum) {
      if (value > output.valueExceededMaximum) output.valueExceededMaximum = value;
      value = parameterValueMaximum;
    }

    const weight = output.weight / MAXIMUM_WEIGHT;
    if (weight >= 1.0) {
      return value;
    }
    return parameterValue * (1.0 - weight) + value * weight;
  }

  private updateParticles(
    strand: PhysicsParticle[],
    totalTranslation: Vector2,
    totalAngle: number,
    thresholdValue: number,
    deltaTimeSeconds: number
  ): void {
    strand[0].position = { x: totalTranslation.x, y: totalTranslation.y };

    const totalRadian = (totalAngle * Math.PI) / 180.0;
    const currentGravity = radianToDirection(totalRadian);
    const gravityLength = Math.sqrt(currentGravity.x * currentGravity.x + currentGravity.y * currentGravity.y);
    if (gravityLength > 0) {
      currentGravity.x /= gravityLength;
      currentGravity.y /= gravityLength;
    }

    for (let i = 1; i < strand.length; ++i) {
      const p = strand[i];
      p.force = {
        x: currentGravity.x * p.acceleration + this.wind.x,
        y: currentGravity.y * p.acceleration + this.wind.y,
      };
      p.lastPosition = { x: p.position.x, y: p.position.y };

      const delay = p.delay * deltaTimeSeconds * 30.0;

      let direction = {
        x: p.position.x - strand[i - 1].position.x,
        y: p.position.y - strand[i - 1].position.y,
      };

      const radian =
        directionToRadian(p.lastGravity.x, p.lastGravity.y, currentGravity.x, currentGravity.y) /
        AIR_RESISTANCE;

      // NOTE: the SDK rotates with the already-updated x component here; the
      // behaviour is preserved intentionally so tuned models look identical.
      const rotatedX = Math.cos(radian) * direction.x - direction.y * Math.sin(radian);
      const rotatedY = Math.sin(radian) * rotatedX + direction.y * Math.cos(radian);
      direction = { x: rotatedX, y: rotatedY };

      p.position = {
        x: strand[i - 1].position.x + direction.x,
        y: strand[i - 1].position.y + direction.y,
      };

      const velocity = { x: p.velocity.x * delay, y: p.velocity.y * delay };
      const force = { x: p.force.x * delay * delay, y: p.force.y * delay * delay };
      p.position = {
        x: p.position.x + velocity.x + force.x,
        y: p.position.y + velocity.y + force.y,
      };

      let newDirection = {
        x: p.position.x - strand[i - 1].position.x,
        y: p.position.y - strand[i - 1].position.y,
      };
      const len = Math.sqrt(newDirection.x * newDirection.x + newDirection.y * newDirection.y);
      if (len > 0) {
        newDirection = { x: newDirection.x / len, y: newDirection.y / len };
      }
      p.position = {
        x: strand[i - 1].position.x + newDirection.x * p.radius,
        y: strand[i - 1].position.y + newDirection.y * p.radius,
      };

      if (Math.abs(p.position.x) < thresholdValue) {
        p.position.x = 0.0;
      }

      if (delay !== 0.0) {
        p.velocity = {
          x: ((p.position.x - p.lastPosition.x) / delay) * p.mobility,
          y: ((p.position.y - p.lastPosition.y) / delay) * p.mobility,
        };
      }

      p.force = { x: 0.0, y: 0.0 };
      p.lastGravity = { x: currentGravity.x, y: currentGravity.y };
    }
  }

  private interpolate(model: Cubism5Model, weight: number): void {
    for (let settingIndex = 0; settingIndex < this.subRigs.length; ++settingIndex) {
      const subRig = this.subRigs[settingIndex];
      for (let i = 0; i < subRig.outputs.length; ++i) {
        const output = subRig.outputs[i];
        if (output.destinationParameterIndex < 0) continue;

        const blended =
          this.previousRigOutputs[settingIndex][i] * (1 - weight) +
          this.currentRigOutputs[settingIndex][i] * weight;

        const currentValue = model.getParameterValue(output.destinationParameterIndex);
        const newValue = this.updateOutputParameterValue(
          currentValue,
          model.getParameterMinimum(output.destinationParameterIndex),
          model.getParameterMaximum(output.destinationParameterIndex),
          blended,
          output
        );
        model.setParameterValue(output.destinationParameterIndex, newValue);
      }
    }
  }
}
