/**
 * @file Cubism 5 runtime (implements the unified IRuntime strategy).
 *
 * Self-contained runtime on top of the external Cubism Core
 * (live2dcubismcore.min.js): model loading, WebGL rendering with clipping
 * masks, motions, expressions, physics, pose, eye blink, breath, lip sync
 * and pointer interaction. No Cubism SDK Framework dependency.
 * @module runtime/cubism5
 */

import { EventBus } from '../../core/event-bus.js';
import logger from '../../core/logger.js';
import { fetchArrayBuffer } from '../../core/resources.js';
import { Cubism5EyeBlink, Cubism5Breath, Cubism5TargetPoint, Cubism5LipSync, applyLookParameters } from './effects.js';
import { Matrix44, ModelMatrix, ViewMatrix } from './math.js';
import { Cubism5Model } from './model.js';
import { CubismMotion, CubismMotionManager, CubismExpression, CubismExpressionManager } from './motion.js';
import { Cubism5Physics } from './physics.js';
import { Cubism5Pose } from './pose.js';
import { Cubism5Renderer } from './renderer.js';
import { Model3Json } from './settings.js';
import { TextureManager } from './textures.js';
import type { IRuntime, ModelSetting, MotionPriority, RuntimeEvents } from '../types.js';
import { MOTION_PRIORITY } from '../types.js';

const VIEW_SCALE = 1.0;
const VIEW_MAX_SCALE = 2.0;
const VIEW_MIN_SCALE = 0.8;
const VIEW_LOGICAL_MAX = 2.0;
const IDLE_MOTION_GROUP = 'Idle';
const TAP_BODY_MOTION_GROUP = 'TapBody';
const HIT_AREA_HEAD = 'Head';
const HIT_AREA_BODY = 'Body';

function getDirectory(path: string): string {
  return path.substring(0, path.lastIndexOf('/') + 1);
}

/**
 * Drives one Cubism 3+ model on a canvas using only Live2DCubismCore.
 */
export class Cubism5Runtime implements IRuntime {
  public readonly version = 5 as const;
  public readonly events = new EventBus<RuntimeEvents>();

  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;

  private model: Cubism5Model | null = null;
  private settings: Model3Json | null = null;
  private modelHomeDir = '';
  private renderer: Cubism5Renderer | null = null;
  private textureManager: TextureManager | null = null;

  private motionManager = new CubismMotionManager();
  private expressionManager = new CubismExpressionManager();
  private motions = new Map<string, CubismMotion>();
  private expressions = new Map<string, CubismExpression>();
  private physics: Cubism5Physics | null = null;
  private pose: Cubism5Pose | null = null;
  private eyeBlink: Cubism5EyeBlink | null = null;
  private breath = Cubism5Breath.createDefault();
  private targetPoint = new Cubism5TargetPoint();
  private lipSync = new Cubism5LipSync();

  private modelMatrix: ModelMatrix | null = null;
  private viewMatrix = new ViewMatrix();
  private deviceToScreen = new Matrix44();

  private drawFrameId: number | null = null;
  private lastTimeSeconds = 0;
  private needResize = false;
  private resizeObserver: ResizeObserver | null = null;
  private loading = false;
  private destroyed = false;

  private boundMouseMove: ((e: MouseEvent) => void) | null = null;
  private boundMouseOut: ((e: MouseEvent) => void) | null = null;
  private boundPointerDown: ((e: PointerEvent) => void) | null = null;

  // ---------------------------------------------------------------- lifecycle

