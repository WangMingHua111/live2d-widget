/* global document, window */
/**
 * @file Cubism 2 canvas/controller model.
 * @module runtime/cubism2/cubism2-model
 */

import { L2DMatrix44, L2DTargetPoint, L2DViewMatrix } from './Live2DFramework.js';
import LAppDefine from './LAppDefine.js';
import MatrixStack from './utils/MatrixStack.js';
import LAppLive2DManager from './LAppLive2DManager.js';
import logger from '../../core/logger.js';
import type { EventBus } from '../../core/event-bus.js';
import type { RuntimeEvents } from '../types.js';
import type { Live2DModelSetting, Matrix44, TargetPoint, ViewMatrix } from './types.js';

function normalizePoint(x: number, y: number, x0: number, y0: number, w: number, h: number) {
  const dx = x - x0;
  const dy = y - y0;

  let targetX, targetY;

  if (dx >= 0) {
    targetX = dx / (w - x0);
  } else {
    targetX = dx / x0;
  }
  if (dy >= 0) {
    targetY = dy / (h - y0);
  } else {
    targetY = dy / y0;
  }
  return {
    vx: targetX,
    vy: -targetY
  };
}

/**
 * Drives one Cubism 2 model on a canvas: WebGL context, render loop,
 * pointer interaction and view matrices.
 */
class Cubism2Model {
  public live2DMgr: LAppLive2DManager;
  public isDrawStart: boolean;
  public gl: WebGL2RenderingContext | null;
  public canvas: HTMLCanvasElement | null;
  private events: EventBus<RuntimeEvents> | null;
  private dragMgr: TargetPoint | null;
  private viewMatrix: ViewMatrix | null;
  private projMatrix: Matrix44 | null;
  private deviceToScreen: Matrix44 | null;
  private oldLen: number;
  private _boundMouseEvent: (event: MouseEvent | WheelEvent) => void;
  private _boundTouchEvent: (event: TouchEvent) => void;
  private _drawFrameId: number | null = null;

  constructor(events: EventBus<RuntimeEvents> | null = null) {
    this.live2DMgr = new LAppLive2DManager();

    this.isDrawStart = false;

    this.gl = null;
    this.canvas = null;
    this.events = events;

    this.dragMgr = null; /*new L2DTargetPoint();*/
    this.viewMatrix = null; /*new L2DViewMatrix();*/
    this.projMatrix = null; /*new L2DMatrix44()*/
    this.deviceToScreen = null; /*new L2DMatrix44();*/

    this.oldLen = 0;

    this._boundMouseEvent = this.mouseEvent.bind(this);
    this._boundTouchEvent = this.touchEvent.bind(this);
  }

  private bindCanvasEvents() {
    if (!this.canvas) return;

    this.canvas.addEventListener('mousewheel', this._boundMouseEvent, false);
    this.canvas.addEventListener('click', this._boundMouseEvent, false);

    document.addEventListener('mousemove', this._boundMouseEvent, false);

    document.addEventListener('mouseout', this._boundMouseEvent, false);
    this.canvas.addEventListener('contextmenu', this._boundMouseEvent, false);

    this.canvas.addEventListener('touchstart', this._boundTouchEvent, false);
    this.canvas.addEventListener('touchend', this._boundTouchEvent, false);
    this.canvas.addEventListener('touchmove', this._boundTouchEvent, false);
  }

  private unbindCanvasEvents() {
    if (!this.canvas) return;

    this.canvas.removeEventListener('mousewheel', this._boundMouseEvent, false);
    this.canvas.removeEventListener('click', this._boundMouseEvent, false);
    document.removeEventListener('mousemove', this._boundMouseEvent, false);
    document.removeEventListener('mouseout', this._boundMouseEvent, false);
    this.canvas.removeEventListener('contextmenu', this._boundMouseEvent, false);

    this.canvas.removeEventListener('touchstart', this._boundTouchEvent, false);
    this.canvas.removeEventListener('touchend', this._boundTouchEvent, false);
    this.canvas.removeEventListener('touchmove', this._boundTouchEvent, false);
  }

  /**
   * Bind a canvas element, create the WebGL context and view matrices.
   * @param canvas - Target canvas.
   */
  async attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindCanvasEvents();

    const width = canvas.width;
    const height = canvas.height;

    this.dragMgr = new L2DTargetPoint() as TargetPoint;

