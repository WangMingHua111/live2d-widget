import { WidgetError } from '../errors.js';
import { capabilitiesFromModelJson } from './version.js';
export class Cubism5Runtime {
    constructor() {
        this.delegate = null;
        this.canvas = null;
        this.capabilities = { motions: {}, expressions: [] };
    }
    async load(host, modelUrl, modelJson) {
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
                throw new WidgetError('WEBGL_UNAVAILABLE', 'WebGL2 is not available for the Cubism 5 model');
            }
            await delegate.loadModel(modelUrl);
            delegate.run();
        }
        catch (error) {
            this.destroy();
            if (error instanceof WidgetError)
                throw error;
            throw new WidgetError('MODEL_LOAD_FAILED', `Failed to load Cubism 5 model ${modelUrl}`, {
                cause: error,
            });
        }
        return this.capabilities;
    }
    playMotion(group, index) {
        if (!this.delegate)
            return 'motion-not-found';
        return this.delegate.playMotion(group, index);
    }
    setExpression(name) {
        if (!this.delegate)
            return 'expression-not-found';
        return this.delegate.setExpression(name);
    }
    destroy() {
        try {
            this.delegate?.release();
        }
        catch {
        }
        this.delegate = null;
        this.canvas?.remove();
        this.canvas = null;
    }
}