  async attach(canvas: HTMLCanvasElement): Promise<void> {
    this.canvas = canvas;
    // debug hook (handy for console inspection / automated tests)
    (window as any).__cubism5Runtime = this;
    const gl = canvas.getContext('webgl2', {
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) {
      logger.error('Cubism5: cannot initialize WebGL2. This browser does not support it.');
      throw new Error('WebGL2 is not available');
    }
    this.gl = gl;

    this.resizeCanvas();
    this.setupViewMatrices();
    this.bindEvents();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.startLoop();
  }

  private resizeCanvas(): void {
    const canvas = this.canvas;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    this.gl?.viewport(0, 0, canvas.width, canvas.height);
  }

  private setupViewMatrices(): void {
    const canvas = this.canvas;
    if (!canvas) return;
    const { width, height } = canvas;

    const ratio = width / height;
    const left = -ratio;
    const right = ratio;
    const bottom = -1.0;
    const top = 1.0;

    this.viewMatrix.loadIdentity();
    this.viewMatrix.setScreenRect(left, right, bottom, top);
    this.viewMatrix.scale(VIEW_SCALE, VIEW_SCALE);
    this.viewMatrix.setMaxScale(VIEW_MAX_SCALE);
    this.viewMatrix.setMinScale(VIEW_MIN_SCALE);
    this.viewMatrix.setMaxScreenRect(
      -VIEW_LOGICAL_MAX, VIEW_LOGICAL_MAX, -VIEW_LOGICAL_MAX, VIEW_LOGICAL_MAX
    );

    this.deviceToScreen.loadIdentity();
    if (width > height) {
      const screenW = Math.abs(right - left);
      this.deviceToScreen.scaleRelative(screenW / width, -screenW / width);
    } else {
      const screenH = Math.abs(top - bottom);
      this.deviceToScreen.scaleRelative(screenH / height, -screenH / height);
    }
    this.deviceToScreen.translateRelative(-width * 0.5, -height * 0.5);
  }

  private bindEvents(): void {
    this.boundMouseMove = (e: MouseEvent) => this.onMouseMove(e);
    this.boundMouseOut = () => this.onMouseOut();
    this.boundPointerDown = (e: PointerEvent) => this.onPointerDown(e);

    document.addEventListener('mousemove', this.boundMouseMove, { passive: true });
    document.addEventListener('mouseout', this.boundMouseOut, { passive: true });
    document.addEventListener('pointerdown', this.boundPointerDown, { passive: true });

    if (typeof ResizeObserver !== 'undefined' && this.canvas) {
      this.resizeObserver = new ResizeObserver(() => {
        this.needResize = true;
      });
      this.resizeObserver.observe(this.canvas);
    }
  }

  private unbindEvents(): void {
    if (this.boundMouseMove) document.removeEventListener('mousemove', this.boundMouseMove);
    if (this.boundMouseOut) document.removeEventListener('mouseout', this.boundMouseOut);
    if (this.boundPointerDown) document.removeEventListener('pointerdown', this.boundPointerDown);
    this.boundMouseMove = this.boundMouseOut = this.boundPointerDown = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }

  // ------------------------------------------------------------- model load

  async loadModel(settingPath: string, setting: ModelSetting): Promise<void> {
    if (!this.gl || !this.canvas) {
      throw new Error('Cubism5Runtime.attach() must succeed before loadModel()');
    }
    if (this.loading) {
      logger.warn('Cubism5: still loading, abort.');
      return;
    }
    this.loading = true;
    try {
      this.releaseModel();

      this.modelHomeDir = getDirectory(settingPath);
      this.settings = new Model3Json(setting);

      // moc & core model
      const mocBuffer = await fetchArrayBuffer(this.modelHomeDir + this.settings.mocFile);
      const model = Cubism5Model.create(mocBuffer);
      if (!model) {
        throw new Error(`Failed to create model from ${this.settings.mocFile}`);
      }
      this.model = model;

      // textures (a failing texture degrades gracefully instead of aborting)
      this.textureManager = new TextureManager(this.gl);
      await Promise.all(
        this.settings.textures.map((texturePath, index) =>
          this.textureManager!
            .load(index, this.modelHomeDir + texturePath)
            .catch((err) => {
              logger.error(`Cubism5: failed to load texture ${texturePath}`, err);
              return null;
            })
        )
      );

      // renderer (programs, clipping)
      this.renderer = new Cubism5Renderer(this.gl);
      this.renderer.initialize(model);

      // model matrix from canvas info + Layout
      this.modelMatrix = model.createModelMatrix();
      this.modelMatrix.setupFromLayout(this.settings.layout);

      // physics / pose / expressions
      const tasks: Promise<void>[] = [];
      if (this.settings.physicsFile) {
        tasks.push(
          Cubism5Physics.load(this.modelHomeDir + this.settings.physicsFile).then((physics) => {
            this.physics = physics;
          })
        );
      }
      if (this.settings.poseFile) {
        tasks.push(
          Cubism5Pose.load(this.modelHomeDir + this.settings.poseFile).then((pose) => {
            this.pose = pose;
          })
        );
      }
      for (const expression of this.settings.expressions) {
        tasks.push(
          CubismExpression.load(this.modelHomeDir + expression.file).then((loaded) => {
            if (loaded) this.expressions.set(expression.name, loaded);
          })
        );
      }
      await Promise.all(tasks);

      // eye blink
      if (this.settings.eyeBlinkParameterIds.length > 0) {
        this.eyeBlink = new Cubism5EyeBlink(this.settings.eyeBlinkParameterIds);
      }

      // motions (preload all groups)
      await this.preloadMotions();

      model.saveParameters();
      logger.info(`Cubism5: model ${settingPath} loaded`);
    } finally {
      this.loading = false;
    }
  }

  private async preloadMotions(): Promise<void> {
    const settings = this.settings!;
    const tasks: Promise<void>[] = [];
    for (const group of settings.motionGroups) {
      for (let i = 0; i < settings.getMotionCount(group); ++i) {
        const entry = settings.getMotion(group, i)!;
        tasks.push(
          CubismMotion.load(this.modelHomeDir + entry.file).then((motion) => {
            if (!motion) return;
            motion.setEffectIds(settings.eyeBlinkParameterIds, settings.lipSyncParameterIds);
            if (entry.fadeInTime >= 0.0) motion.fadeInSeconds = entry.fadeInTime;
            if (entry.fadeOutTime >= 0.0) motion.fadeOutSeconds = entry.fadeOutTime;
            this.motions.set(`${group}_${i}`, motion);
          })
        );
      }
    }
    await Promise.all(tasks);
  }

  // ------------------------------------------------------------------- loop

  private startLoop(): void {
    if (this.drawFrameId !== null) return;
    this.lastTimeSeconds = performance.now() / 1000.0;
    const tick = () => {
      this.update();
      if (!this.destroyed) {
        this.drawFrameId = window.requestAnimationFrame(tick);
      }
    };
    this.drawFrameId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.drawFrameId !== null) {
      window.cancelAnimationFrame(this.drawFrameId);
      this.drawFrameId = null;
    }
  }

