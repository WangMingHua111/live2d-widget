import type { AppDelegate } from '../cubism5/index.js';
import { WidgetError } from '../errors.js';
import type { ModelCapabilities, ModelRuntime } from './runtime.js';
import { capabilitiesFromModelJson } from './version.js';

export class Cubism5Runtime implements ModelRuntime {
  private delegate: AppDelegate | null = null;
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
    this.capabilities = capabilitiesFromModelJson(5, modelJson);

    const { AppDelegate: Cubism5Delegate } = await import('../cubism5/index.js');
    const delegate = new Cubism5Delegate();
    this.delegate = delegate;

    try {
      delegate.initialize();
      if (!delegate.subdelegates.at(0)) {
        throw new WidgetError(
          'WEBGL_UNAVAILABLE',
          'WebGL2 is not available for the Cubism 5 model',
        );
      }
      await delegate.loadModel(modelUrl);
      delegate.run();
    } catch (error) {
      this.destroy();
      if (error instanceof WidgetError) throw error;
      throw new WidgetError('MODEL_LOAD_FAILED', `Failed to load Cubism 5 model ${modelUrl}`, {
        cause: error,
      });
    }
    return this.capabilities;
  }

  playMotion(group: string, index?: number): 'started' | 'motion-not-found' {
    if (!this.delegate) return 'motion-not-found';
    return this.delegate.playMotion(group, index) as
      | 'started'
      | 'motion-not-found';
  }

  setExpression(name: string): 'started' | 'expression-not-found' {
    if (!this.delegate) return 'expression-not-found';
    return this.delegate.setExpression(name) as
      | 'started'
      | 'expression-not-found';
  }

  destroy(): void {
    try {
      this.delegate?.release();
    } catch {
      // Ignore teardown errors from a partially loaded runtime.
    }
    this.delegate = null;
    this.canvas?.remove();
    this.canvas = null;
  }
}
