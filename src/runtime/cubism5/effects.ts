/**
 * @file Idle effects for the Cubism 5 runtime: eye blink, breath, smooth
 * pointer following (target point) and audio-driven lip sync.
 * @module runtime/cubism5/effects
 */

import logger from '../../core/logger.js';
import type { Cubism5Model } from './model.js';

// ----------------------------------------------------------------- eye blink

const enum EyeState {
  First = 0,
  Interval,
  Closing,
  Closed,
  Opening,
}

/**
 * Automatic eye blinking state machine, applied multiplicatively-free by
 * setting the blink parameter values directly (as the SDK does when no
 * motion is driving them).
 */
export class Cubism5EyeBlink {
  private blinkingState = EyeState.First;
  private nextBlinkingTime = 0.0;
  private stateStartTimeSeconds = 0.0;
  private blinkingIntervalSeconds = 4.0;
  private closingSeconds = 0.1;
  private closedSeconds = 0.05;
  private openingSeconds = 0.15;
  private userTimeSeconds = 0.0;

  constructor(private readonly parameterIds: string[]) {}

  updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void {
    this.userTimeSeconds += deltaTimeSeconds;
    let parameterValue: number;
    let t: number;

    switch (this.blinkingState) {
    case EyeState.Closing:
      t = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.closingSeconds;
      if (t >= 1.0) {
        t = 1.0;
        this.blinkingState = EyeState.Closed;
        this.stateStartTimeSeconds = this.userTimeSeconds;
      }
      parameterValue = 1.0 - t;
      break;
    case EyeState.Closed:
      t = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.closedSeconds;
      if (t >= 1.0) {
        this.blinkingState = EyeState.Opening;
        this.stateStartTimeSeconds = this.userTimeSeconds;
      }
      parameterValue = 0.0;
      break;
    case EyeState.Opening:
      t = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.openingSeconds;
      if (t >= 1.0) {
        t = 1.0;
        this.blinkingState = EyeState.Interval;
        this.nextBlinkingTime = this.determineNextBlinkingTiming();
      }
      parameterValue = t;
      break;
    case EyeState.Interval:
      if (this.nextBlinkingTime < this.userTimeSeconds) {
        this.blinkingState = EyeState.Closing;
        this.stateStartTimeSeconds = this.userTimeSeconds;
      }
      parameterValue = 1.0;
      break;
    case EyeState.First:
    default:
      this.blinkingState = EyeState.Interval;
      this.nextBlinkingTime = this.determineNextBlinkingTiming();
      parameterValue = 1.0;
      break;
    }

    for (const id of this.parameterIds) {
      model.setParameterValueById(id, parameterValue);
    }
  }

  private determineNextBlinkingTiming(): number {
    const r = Math.random();
    return this.userTimeSeconds + r * (2.0 * this.blinkingIntervalSeconds - 1.0);
  }
}

// -------------------------------------------------------------------- breath

interface BreathParameterData {
  parameterId: string;
  offset: number;
  peak: number;
  cycle: number;
  weight: number;
}

/**
 * Idle breathing: sinusoidal offsets added to angle/breath parameters,
 * using the SDK's default parameter set.
 */
export class Cubism5Breath {
  private currentTime = 0.0;
  private breathParameters: BreathParameterData[] = [];

  static createDefault(): Cubism5Breath {
    const breath = new Cubism5Breath();
    breath.breathParameters = [
      { parameterId: 'ParamAngleX', offset: 0.0, peak: 15.0, cycle: 6.5345, weight: 0.5 },
      { parameterId: 'ParamAngleY', offset: 0.0, peak: 8.0, cycle: 3.5345, weight: 0.5 },
      { parameterId: 'ParamAngleZ', offset: 0.0, peak: 10.0, cycle: 5.5345, weight: 0.5 },
      { parameterId: 'ParamBodyAngleX', offset: 0.0, peak: 4.0, cycle: 15.5345, weight: 0.5 },
      { parameterId: 'ParamBreath', offset: 0.5, peak: 0.5, cycle: 3.2345, weight: 1.0 },
    ];
    return breath;
  }

  updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void {
    this.currentTime += deltaTimeSeconds;
    const t = this.currentTime * 2.0 * Math.PI;
    for (const data of this.breathParameters) {
      model.addParameterValueById(data.parameterId, data.offset + data.peak * Math.sin(t / data.cycle), data.weight);
    }
  }
}

// -------------------------------------------------------------- target point

const FRAME_RATE = 30;
const TARGET_EPSILON = 0.01;

/**
 * Smoothly interpolated face direction target (acceleration-limited),
 * matching CubismTargetPoint.
 */
export class Cubism5TargetPoint {
  private faceTargetX = 0.0;
  private faceTargetY = 0.0;
  private faceX = 0.0;
  private faceY = 0.0;
  private faceVX = 0.0;
  private faceVY = 0.0;
  private lastTimeSeconds = 0.0;
  private userTimeSeconds = 0.0;

  set(x: number, y: number): void {
    this.faceTargetX = x;
    this.faceTargetY = y;
  }

  getX(): number {
    return this.faceX;
  }

  getY(): number {
    return this.faceY;
  }

