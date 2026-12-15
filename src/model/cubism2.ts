import { WidgetError } from '../errors.js';
import type { ModelCapabilities, ModelRuntime } from './runtime.js';
import { capabilitiesFromModelJson } from './version.js';
import type Cubism2Model from '../cubism2/index.js';
import LAppDefine from '../cubism2/LAppDefine.js';
import type { Live2DModelSetting } from '../cubism2/types.js';

export class Cubism2Runtime implements ModelRuntime {
  private model: Cubism2Model | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private capabilities: ModelCapabilities = { motions: {}, expressions: [] };

  async load(
    host: HTMLElement,
    modelUrl: string,
    modelJson: unknown,
  ): Promise<ModelCapabilities> {
    const canvas = host.ownerDocument.createElement('canvas');
    canvas.id = 'live2d';
    canvas.width = 800;
    canvas.height = 800;
    host.appendChild(canvas);
    this.canvas = canvas;
    this.capabilities = capabilitiesFromModelJson(2, modelJson);

    const { default: Cubism2ModelClass } = await import('../cubism2/index.js');
    const runtime = new Cubism2ModelClass();
    runtime.interactive = false;
    this.model = runtime;
    try {
      await runtime.init(
        'live2d',
        modelUrl,
        modelJson as Live2DModelSetting,
      );
    } catch (error) {
      this.destroy();
      throw error;
    }

    if (!runtime.gl || !runtime.live2DMgr.model) {
      this.destroy();
      throw new WidgetError(
        'WEBGL_UNAVAILABLE',
        'WebGL2 is not available for the Cubism 2 model',
      );
    }
    return this.capabilities;
  }

  playMotion(group: string, index?: number): 'started' | 'motion-not-found' {
    const model = this.model?.live2DMgr.model;
    const count = this.capabilities.motions[group] ?? 0;
    if (!model || count === 0) return 'motion-not-found';
    const motionIndex = index === undefined ? Math.floor(Math.random() * count) : index;
    if (motionIndex < 0 || motionIndex >= count) return 'motion-not-found';
    if (!model.modelSetting?.getMotionFile(group, motionIndex)) {
      return 'motion-not-found';
    }
    model.startMotion(group, motionIndex, LAppDefine.PRIORITY_FORCE);
    return 'started';
  }

  setExpression(name: string): 'started' | 'expression-not-found' {
    const model = this.model?.live2DMgr.model;
    if (!model || !model.expressions[name]) return 'expression-not-found';
    model.setExpression(name);
    return 'started';
  }

  destroy(): void {
    if (this.model) {
      try {
        this.model.destroy();
      } catch {
        // Ignore teardown errors from a partially loaded runtime.
      }
      this.model = null;
    }
    this.canvas?.remove();
    this.canvas = null;
  }
}