  private update(): void {
    const gl = this.gl;
    const canvas = this.canvas;
    if (!gl || !canvas) return;
    if (gl.isContextLost()) return;

    if (this.needResize) {
      this.resizeCanvas();
      this.setupViewMatrices();
      this.needResize = false;
    }

    const nowSeconds = performance.now() / 1000.0;
    let deltaTimeSeconds = nowSeconds - this.lastTimeSeconds;
    this.lastTimeSeconds = nowSeconds;
    if (deltaTimeSeconds < 0) deltaTimeSeconds = 0;

    const model = this.model;
    if (model && this.renderer && this.textureManager && !this.loading) {
      this.updateModel(model, deltaTimeSeconds);
      this.render(model);
    } else {
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  private updateModel(model: Cubism5Model, deltaTimeSeconds: number): void {
    model.loadParameters();

    let motionUpdated = false;
    if (this.motionManager.isFinished()) {
      void this.startRandomMotion(IDLE_MOTION_GROUP, 'idle');
    } else {
      motionUpdated = this.motionManager.updateMotion(model, deltaTimeSeconds, () => {
        this.events.emit('motionFinished', {});
      });
    }
    this.expressionManager.updateMotion(model, deltaTimeSeconds);

    model.saveParameters();

    // ordered late updates (SDK CubismUpdateOrder)
    // EyeBlink (200): only when no motion is driving parameters
    if (!motionUpdated && this.eyeBlink) {
      this.eyeBlink.updateParameters(model, deltaTimeSeconds);
    }
    // Drag / look (400)
    this.targetPoint.update(deltaTimeSeconds);
    applyLookParameters(model, this.targetPoint.getX(), this.targetPoint.getY());
    // Breath (500)
    this.breath.updateParameters(model, deltaTimeSeconds);
    // Physics (600)
    this.physics?.evaluate(model, deltaTimeSeconds);
    // Lip sync (700)
    if (this.settings && this.settings.lipSyncParameterIds.length > 0) {
      this.lipSync.apply(model, this.settings.lipSyncParameterIds);
    }
    // Pose (800)
    this.pose?.updateParameters(model, deltaTimeSeconds);

    model.update();
  }

  private render(model: Cubism5Model): void {
    const gl = this.gl!;
    const canvas = this.canvas!;
    const { width, height } = canvas;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0.0, 0.0, 0.0, 0.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const projection = new Matrix44();
    if (model.getCanvasWidth() > 1.0 && width < height) {
      this.modelMatrix?.setWidth(2.0);
      projection.scale(1.0, width / height);
    } else {
      projection.scale(height / width, 1.0);
    }
    projection.multiplyByMatrix(this.viewMatrix);

    const mvp = projection.clone();
    if (this.modelMatrix) {
      mvp.multiplyByMatrix(this.modelMatrix);
    }

    this.renderer!.drawModel(model, mvp, this.textureManager!);
  }

  // -------------------------------------------------------------- interaction

  private toViewCoords(clientX: number, clientY: number): { x: number; y: number } {
    const canvas = this.canvas;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const deviceX = ((clientX - rect.left) / rect.width) * canvas.width;
    const deviceY = ((clientY - rect.top) / rect.height) * canvas.height;
    const screenX = this.deviceToScreen.transformX(deviceX);
    const screenY = this.deviceToScreen.transformY(deviceY);
    return {
      x: this.viewMatrix.invertTransformX(screenX),
      y: this.viewMatrix.invertTransformY(screenY),
    };
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.model) return;
    const { x, y } = this.toViewCoords(e.clientX, e.clientY);
    this.targetPoint.set(x, y);
    if (this.isHit(HIT_AREA_BODY, x, y)) {
      this.events.emit('hoverBody', undefined);
    }
  }

  private onMouseOut(): void {
    this.targetPoint.set(0.0, 0.0);
  }

  private onPointerDown(e: PointerEvent): void {
    if (!this.model) return;
    const { x, y } = this.toViewCoords(e.clientX, e.clientY);
    this.targetPoint.set(x, y);

    if (this.isHit(HIT_AREA_HEAD, x, y)) {
      void this.setExpression();
      this.events.emit('tapHead', undefined);
    } else if (this.isHit(HIT_AREA_BODY, x, y)) {
      void this.startRandomMotion(TAP_BODY_MOTION_GROUP, 'normal');
      this.events.emit('tapBody', undefined);
    }
  }

  private isHit(hitAreaName: string, viewX: number, viewY: number): boolean {
    const model = this.model;
    const settings = this.settings;
    if (!model || !settings || !this.modelMatrix) return false;

    const hitArea = settings.hitAreas.find(
      (area) => area.name.toLowerCase() === hitAreaName.toLowerCase()
    );
    if (!hitArea) return false;

    const drawableIndex = model.getDrawableIndex(hitArea.id);
    if (drawableIndex < 0) return false;
    if (!model.isDrawableVisible(drawableIndex)) return false;
    if (model.getDrawableOpacity(drawableIndex) <= 0) return false;

    const vertexCount = model.getDrawableVertexCount(drawableIndex);
    const vertices = model.getDrawableVertices(drawableIndex);
    if (vertexCount <= 0) return false;

    let left = vertices[0];
    let right = vertices[0];
    let top = vertices[1];
    let bottom = vertices[1];
    for (let j = 1; j < vertexCount; ++j) {
      const x = vertices[j * 2];
      const y = vertices[j * 2 + 1];
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }

    const tx = this.modelMatrix.invertTransformX(viewX);
    const ty = this.modelMatrix.invertTransformY(viewY);
    return left <= tx && tx <= right && top <= ty && ty <= bottom;
  }

  // ------------------------------------------------------------------ motions

  async startMotion(group?: string, index?: number, priority: MotionPriority = 'normal'): Promise<boolean> {
    const settings = this.settings;
    if (!settings) return false;

    let groupName = group;
    if (!groupName) {
      const groups = settings.motionGroups.filter(
        (name) => name !== IDLE_MOTION_GROUP && settings.getMotionCount(name) > 0
      );
      if (groups.length === 0) return false;
      groupName = groups[Math.floor(Math.random() * groups.length)];
    }

    const count = settings.getMotionCount(groupName);
    if (count <= 0) return false;
    const motionIndex = index ?? Math.floor(Math.random() * count);
    if (motionIndex < 0 || motionIndex >= count) return false;

    const priorityValue = MOTION_PRIORITY[priority];
    if (priorityValue === MOTION_PRIORITY.force) {
      this.motionManager.reservePriority = priorityValue;
    } else if (!this.motionManager.reserveMotion(priorityValue)) {
      logger.trace('Cubism5: motion is already running at higher priority.');
      return false;
    }

    const key = `${groupName}_${motionIndex}`;
    let motion = this.motions.get(key);
    if (!motion) {
      const entry = settings.getMotion(groupName, motionIndex);
      if (!entry) {
        this.motionManager.reservePriority = 0;
        return false;
      }
      motion = (await CubismMotion.load(this.modelHomeDir + entry.file)) ?? undefined;
      if (!motion) {
        this.motionManager.reservePriority = 0;
        return false;
      }
      motion.setEffectIds(settings.eyeBlinkParameterIds, settings.lipSyncParameterIds);
      if (entry.fadeInTime >= 0.0) motion.fadeInSeconds = entry.fadeInTime;
      if (entry.fadeOutTime >= 0.0) motion.fadeOutSeconds = entry.fadeOutTime;
      this.motions.set(key, motion);
    }

    // motion sound → lip sync
    const entry = settings.getMotion(groupName, motionIndex);
    if (entry?.sound) {
      void this.lipSync.play(this.modelHomeDir + entry.sound);
    }

    this.motionManager.startMotionPriority(motion, priorityValue);
    return true;
  }

  private async startRandomMotion(group: string, priority: MotionPriority): Promise<boolean> {
    const settings = this.settings;
    if (!settings || settings.getMotionCount(group) === 0) return false;
    const index = Math.floor(Math.random() * settings.getMotionCount(group));
    return this.startMotion(group, index, priority);
  }

  async setExpression(name?: string): Promise<void> {
    if (this.expressions.size === 0) return;
    let expressionName = name;
    if (!expressionName) {
      const names = Array.from(this.expressions.keys());
      expressionName = names[Math.floor(Math.random() * names.length)];
    }
    const expression = this.expressions.get(expressionName);
    if (!expression) {
      logger.warn(`Cubism5: expression ${expressionName} not found`);
      return;
    }
    this.expressionManager.startExpression(expression);
  }

  getMotionGroups(): string[] {
    return this.settings?.motionGroups ?? [];
  }

  getExpressions(): string[] {
    return Array.from(this.expressions.keys());
  }

  hitTest(name: string, x: number, y: number): boolean {
    const { x: viewX, y: viewY } = this.toViewCoords(x, y);
    return this.isHit(name, viewX, viewY);
  }

  setDrag(x: number, y: number): void {
    this.targetPoint.set(x, y);
  }

  lookFront(): void {
    this.targetPoint.set(0.0, 0.0);
  }

  adjustScale(factor: number): void {
    this.viewMatrix.adjustScale(0, 0, factor);
  }

  snapshot(): string | null {
    try {
      return this.canvas?.toDataURL() ?? null;
    } catch (err) {
      logger.warn('Cubism5: snapshot failed', err);
      return null;
    }
  }

  // ----------------------------------------------------------------- teardown

  releaseModel(): void {
    this.lipSync.stop();
    this.motionManager.stopAllMotions();
    this.expressionManager.stopAllMotions();
    this.motions.clear();
    this.expressions.clear();
    this.physics = null;
    this.pose = null;
    this.eyeBlink = null;

    this.renderer?.release();
    this.renderer = null;
    this.textureManager?.release();
    this.textureManager = null;

    this.model?.release();
    this.model = null;
    this.settings = null;
    this.modelMatrix = null;
  }

  destroy(): void {
    this.destroyed = true;
    this.stopLoop();
    this.unbindEvents();
    this.releaseModel();
    this.lipSync.release();
    this.events.clear();
    this.canvas = null;
    this.gl = null;
  }
}

export default Cubism5Runtime;