  update(deltaTimeSeconds: number): void {
    this.userTimeSeconds += deltaTimeSeconds;

    const faceParamMaxV = 40.0 / 10.0;
    const maxV = (faceParamMaxV * 1.0) / FRAME_RATE;

    if (this.lastTimeSeconds === 0.0) {
      this.lastTimeSeconds = this.userTimeSeconds;
      return;
    }

    const deltaTimeWeight = (this.userTimeSeconds - this.lastTimeSeconds) * FRAME_RATE;
    this.lastTimeSeconds = this.userTimeSeconds;

    const timeToMaxSpeed = 0.15;
    const frameToMaxSpeed = timeToMaxSpeed * FRAME_RATE;
    const maxA = (deltaTimeWeight * maxV) / frameToMaxSpeed;

    const dx = this.faceTargetX - this.faceX;
    const dy = this.faceTargetY - this.faceY;

    if (Math.abs(dx) <= TARGET_EPSILON && Math.abs(dy) <= TARGET_EPSILON) return;

    const d = Math.sqrt(dx * dx + dy * dy);
    const vx = (maxV * dx) / d;
    const vy = (maxV * dy) / d;

    let ax = vx - this.faceVX;
    let ay = vy - this.faceVY;
    const a = Math.sqrt(ax * ax + ay * ay);

    if (a < -maxA || a > maxA) {
      ax *= maxA / a;
      ay *= maxA / a;
    }

    this.faceVX += ax;
    this.faceVY += ay;

    {
      const maxVAllowed =
        0.5 * (Math.sqrt(maxA * maxA + 16.0 * maxA * d - 8.0 * maxA * d) - maxA);
      const curV = Math.sqrt(this.faceVX * this.faceVX + this.faceVY * this.faceVY);
      if (curV > maxVAllowed) {
        this.faceVX *= maxVAllowed / curV;
        this.faceVY *= maxVAllowed / curV;
      }
    }

    this.faceX += this.faceVX;
    this.faceY += this.faceVY;
  }
}

/**
 * Applies drag (look) parameters: AngleX/Y/Z, BodyAngleX, EyeBallX/Y.
 */
export function applyLookParameters(model: Cubism5Model, dragX: number, dragY: number): void {
  model.addParameterValueById('ParamAngleX', 30.0 * dragX);
  model.addParameterValueById('ParamAngleY', 30.0 * dragY);
  model.addParameterValueById('ParamAngleZ', -30.0 * dragX * dragY);
  model.addParameterValueById('ParamBodyAngleX', 10.0 * dragX);
  model.addParameterValueById('ParamEyeBallX', dragX);
  model.addParameterValueById('ParamEyeBallY', dragY);
}

// ------------------------------------------------------------------ lip sync

/**
 * Audio-driven lip sync. Plays motion sounds through an AudioContext with an
 * analyser node and exposes the current RMS level in [0, 1].
 */
export class Cubism5LipSync {
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private dataArray: Uint8Array<ArrayBuffer> | null = null;
  private currentUrl = '';
  public volume = 1.0;

  /**
   * Play a sound file; resolves when playback has started (or immediately
   * when the file cannot be played, keeping lip sync silent).
   */
  async play(url: string): Promise<void> {
    this.stop();
    if (!url) return;
    this.currentUrl = url;
    try {
      const response = await fetch(url);
      if (!response.ok) {
        logger.warn(`Lip sync: failed to fetch sound ${url}`);
        return;
      }
      const arrayBuffer = await response.arrayBuffer();
      if (!this.context) {
        const AudioContextClass =
          window.AudioContext ?? (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        this.context = new AudioContextClass();
      }
      if (this.context.state === 'suspended') {
        await this.context.resume().catch(() => undefined);
      }
      const audioBuffer = await this.context.decodeAudioData(arrayBuffer);
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 512;
      this.dataArray = new Uint8Array(this.analyser.fftSize);

      this.source = this.context.createBufferSource();
      this.source.buffer = audioBuffer;
      this.source.connect(this.analyser);
      this.analyser.connect(this.context.destination);
      this.source.start(0);
      this.source.onended = () => {
        this.source = null;
      };
    } catch (err) {
      logger.warn(`Lip sync: failed to play ${url}`, err);
    }
  }

  stop(): void {
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        // already stopped
      }
      this.source.disconnect();
      this.source = null;
    }
    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }
    this.dataArray = null;
    this.currentUrl = '';
  }

  /** Current RMS level in [0, 1]; 0 when nothing is playing. */
  getRms(): number {
    if (!this.analyser || !this.dataArray) return 0;
    this.analyser.getByteTimeDomainData(this.dataArray);
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; ++i) {
      const v = (this.dataArray[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / this.dataArray.length);
    return Math.min(1.0, rms * 3.0) * this.volume;
  }

  /** Add the current RMS value to all lip sync parameters. */
  apply(model: Cubism5Model, lipSyncParameterIds: string[]): void {
    const value = this.getRms();
    if (value <= 0) return;
    for (const id of lipSyncParameterIds) {
      model.addParameterValueById(id, value);
    }
  }

  release(): void {
    this.stop();
    if (this.context) {
      this.context.close().catch(() => undefined);
      this.context = null;
    }
  }
}
