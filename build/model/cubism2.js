import { WidgetError } from '../errors.js';
import { capabilitiesFromModelJson } from './version.js';
import LAppDefine from '../cubism2/LAppDefine.js';
export class Cubism2Runtime {
    constructor() {
        this.model = null;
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
        this.capabilities = capabilitiesFromModelJson(2, modelJson);
        const { default: Cubism2ModelClass } = await import('../cubism2/index.js');
        const runtime = new Cubism2ModelClass();
        runtime.interactive = false;
        this.model = runtime;
        try {
            await runtime.init('live2d', modelUrl, modelJson);
        }
        catch (error) {
            this.destroy();
            throw error;
        }
        if (!runtime.gl || !runtime.live2DMgr.model) {
            this.destroy();
            throw new WidgetError('WEBGL_UNAVAILABLE', 'WebGL2 is not available for the Cubism 2 model');
        }
        return this.capabilities;
    }
    playMotion(group, index) {
        const model = this.model?.live2DMgr.model;
        const count = this.capabilities.motions[group] ?? 0;
        if (!model || count === 0)
            return 'motion-not-found';
        const motionIndex = index === undefined ? Math.floor(Math.random() * count) : index;
        if (motionIndex < 0 || motionIndex >= count)
            return 'motion-not-found';
        if (!model.modelSetting?.getMotionFile(group, motionIndex)) {
            return 'motion-not-found';
        }
        model.startMotion(group, motionIndex, LAppDefine.PRIORITY_FORCE);
        return 'started';
    }
    setExpression(name) {
        const model = this.model?.live2DMgr.model;
        if (!model || !model.expressions[name])
            return 'expression-not-found';
        model.setExpression(name);
        return 'started';
    }
    destroy() {
        if (this.model) {
            try {
                this.model.destroy();
            }
            catch {
            }
            this.model = null;
        }
        this.canvas?.remove();
        this.canvas = null;
    }
}
