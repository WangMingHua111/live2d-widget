/**
 * @file The Widget facade: the object returned by `initWidget`, exposing
 * every internal capability (messages, motions, expressions, model and
 * texture switching, events, lifecycle).
 * @module widget/widget
 */

import { EventBus } from '../core/event-bus.js';
import logger from '../core/logger.js';
import { fetchJson } from '../core/resources.js';
import { StateStore, STORAGE_KEYS } from '../core/state-store.js';
import { ModelService } from '../domain/model-service.js';
import type { ModelInfo, ResolvedModel, Tips, WidgetConfig } from '../domain/types.js';
import { RuntimeFactory, detectModelVersion } from '../runtime/factory.js';
import type { IRuntime, MotionPriority } from '../runtime/types.js';
import { DragController } from '../ui/drag-controller.js';
import { MessageBubble, type MessageOptions } from '../ui/message-bubble.js';
import { WidgetShell } from '../ui/shell.js';
import { TipsController } from '../ui/tips-controller.js';

/** Events emitted by the widget. */
export type WidgetEvents = {
  /** The model body was tapped / clicked. */
  tapBody: undefined;
  /** The model head was tapped / clicked. */
  tapHead: undefined;
  /** The pointer hovers over the model body. */
  hoverBody: undefined;
  /** A motion finished playing. */
  motionFinished: { group?: string };
  /** A new model was loaded. */
  modelChanged: { modelId: number; textureId: number; settingPath: string; version: 2 | 3 };
  /** A new texture (skin) was loaded. */
  textureChanged: { modelId: number; textureId: number; settingPath: string };
  /** A message was shown in the bubble. */
  messageShown: { text: string };
  /** The widget was hidden. */
  hidden: undefined;
  /** The widget was destroyed. */
  destroyed: undefined;
};

export interface ChangeOptions {
  /** Skip the built-in success/fail message. */
  silent?: boolean;
}

const QUIT_MEMORY_MS = 86400000;

/**
 * Facade over shell, message bubble, model service and runtimes.
 * Create instances through `initWidget` (see widget/builder).
 */
export class Widget {
  /** Widget-level event bus. */
  public readonly events = new EventBus<WidgetEvents>();

  private mounted = false;
  private destroyedFlag = false;

  private bubble: MessageBubble | null = null;
  private tips: Tips | null = null;
  private tipsController: TipsController | null = null;
  private modelService: ModelService | null = null;
  private runtimeFactory: RuntimeFactory | null = null;
  private dragController: DragController | null = null;

  private runtime: IRuntime | null = null;
  private runtimeVersion: 2 | 3 | null = null;
  private currentSettingPath: string | null = null;
  private loading = false;
  private runtimeDisposers: (() => void)[] = [];

  constructor(
    private readonly config: WidgetConfig,
    private readonly shell: WidgetShell,
    private readonly store: StateStore
  ) {}

  /** Whether the widget DOM is mounted and a model can be shown. */
  get isMounted(): boolean {
    return this.mounted;
  }

  /** Whether the widget was destroyed. */
  get isDestroyed(): boolean {
    return this.destroyedFlag;
  }

  /** Internal: called by the toggle button. */
  async onToggleClick(): Promise<void> {
    if (this.destroyedFlag) return;
    if (!this.mounted) {
      await this.wake();
    } else {
      this.show();
    }
  }

