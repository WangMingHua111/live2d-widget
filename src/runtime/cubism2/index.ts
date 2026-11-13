/**
 * @file Cubism 2 runtime adapter (implements the unified IRuntime strategy).
 * @module runtime/cubism2
 */

import { EventBus } from '../../core/event-bus.js';
import logger from '../../core/logger.js';
import Cubism2Model from './cubism2-model.js';
import LAppDefine from './LAppDefine.js';
import type {
  IRuntime,
  ModelSetting,
  MotionPriority,
  RuntimeEvents,
} from '../types.js';
import { MOTION_PRIORITY } from '../types.js';

/**
 * Adapts the classic Cubism 2 stack (live2d.min.js global + LApp* classes)
 * to the unified runtime interface.
 */
export class Cubism2Runtime implements IRuntime {
  public readonly version = 2 as const;
  public readonly events = new EventBus<RuntimeEvents>();

  private readonly model = new Cubism2Model(this.events);

  async attach(canvas: HTMLCanvasElement): Promise<void> {
    await this.model.attach(canvas);
  }

  async loadModel(settingPath: string, setting: ModelSetting): Promise<void> {
    await this.model.loadModel(settingPath, setting);
  }

  async startMotion(group?: string, index?: number, priority: MotionPriority = 'normal'): Promise<boolean> {
    const lappModel = this.model.live2DMgr.model;
    if (!lappModel || !lappModel.modelSetting) return false;
    const groupName = group ?? this.randomMotionGroup(lappModel);
    if (!groupName) return false;
    const count = lappModel.modelSetting.getMotionNum(groupName);
    if (count <= 0) return false;
    const motionIndex = index ?? Math.floor(Math.random() * count);
    if (motionIndex < 0 || motionIndex >= count) return false;
    lappModel.startMotion(groupName, motionIndex, MOTION_PRIORITY[priority]);
    return true;
  }

  private randomMotionGroup(lappModel: { modelSetting: { json: ModelSetting } }): string {
    const groups = Object.keys(lappModel.modelSetting.json.motions ?? {});
    const usable = groups.filter(
      (name) => name !== LAppDefine.MOTION_GROUP_IDLE && lappModel.modelSetting.json.motions[name]?.length > 0
    );
    if (!usable.length) return '';
    return usable[Math.floor(Math.random() * usable.length)];
  }

  async setExpression(name?: string): Promise<void> {
    const lappModel = this.model.live2DMgr.model;
    if (!lappModel) return;
    if (name) {
      lappModel.setExpression(name);
    } else {
      lappModel.setRandomExpression();
    }
  }

  getMotionGroups(): string[] {
    const json = this.model.live2DMgr.model?.modelSetting?.json;
    return Object.keys(json?.motions ?? {});
  }

  getExpressions(): string[] {
    return Object.keys(this.model.live2DMgr.model?.expressions ?? {});
  }

  hitTest(name: string, x: number, y: number): boolean {
    const lappModel = this.model.live2DMgr.model;
    if (!lappModel) return false;
    const { vx, vy } = this.toViewCoords(x, y);
    return lappModel.hitTest(name.toLowerCase(), vx, vy);
  }

  private toViewCoords(clientX: number, clientY: number) {
    const canvas = this.model.canvas;
    if (!canvas) return { vx: 0, vy: 0 };
    const rect = canvas.getBoundingClientRect();
    const deviceX = ((clientX - rect.left) / rect.width) * canvas.width;
    const deviceY = ((clientY - rect.top) / rect.height) * canvas.height;
    return {
      vx: this.model.transformViewX(deviceX),
      vy: this.model.transformViewY(deviceY),
    };
  }

  setDrag(x: number, y: number): void {
    this.model.setDragTarget(x, y);
  }

  lookFront(): void {
    this.model.lookFront();
  }

  adjustScale(factor: number): void {
    this.model.modelScaling(factor);
  }

  snapshot(): string | null {
    try {
      return this.model.canvas?.toDataURL() ?? null;
    } catch (err) {
      logger.warn('snapshot failed', err);
      return null;
    }
  }

  releaseModel(): void {
    this.model.stopDraw();
    if (this.model.gl) {
      this.model.live2DMgr.releaseModel(this.model.gl);
    }
  }

  destroy(): void {
    this.model.destroy();
    this.events.clear();
  }
}

export default Cubism2Runtime;
