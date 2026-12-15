import { LAppDelegate } from '@demo/lappdelegate.js';
import { LAppSubdelegate } from '@demo/lappsubdelegate.js';
import * as LAppDefine from '@demo/lappdefine.js';
import { LAppModel } from '@demo/lappmodel.js';
import { LAppPal } from '@demo/lapppal';
LAppPal.printMessage = () => { };
const COMPLETE_SETUP_STATE = 22;
const MODEL_LOAD_TIMEOUT = 15000;
class AppSubdelegate extends LAppSubdelegate {
    initialize(canvas) {
        const context = canvas.getContext('webgl2', {
            premultipliedAlpha: true,
            preserveDrawingBuffer: true,
        });
        if (!context)
            return false;
        this._glManager._gl = context;
        this._canvas = canvas;
        if (LAppDefine.CanvasSize === 'auto') {
            this.resizeCanvas();
        }
        else {
            canvas.width = LAppDefine.CanvasSize.width;
            canvas.height = LAppDefine.CanvasSize.height;
        }
        this._textureManager.setGlManager(this._glManager);
        const textureManager = this._textureManager;
        const createTexture = textureManager.createTextureFromPngFile.bind(textureManager);
        textureManager.createTextureFromPngFile = (fileName, usePremultiply, callback) => {
            const NativeImage = window.Image;
            window.Image = class extends NativeImage {
                constructor(...args) {
                    super(...args);
                    this.crossOrigin = 'anonymous';
                }
            };
            try {
                createTexture(fileName, usePremultiply, callback);
            }
            finally {
                window.Image = NativeImage;
            }
        };
        const gl = this._glManager.getGl();
        if (!this._frameBuffer) {
            this._frameBuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this._view.initialize(this);
        this._view._gear = {
            render: () => { },
            isHit: () => { },
            release: () => { },
        };
        this._view._back = {
            render: () => { },
            release: () => { },
        };
        this._live2dManager._subdelegate = this;
        this._resizeObserver = new window.ResizeObserver((entries, observer) => this.resizeObserverCallback.call(this, entries, observer));
        this._resizeObserver.observe(this._canvas);
        return true;
    }
    onResize() {
        this.resizeCanvas();
        this._view.initialize(this);
    }
    update() {
        if (this._glManager.getGl().isContextLost())
            return;
        if (this._needResize) {
            this.onResize();
            this._needResize = false;
        }
        const gl = this._glManager.getGl();
        gl.clearColor(0, 0, 0, 0);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.clearDepth(1.0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this._view.render();
    }
}
export class AppDelegate extends LAppDelegate {
    constructor() {
        super();
        this._drawFrameId = null;
        this._readyTimer = null;
        this._released = false;
    }
    initializeEventListener() { }
    releaseEventListener() { }
    initializeSubdelegates() {
        const canvas = document.getElementById('live2d');
        if (!canvas)
            throw new Error('Canvas #live2d was not created');
        this._canvases.pushBack(canvas);
        const subdelegate = new AppSubdelegate();
        if (!subdelegate.initialize(canvas)) {
            throw new Error('WebGL2 is not available');
        }
        this._subdelegates.pushBack(subdelegate);
    }
    async loadModel(modelSettingPath) {
        const subdelegate = this._subdelegates.at(0);
        if (!subdelegate)
            throw new Error('Live2D runtime is not initialized');
        const manager = subdelegate.getLive2DManager();
        const previous = manager._models;
        for (let i = 0; i < previous.getSize(); i++) {
            previous.at(i)?.release?.();
        }
        previous.clear();
        const separator = modelSettingPath.lastIndexOf('/');
        const modelPath = separator >= 0 ? modelSettingPath.slice(0, separator + 1) : '';
        const modelJsonName = separator >= 0 ? modelSettingPath.slice(separator + 1) : modelSettingPath;
        const instance = new LAppModel();
        instance.setSubdelegate(manager._subdelegate);
        manager._models.pushBack(instance);
        instance.loadAssets(modelPath, modelJsonName);
        await this.waitForModel(manager);
    }
    waitForModel(manager) {
        return new Promise((resolve, reject) => {
            const startedAt = Date.now();
            const check = () => {
                if (this._released) {
                    reject(new Error('Runtime released while loading the model'));
                    return;
                }
                const model = manager._models.at(0);
                if (model && model.getModel() && model._state === COMPLETE_SETUP_STATE) {
                    resolve();
                    return;
                }
                if (Date.now() - startedAt >= MODEL_LOAD_TIMEOUT) {
                    reject(new Error('Timed out loading the Cubism 5 model'));
                    return;
                }
                this._readyTimer = setTimeout(check, 50);
            };
            check();
        });
    }
    playMotion(group, index) {
        const model = this.currentModel();
        const setting = model?._modelSetting;
        if (!model || !setting)
            return 'motion-not-found';
        const count = setting.getMotionCount(group);
        if (!count)
            return 'motion-not-found';
        const motionIndex = index === undefined ? Math.floor(Math.random() * count) : index;
        if (motionIndex < 0 || motionIndex >= count)
            return 'motion-not-found';
        model.startMotion(group, motionIndex, LAppDefine.PriorityForce);
        return 'started';
    }
    setExpression(name) {
        const model = this.currentModel();
        if (!model || model._expressions.getValue(name) == null) {
            return 'expression-not-found';
        }
        model.setExpression(name);
        return 'started';
    }
    currentModel() {
        const manager = this._subdelegates.at(0)?.getLive2DManager();
        return manager?._models.at(0) ?? null;
    }
    run() {
        if (this._drawFrameId !== null)
            return;
        const loop = () => {
            if (this._released)
                return;
            LAppPal.updateTime();
            for (let i = 0; i < this._subdelegates.getSize(); i++) {
                this._subdelegates.at(i).update();
            }
            this._drawFrameId = window.requestAnimationFrame(loop);
        };
        loop();
    }
    stop() {
        if (this._drawFrameId !== null) {
            window.cancelAnimationFrame(this._drawFrameId);
            this._drawFrameId = null;
        }
    }
    release() {
        this._released = true;
        if (this._readyTimer !== null) {
            clearTimeout(this._readyTimer);
            this._readyTimer = null;
        }
        this.stop();
        for (let i = 0; i < this._subdelegates.getSize(); i++) {
            const subdelegate = this._subdelegates.at(i);
            try {
                const manager = subdelegate.getLive2DManager();
                if (manager) {
                    for (let j = 0; j < manager._models.getSize(); j++) {
                        manager._models.at(j)?.release?.();
                    }
                }
            }
            catch {
            }
            subdelegate.release();
        }
        this._subdelegates.clear();
        this._canvases.clear();
        this._cubismOption = null;
    }
    get subdelegates() {
        return this._subdelegates;
    }
}