  /**
   * Mount the DOM, load the tips configuration and the first model.
   * @internal
   */
  async wake(): Promise<void> {
    if (this.mounted || this.destroyedFlag) return;
    this.mounted = true;
    this.store.remove(STORAGE_KEYS.waifuDisplay);

    const elements = this.shell.mount();
    this.bubble = new MessageBubble(elements.tips, this.events);

    if (this.config.waifuPath) {
      this.tips = await fetchJson<Tips>(this.config.waifuPath, false);
      if (this.tips) {
        this.tipsController = new TipsController(this.tips, this.bubble);
        this.tipsController.start();
        this.tipsController.showWelcome();
      } else {
        logger.warn(`Failed to load tips config from ${this.config.waifuPath}`);
      }
    }

    this.runtimeFactory = new RuntimeFactory({
      cubism2Path: this.config.cubism2Path,
      cubism5Path: this.config.cubism5Path,
    });
    if (typeof this.config.motionVolume === 'number') {
      // forwarded lazily to the Cubism5 runtime when created
    }

    try {
      this.modelService = await ModelService.create(this.config, this.tips?.models ?? [], this.store);
      const resolved = await this.modelService.resolveCurrent();
      if (resolved) {
        await this.applyModel(resolved, { silent: false, kind: 'model' });
      } else {
        logger.error('No model could be resolved from the configuration.');
      }
    } catch (err) {
      logger.error('Failed to initialize models', err);
    }

    if (this.config.drag) {
      this.dragController = new DragController(elements.root, elements.canvas);
    }

    this.shell.activate();
  }

  // ------------------------------------------------------------------ messages

  /**
   * Subscribe to a widget event.
   * @param event - Event name (see WidgetEvents).
   * @param handler - Callback receiving the event payload.
   * @returns Unsubscribe function.
   */
  on<K extends keyof WidgetEvents>(
    event: K,
    handler: (payload: WidgetEvents[K]) => void
  ): () => void {
    return this.events.on(event, handler);
  }

  /**
   * Subscribe to a widget event once.
   */
  once<K extends keyof WidgetEvents>(
    event: K,
    handler: (payload: WidgetEvents[K]) => void
  ): () => void {
    return this.events.once(event, handler);
  }

  /**
   * Unsubscribe a widget event handler.
   */
  off<K extends keyof WidgetEvents>(
    event: K,
    handler: (payload: WidgetEvents[K]) => void
  ): void {
    this.events.off(event, handler);
  }

  /**
   * Show a message in the bubble.
   * @param text - Message text or list of texts (randomly selected).
   */
  showMessage(text: string | string[], options: MessageOptions = {}): void {
    this.bubble?.show(text, options);
  }

  // ------------------------------------------------------- motions/expressions

  /**
   * Trigger a motion on the current model.
   * @param group - Motion group (e.g. 'TapBody'); random group when omitted.
   * @param index - Motion index in the group; random when omitted.
   * @param priority - 'idle' | 'normal' | 'force' (default 'normal').
   */
  async motion(group?: string, index?: number, priority: MotionPriority = 'normal'): Promise<boolean> {
    if (!this.runtime) return false;
    return this.runtime.startMotion(group, index, priority);
  }

  /**
   * Trigger an expression on the current model.
   * @param name - Expression name; random when omitted.
   */
  async expression(name?: string): Promise<void> {
    if (!this.runtime) return;
    await this.runtime.setExpression(name);
  }

  // ------------------------------------------------------------- model/skins

  /**
   * Switch the model by list id, or load a model setting URL directly.
   */
  async setModel(idOrPath: number | string, options: ChangeOptions = {}): Promise<void> {
    if (!this.modelService) return;
    let resolved: ResolvedModel | null;
    if (typeof idOrPath === 'number') {
      resolved = await this.modelService.setModelById(idOrPath);
      if (!resolved) {
        logger.warn(`setModel: id ${idOrPath} out of range`);
        return;
      }
    } else {
      resolved = await this.modelService.resolveByPath(idOrPath);
      if (!resolved) {
        logger.warn(`setModel: failed to load ${idOrPath}`);
        return;
      }
    }
    await this.applyModel(resolved, { silent: options.silent ?? false, kind: 'model' });
  }

  /**
   * Switch to the next model in the list.
   */
  async nextModel(options: ChangeOptions = {}): Promise<void> {
    if (!this.modelService) return;
    const resolved = await this.modelService.nextModel();
    if (!resolved) return;
    await this.applyModel(resolved, { silent: options.silent ?? false, kind: 'model' });
  }

