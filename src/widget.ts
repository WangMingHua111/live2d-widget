import { runAction } from './actions.js';
import type { ResolvedConfig, ActionResult, Live2DWidget, ShowMessageOptions } from './types.js';
import { WidgetError } from './errors.js';
import { CoreLoader } from './model/core.js';
import { createRuntime } from './model/factory.js';
import { loadModelJson } from './model/source.js';
import type {
  ModelCapabilities,
  ModelRuntime,
  ModelVersion,
} from './model/runtime.js';
import { detectModelVersion } from './model/version.js';
import { normalizeMessageConfig, type MessageConfig } from './message/config.js';
import { MessagePresenter, MESSAGE_PRIORITY } from './message/presenter.js';
import { MessageSystem, type MessageSystemEnv } from './message/system.js';
import { registerDrag } from './drag.js';
import { createShell, type WidgetShell } from './ui.js';
import logger from './logger.js';

export interface WidgetDeps {
  fetch?: typeof fetch;
  coreLoader?: Pick<CoreLoader, 'load'>;
  runtimeFactory?: (version: ModelVersion) => Promise<ModelRuntime>;
  shell?: WidgetShell;
  messageEnv?: MessageSystemEnv;
}

function asWidgetError(error: unknown, code: 'MODEL_LOAD_FAILED' | 'RUNTIME_UNAVAILABLE'): WidgetError {
  if (error instanceof WidgetError) return error;
  const message = error instanceof Error ? error.message : String(error);
  return new WidgetError(code, message, { cause: error });
}

export class WidgetController implements Live2DWidget {
  readonly ready: Promise<void>;
  private shell: WidgetShell | null = null;
  private presenter: MessagePresenter | null = null;
  private messageSystem: MessageSystem | null = null;
  private runtime: ModelRuntime | null = null;
  private capabilities: ModelCapabilities | null = null;
  private stopDrag: (() => void) | null = null;
  private cleaned = false;

  constructor(
    private readonly config: ResolvedConfig,
    private readonly deps: WidgetDeps = {},
  ) {
    this.ready = this.initialize();
  }

  async showMessage(text: string, options: ShowMessageOptions = {}): Promise<void> {
    await this.ready;
    if (typeof text !== 'string') {
      throw new TypeError('showMessage text must be a string');
    }
    const duration = options?.duration ?? 4000;
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 0) {
      throw new TypeError('showMessage duration must be a non-negative number');
    }
    if (text === '') {
      this.presenter!.clear();
      return;
    }
    this.presenter!.show(text, {
      priority: MESSAGE_PRIORITY.page,
      duration,
      html: false,
    });
  }

  async triggerAction(name: string): Promise<ActionResult> {
    await this.ready;
    return runAction(
      name,
      this.config.actions,
      this.capabilities!,
      this.runtime!,
    );
  }

  destroy(): void {
    this.cleanup();
  }

  private async initialize(): Promise<void> {
    const fetchFn = this.deps.fetch ?? fetch;
    const shell = this.deps.shell ?? createShell();
    this.shell = shell;
    this.presenter = new MessagePresenter(shell.tips);
    const coreLoader = this.deps.coreLoader ?? new CoreLoader();

    try {
      const modelJson = await loadModelJson(this.config.model, fetchFn);
      const version = detectModelVersion(modelJson);
      const coreUrl =
        version === 2 ? this.config.cubism2Core : this.config.cubism5Core;
      if (!coreUrl) {
        throw new WidgetError(
          'CORE_PATH_MISSING',
          `No Core path configured for Cubism ${version}`,
        );
      }

      await coreLoader.load(version, coreUrl);

      try {
        this.runtime = await (this.deps.runtimeFactory ?? createRuntime)(version);
        this.capabilities = await this.runtime.load(
          shell.canvasHost,
          this.config.model,
          modelJson,
        );
      } catch (error) {
        throw asWidgetError(error, 'MODEL_LOAD_FAILED');
      }

      const messageConfig = await this.loadMessageConfig(fetchFn);
      this.messageSystem = new MessageSystem(this.presenter, messageConfig, this.deps.messageEnv);
      this.messageSystem.start();

      if (this.config.drag) {
        this.stopDrag = registerDrag(shell.root, {
          handle: () => shell.canvasHost.querySelector('canvas'),
        });
      }

      shell.show();
    } catch (error) {
      this.cleanup();
      if (error instanceof WidgetError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      throw new WidgetError('RUNTIME_UNAVAILABLE', message, { cause: error });
    }
  }

  private async loadMessageConfig(fetchFn: typeof fetch): Promise<MessageConfig> {
    if (!this.config.waifuPath) return {};
    try {
      const response = await fetchFn(this.config.waifuPath);
      if (!response.ok) {
        logger.warn(
          `Failed to fetch message config ${this.config.waifuPath} (HTTP ${response.status})`,
        );
        return {};
      }
      return normalizeMessageConfig(await response.json());
    } catch (error) {
      logger.warn(`Failed to load message config ${this.config.waifuPath}`, error);
      return {};
    }
  }

  private cleanup(): void {
    if (this.cleaned) return;
    this.cleaned = true;
    this.stopDrag?.();
    this.stopDrag = null;
    this.messageSystem?.stop();
    this.messageSystem = null;
    this.presenter?.destroy();
    this.presenter = null;
    try {
      this.runtime?.destroy();
    } catch {
      // Keep cleaning up the DOM even if the runtime fails to release.
    }
    this.runtime = null;
    this.capabilities = null;
    this.shell?.destroy();
    this.shell = null;
  }
}
