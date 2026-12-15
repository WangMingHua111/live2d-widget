import { WidgetError } from '../errors.js';
import type { ModelVersion } from './runtime.js';

const CORE_GLOBALS: Record<ModelVersion, string> = {
  2: 'Live2D',
  5: 'Live2DCubismCore',
};

export interface CoreLoaderOptions {
  timeoutMs?: number;
  scope?: Window & Record<string, any>;
  document?: Document;
}

export class CoreLoader {
  private readonly pending = new Map<string, Promise<void>>();
  private readonly timeoutMs: number;

  constructor(private readonly options: CoreLoaderOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 15000;
  }

  private get scope(): Window & Record<string, any> {
    return this.options.scope ?? (window as unknown as Window & Record<string, any>);
  }

  private get doc(): Document {
    return this.options.document ?? document;
  }

  async load(version: ModelVersion, url: string): Promise<void> {
    if (!url) {
      throw new WidgetError('CORE_PATH_MISSING', `No Core path configured for Cubism ${version}`);
    }

    const globalName = CORE_GLOBALS[version];
    if (this.scope[globalName]) return;

    let pending = this.pending.get(url);
    if (!pending) {
      pending = this.injectScript(url, globalName).catch((error) => {
        this.pending.delete(url);
        throw error;
      });
      this.pending.set(url, pending);
    }
    await pending;
  }

  private injectScript(url: string, globalName: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const script = this.doc.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = url;
      script.dataset.live2dCore = globalName;

      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        script.removeEventListener('load', onLoad);
        script.removeEventListener('error', onError);
      };
      const fail = (error: WidgetError, removeScript: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (removeScript) script.remove();
        reject(error);
      };
      const onLoad = () => {
        if (!this.scope[globalName]) {
          fail(
            new WidgetError(
              'CORE_GLOBAL_MISSING',
              `Core script ${url} loaded without exposing ${globalName}`,
            ),
            true,
          );
          return;
        }
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };
      const onError = () => {
        fail(new WidgetError('CORE_LOAD_FAILED', `Failed to load Core script ${url}`), true);
      };
      const timer = setTimeout(() => {
        fail(new WidgetError('CORE_LOAD_FAILED', `Timed out loading Core script ${url}`), true);
      }, this.timeoutMs);

      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);
      (this.doc.head ?? this.doc.documentElement).appendChild(script);
    });
  }
}