  /**
   * Switch the texture (skin) by id, or load a setting URL directly.
   */
  async setTexture(idOrPath: number | string, options: ChangeOptions = {}): Promise<void> {
    if (!this.modelService) return;
    let resolved: ResolvedModel | null;
    if (typeof idOrPath === 'number') {
      resolved = await this.modelService.setTextureById(idOrPath);
      if (!resolved) {
        this.showBuiltinMessage(this.tips?.message.changeFail, options, 10);
        return;
      }
    } else {
      resolved = await this.modelService.resolveByPath(idOrPath);
      if (!resolved) {
        this.showBuiltinMessage(this.tips?.message.changeFail, options, 10);
        return;
      }
    }
    await this.applyModel(resolved, { silent: options.silent ?? false, kind: 'texture' });
  }

  /**
   * Switch to a random other texture (skin) of the current model.
   */
  async randomTexture(options: ChangeOptions = {}): Promise<void> {
    if (!this.modelService) return;
    const resolved = await this.modelService.randomTexture();
    if (!resolved) {
      this.showBuiltinMessage(this.tips?.message.changeFail, options, 10);
      return;
    }
    await this.applyModel(resolved, { silent: options.silent ?? false, kind: 'texture' });
  }

  /**
   * Snapshot of the current state for programmatic consumers.
   */
  getModelInfo(): ModelInfo {
    return {
      modelId: this.modelService?.modelId ?? -1,
      textureId: this.modelService?.textureId ?? -1,
      version: this.runtime ? (this.runtimeVersion === 2 ? 2 : 5) : null,
      modelCount: this.modelService?.modelCount ?? 0,
      motionGroups: this.runtime?.getMotionGroups() ?? [],
      expressions: this.runtime?.getExpressions() ?? [],
      settingPath: this.currentSettingPath,
    };
  }

  // ------------------------------------------------------------- interaction

  /**
   * Multiply the current view scale (e.g. 1.1 zoom in, 0.9 zoom out).
   */
  adjustScale(factor: number): void {
    this.runtime?.adjustScale(factor);
  }

  /**
   * Set the normalized drag target (face following), range [-1, 1].
   */
  setDrag(x: number, y: number): void {
    this.runtime?.setDrag(x, y);
  }

  /**
   * Reset the drag target so the model looks straight ahead.
   */
  lookFront(): void {
    this.runtime?.lookFront();
  }

  /**
   * Hit test against a named hit area using page (client) coordinates.
   */
  hitTest(name: string, x: number, y: number): boolean {
    return this.runtime?.hitTest(name, x, y) ?? false;
  }

  /**
   * Export the current frame as a PNG data URL.
   * Shows the built-in photo message unless `silent` is set.
   */
  photo(options: ChangeOptions = {}): string | null {
    this.showBuiltinMessage(this.tips?.message.photo, options, 9);
    return this.runtime?.snapshot() ?? null;
  }

  // ---------------------------------------------------------------- lifecycle

  /**
   * Hide the widget with the goodbye message and remember the quit time so
   * the toggle button restores it.
   */
  hide(options: ChangeOptions = {}): void {
    if (!this.mounted) return;
    this.store.setString(STORAGE_KEYS.waifuDisplay, Date.now().toString());
    this.showBuiltinMessage(this.tips?.message.goodbye, { silent: options.silent ?? false }, 11);
    this.shell.hide(true);
    setTimeout(() => this.shell.showToggle(), 3000);
    this.events.emit('hidden', undefined);
  }

  /**
   * Show the widget again after `hide()`.
   */
  show(): void {
    if (!this.mounted) return;
    this.store.remove(STORAGE_KEYS.waifuDisplay);
    this.shell.hideToggle();
    this.shell.show();
  }

  /**
   * Permanently disable the widget until localStorage is cleared.
   */
  disable(): void {
    this.store.setString(STORAGE_KEYS.waifuDisabled, 'true');
    this.store.remove(STORAGE_KEYS.waifuDisplay);
    this.destroy();
  }