    const ratio = height / width;
    const left = LAppDefine.VIEW_LOGICAL_LEFT;
    const right = LAppDefine.VIEW_LOGICAL_RIGHT;
    const bottom = -ratio;
    const top = ratio;

    this.viewMatrix = new L2DViewMatrix() as ViewMatrix;

    this.viewMatrix.setScreenRect(left, right, bottom, top);

    this.viewMatrix.setMaxScreenRect(
      LAppDefine.VIEW_LOGICAL_MAX_LEFT,
      LAppDefine.VIEW_LOGICAL_MAX_RIGHT,
      LAppDefine.VIEW_LOGICAL_MAX_BOTTOM,
      LAppDefine.VIEW_LOGICAL_MAX_TOP,
    );

    this.viewMatrix.setMaxScale(LAppDefine.VIEW_MAX_SCALE);
    this.viewMatrix.setMinScale(LAppDefine.VIEW_MIN_SCALE);

    this.projMatrix = new L2DMatrix44() as Matrix44;
    this.projMatrix.multScale(1, width / height);

    this.deviceToScreen = new L2DMatrix44() as Matrix44;
    this.deviceToScreen.multTranslate(-width / 2.0, -height / 2.0);
    this.deviceToScreen.multScale(2 / width, -2 / width);

    // https://stackoverflow.com/questions/26783586/canvas-todataurl-returns-blank-image
    this.gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!this.gl) {
      logger.error('Failed to create WebGL context.');
      return;
    }

    Live2D.setGL(this.gl);

    this.gl.clearColor(0.0, 0.0, 0.0, 0.0);
  }

  /**
   * Load a model from a setting JSON and start the render loop.
   * @param modelSettingPath - Setting JSON URL (base for relative paths).
   * @param modelSetting - Parsed setting JSON.
   */
  async loadModel(modelSettingPath: string, modelSetting: Live2DModelSetting) {
    if (!this.gl) {
      logger.error('attach() must succeed before loadModel().');
      return;
    }
    await this.changeModelWithJSON(modelSettingPath, modelSetting);
    this.startDraw();
  }

  destroy() {
    // 1. Unbind canvas events
    this.unbindCanvasEvents();

    // 2. Stop animation
    if (this._drawFrameId) {
      window.cancelAnimationFrame(this._drawFrameId);
      this._drawFrameId = null;
    }
    this.isDrawStart = false;

    // 3. Release Live2D related resources
    const releasableManager = this.live2DMgr as LAppLive2DManager & { release?: () => void };
    if (typeof releasableManager.release === 'function') {
      releasableManager.release();
    }

    // 4. Clear references to assist GC
    this.canvas = null;
    this.gl = null;
    this.events = null;
    this.dragMgr = null;
    this.viewMatrix = null;
    this.projMatrix = null;
    this.deviceToScreen = null;
  }

  startDraw() {
    if (!this.isDrawStart) {
      this.isDrawStart = true;
      const tick = () => {
        this.draw();
        this._drawFrameId = window.requestAnimationFrame(tick);
      };
      tick();
    }
  }

  stopDraw() {
    if (this._drawFrameId) {
      window.cancelAnimationFrame(this._drawFrameId);
      this._drawFrameId = null;
    }
    this.isDrawStart = false;
  }

  draw() {
    if (!this.dragMgr || !this.gl || !this.projMatrix || !this.viewMatrix) return;

    MatrixStack.reset();
    MatrixStack.loadIdentity();

    this.dragMgr.update();
    this.live2DMgr.setDrag(this.dragMgr.getX(), this.dragMgr.getY());

    this.gl.clear(this.gl.COLOR_BUFFER_BIT);

    MatrixStack.multMatrix(this.projMatrix.getArray());
    MatrixStack.multMatrix(this.viewMatrix.getArray());
    MatrixStack.push();

    const model = this.live2DMgr.getModel();

    if (model == null) return;

    if (model.initialized && !model.updating) {
      model.update();
      model.draw(this.gl);
    }

    MatrixStack.pop();
  }

  async changeModel(modelSettingPath: string) {
    if (!this.gl) return;
    await this.live2DMgr.changeModel(this.gl, modelSettingPath);
  }

  async changeModelWithJSON(modelSettingPath: string, modelSetting: Live2DModelSetting) {
    if (!this.gl) return;
    await this.live2DMgr.changeModelWithJSON(this.gl, modelSettingPath, modelSetting);
  }

  modelScaling(scale: number) {
    if (!this.viewMatrix) return;
    const isMaxScale = this.viewMatrix.isMaxScale();
    const isMinScale = this.viewMatrix.isMinScale();

    this.viewMatrix.adjustScale(0, 0, scale);

    if (!isMaxScale) {
      if (this.viewMatrix.isMaxScale()) {
        this.live2DMgr.maxScaleEvent();
      }
    }

    if (!isMinScale) {
      if (this.viewMatrix.isMinScale()) {
        this.live2DMgr.minScaleEvent();
      }
    }
  }

  modelTurnHead(event: MouseEvent | Touch) {
    if (!this.canvas || !this.dragMgr) return;
    const rect = this.canvas.getBoundingClientRect();

    const { vx, vy } = normalizePoint(event.clientX, event.clientY, rect.left + rect.width / 2, rect.top + rect.height / 2, window.innerWidth, window.innerHeight);

    logger.trace(
      'onMouseDown device( x:' +
      event.clientX +
      ' y:' +
      event.clientY +
      ' ) view( x:' +
      vx +
      ' y:' +
      vy +
      ')',
    );

    this.dragMgr.setPoint(vx, vy);
    this.live2DMgr.tapEvent(vx, vy);

    if (this.live2DMgr.model?.hitTest(LAppDefine.HIT_AREA_BODY, vx, vy)) {
      this.events?.emit('tapBody', undefined);
    }
  }

  followPointer(event: MouseEvent | Touch) {
    if (!this.canvas || !this.dragMgr) return;
    const rect = this.canvas.getBoundingClientRect();

    const { vx, vy } = normalizePoint(event.clientX, event.clientY, rect.left + rect.width / 2, rect.top + rect.height / 2, window.innerWidth, window.innerHeight);

    logger.trace(
      'onMouseMove device( x:' +
      event.clientX +
      ' y:' +
      event.clientY +
      ' ) view( x:' +
      vx +
      ' y:' +
      vy +
      ')',
    );

    this.dragMgr.setPoint(vx, vy);

    if (this.live2DMgr.model?.hitTest(LAppDefine.HIT_AREA_BODY, vx, vy)) {
      this.events?.emit('hoverBody', undefined);
    }
  }

  lookFront() {
    this.dragMgr?.setPoint(0, 0);
  }

  /**
   * Set the normalized drag target directly (range [-1, 1]).
   * @param vx - Horizontal target.
   * @param vy - Vertical target.
   */
  setDragTarget(vx: number, vy: number) {
    this.dragMgr?.setPoint(vx, vy);
  }

  mouseEvent(e: MouseEvent | WheelEvent) {
    e.preventDefault();

    if (e.type == 'mousewheel') {
      if ((e as WheelEvent & { wheelDelta: number }).wheelDelta > 0) this.modelScaling(1.1);
      else this.modelScaling(0.9);
    } else if (e.type == 'click' || e.type == 'contextmenu') {
      this.modelTurnHead(e);
    } else if (e.type == 'mousemove') {
      this.followPointer(e);
    } else if (e.type == 'mouseout') {
      this.lookFront();
    }
  }

  touchEvent(e: TouchEvent) {
    e.preventDefault();

    const touch = e.touches[0];

    if (e.type == 'touchstart') {
      if (e.touches.length == 1) this.modelTurnHead(touch);
    } else if (e.type == 'touchmove') {
      this.followPointer(touch);

      if (e.touches.length == 2) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];

        const len =
          Math.pow(touch1.pageX - touch2.pageX, 2) +
          Math.pow(touch1.pageY - touch2.pageY, 2);
        if (this.oldLen - len < 0) this.modelScaling(1.025);
        else this.modelScaling(0.975);

        this.oldLen = len;
      }
    } else if (e.type == 'touchend') {
      this.lookFront();
    }
  }

  transformViewX(deviceX: number): number {
    if (!this.deviceToScreen || !this.viewMatrix) return 0;
    const screenX = this.deviceToScreen.transformX(deviceX);
    return this.viewMatrix.invertTransformX(screenX);
  }

  transformViewY(deviceY: number): number {
    if (!this.deviceToScreen || !this.viewMatrix) return 0;
    const screenY = this.deviceToScreen.transformY(deviceY);
    return this.viewMatrix.invertTransformY(screenY);
  }

  transformScreenX(deviceX: number): number {
    return this.deviceToScreen?.transformX(deviceX) ?? 0;
  }

  transformScreenY(deviceY: number): number {
    return this.deviceToScreen?.transformY(deviceY) ?? 0;
  }
}

export default Cubism2Model;