  /**
   * Tear everything down: stop runtimes, remove listeners and DOM nodes.
   */
  destroy(): void {
    if (this.destroyedFlag) return;
    this.destroyedFlag = true;

    for (const dispose of this.runtimeDisposers) dispose();
    this.runtimeDisposers = [];
    this.runtime?.destroy();
    this.runtime = null;
    this.runtimeVersion = null;

    this.tipsController?.dispose();
    this.tipsController = null;
    this.dragController?.destroy();
    this.dragController = null;
    this.bubble?.clear();
    this.bubble = null;

    this.shell.destroy();
    this.events.emit('destroyed', undefined);
    this.events.clear();
    this.mounted = false;
  }

  /**
   * Whether the widget was recently quit and should stay dormant until the
   * toggle button is clicked.
   * @internal
   */
  static wasRecentlyQuit(store: StateStore): boolean {
    const value = store.getString(STORAGE_KEYS.waifuDisplay);
    return !!value && Date.now() - Number(value) <= QUIT_MEMORY_MS;
  }

  // ------------------------------------------------------------------ private

  private showBuiltinMessage(
    text: string | string[] | undefined,
    options: ChangeOptions,
    priority: number
  ): void {
    if (options.silent || !text || !this.bubble) return;
    this.bubble.show(text, { timeout: 4000, priority });
  }

  private async applyModel(
    resolved: ResolvedModel,
    opts: { silent: boolean; kind: 'model' | 'texture' }
  ): Promise<void> {
    if (this.loading) {
      logger.warn('Still loading a model. Abort.');
      return;
    }
    this.loading = true;
    try {
      const version = detectModelVersion(resolved.setting);
      const elements = this.shell.get();
      if (!elements) return;

      if (!this.runtime || this.runtimeVersion !== version) {
        // switch runtime implementation (destroys the previous one)
        for (const dispose of this.runtimeDisposers) dispose();
        this.runtimeDisposers = [];
        this.runtime?.destroy();
        this.runtime = this.runtimeFactory
          ? await this.runtimeFactory.create(resolved.setting)
          : null;
        if (!this.runtime) return;
        if (this.runtime.version === 5 && typeof this.config.motionVolume === 'number') {
          (this.runtime as any).setMotionVolume?.(this.config.motionVolume);
        }
        await this.runtime.attach(elements.canvas);
        this.wireRuntimeEvents(this.runtime);
        this.runtimeVersion = version;
      }

      await this.runtime.loadModel(resolved.settingPath, resolved.setting);
      this.currentSettingPath = resolved.settingPath;

      const info = {
        modelId: this.modelService?.modelId ?? -1,
        textureId: this.modelService?.textureId ?? -1,
        settingPath: resolved.settingPath,
      };
      if (opts.kind === 'model') {
        this.events.emit('modelChanged', { ...info, version });
        if (resolved.message) {
          this.showBuiltinMessage(resolved.message, opts, 10);
        }
      } else {
        this.events.emit('textureChanged', info);
        this.showBuiltinMessage(this.tips?.message.changeSuccess, opts, 10);
      }
      logger.info(`Model ${resolved.settingPath} (Cubism version ${version}) loaded`);
    } catch (err) {
      logger.error('Failed to load model', err);
    } finally {
      this.loading = false;
    }
  }

  private wireRuntimeEvents(runtime: IRuntime): void {
    const dispatchLegacy = (name: string) => {
      window.dispatchEvent(new Event(name));
    };

    this.runtimeDisposers.push(
      runtime.events.on('tapBody', () => {
        dispatchLegacy('live2d:tapbody');
        this.events.emit('tapBody', undefined);
        const text = this.tips?.message.tapBody;
        if (text) this.bubble?.show(text, { timeout: 4000, priority: 9 });
      }),
      runtime.events.on('tapHead', () => {
        this.events.emit('tapHead', undefined);
      }),
      runtime.events.on('hoverBody', () => {
        dispatchLegacy('live2d:hoverbody');
        this.events.emit('hoverBody', undefined);
        const text = this.tips?.message.hoverBody;
        if (text) this.bubble?.show(text, { timeout: 4000, priority: 8, override: false });
      }),
      runtime.events.on('motionFinished', (payload) => {
        this.events.emit('motionFinished', payload ?? {});
      })
    );
  }
}
