import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WidgetController } from '../src/widget.js';
import { normalizeConfig } from '../src/config.js';
import type { WidgetConfig } from '../src/types.js';
import type { ModelCapabilities, ModelRuntime } from '../src/model/runtime.js';
import { WidgetError } from '../src/errors.js';
import { CoreLoader } from '../src/model/core.js';

const capabilities: ModelCapabilities = {
  motions: { Greeting: 2 },
  expressions: ['F01'],
};

function createRuntime(
  events: string[] = [],
  loadResult: Promise<ModelCapabilities> | ModelCapabilities = capabilities,
  loadError?: Error,
) {
  const runtime: ModelRuntime = {
    load: vi.fn(async (host: HTMLElement) => {
      events.push('runtime:load');
      const canvas = document.createElement('canvas');
      canvas.id = 'live2d';
      host.appendChild(canvas);
      if (loadError) throw loadError;
      return await loadResult;
    }),
    playMotion: vi.fn(() => 'started' as const),
    setExpression: vi.fn(() => 'started' as const),
    destroy: vi.fn(() => {
      events.push('runtime:destroy');
    }),
  };
  return runtime;
}

function jsonResponse(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as Response;
}

interface HarnessOptions {
  config?: Partial<WidgetConfig>;
  modelJson?: unknown;
  modelFetch?: () => Promise<Response>;
  tipsFetch?: () => Promise<Response>;
  runtime?: ModelRuntime;
  events?: string[];
  coreLoad?: (version: number, url: string) => Promise<void>;
}

function createHarness(options: HarnessOptions = {}) {
  const events = options.events ?? [];
  const runtime = options.runtime ?? createRuntime(events);
  const modelJson = options.modelJson ?? {
    Version: 3,
    FileReferences: {
      Motions: { Greeting: [{}, {}] },
      Expressions: [{ Name: 'F01' }],
    },
  };
  const config = normalizeConfig({
    model: '/models/haru.model3.json',
    cubism5Core: '/core/live2dcubismcore.min.js',
    actions: {
      greet: { motion: 'Greeting' },
      shy: { expression: 'F01' },
    },
    ...options.config,
  });
  const fetchMock = vi.fn(async (url: string) => {
    events.push(`fetch:${url}`);
    if (url === config.model) {
      return options.modelFetch ? options.modelFetch() : jsonResponse(modelJson);
    }
    if (url === config.waifuPath) {
      if (options.tipsFetch) return options.tipsFetch();
      throw new Error('tips unavailable');
    }
    throw new Error(`unexpected fetch ${url}`);
  });
  const coreLoader = {
    load: vi.fn(async (version: number, url: string) => {
      events.push(`core:${version}:${url}`);
      if (options.coreLoad) await options.coreLoad(version, url);
    }),
  };
  const runtimeFactory = vi.fn(async (version: number) => {
    events.push(`runtime:${version}`);
    return runtime;
  });
  const controller = new WidgetController(config, {
    fetch: fetchMock as unknown as typeof fetch,
    coreLoader,
    runtimeFactory,
    messageEnv: { now: () => new Date(2026, 0, 1, 12), random: () => 0 },
  });
  return { controller, runtime, fetchMock, coreLoader, runtimeFactory, events };
}

beforeEach(() => {
  document.body.innerHTML = '';
  document.title = '';
});

afterEach(() => {
  vi.restoreAllMocks();
  document.head.innerHTML = '';
  delete (window as unknown as Record<string, unknown>).Live2DCubismCore;
});

describe('WidgetController initialization', () => {
  it('loads the model, detects v5, loads only the v5 Core and then mounts the runtime', async () => {
    const { controller, coreLoader, runtimeFactory, events } = createHarness();
    await controller.ready;

    expect(coreLoader.load).toHaveBeenCalledWith(5, '/core/live2dcubismcore.min.js');
    expect(runtimeFactory).toHaveBeenCalledWith(5);
    expect(events.indexOf('fetch:/models/haru.model3.json')).toBeLessThan(
      events.indexOf('core:5:/core/live2dcubismcore.min.js'),
    );
    expect(events.indexOf('core:5:/core/live2dcubismcore.min.js')).toBeLessThan(
      events.indexOf('runtime:load'),
    );
    expect(document.getElementById('waifu')?.classList.contains('waifu-active')).toBe(true);
    controller.destroy();
  });

  it('loads a v2 model using only the v2 Core', async () => {
    const modelJson = {
      model: 'haru.moc',
      textures: ['texture.png'],
      motions: { tap_body: [{ file: 'a.mtn' }] },
      expressions: [{ name: 'F01', file: 'a.exp.json' }],
    };
    const { controller, coreLoader, runtimeFactory, runtime } = createHarness({
      config: {
        model: '/models/haru.model.json',
        cubism2Core: '/core/live2d.min.js',
        actions: {},
      },
      modelJson,
    });
    await controller.ready;
    expect(coreLoader.load).toHaveBeenCalledTimes(1);
    expect(coreLoader.load).toHaveBeenCalledWith(2, '/core/live2d.min.js');
    expect(runtimeFactory).toHaveBeenCalledWith(2);
    expect(runtime.load).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      '/models/haru.model.json',
      modelJson,
    );
    controller.destroy();
  });

  it('rejects when the required Core path is missing and cleans up the shell', async () => {
    const { controller, coreLoader, runtimeFactory, runtime } = createHarness({
      config: { cubism5Core: undefined },
    });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'CORE_PATH_MISSING',
    });
    expect(coreLoader.load).not.toHaveBeenCalled();
    expect(runtimeFactory).not.toHaveBeenCalled();
    expect(runtime.destroy).not.toHaveBeenCalled();
    expect(document.getElementById('waifu')).toBeNull();
  });

  it('rejects when the model request fails without parsing JSON', async () => {
    const { controller } = createHarness({
      modelFetch: async () => jsonResponse({}, false),
    });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'MODEL_FETCH_FAILED',
    });
    expect(document.getElementById('waifu')).toBeNull();
  });

  it('rejects malformed model JSON', async () => {
    const { controller } = createHarness({
      modelFetch: async () =>
        ({ ok: true, json: async () => { throw new SyntaxError('bad'); } }) as Response,
    });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'MODEL_JSON_INVALID',
    });
  });

  it('rejects model JSON that is not an object', async () => {
    const { controller } = createHarness({
      modelJson: [],
      modelFetch: async () => jsonResponse([]),
    });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'MODEL_JSON_INVALID',
    });
    expect(document.getElementById('waifu')).toBeNull();
  });

  it('destroys a partially loaded runtime and the shell when loading fails', async () => {
    const events: string[] = [];
    const runtime = createRuntime(events, capabilities, new Error('texture missing'));
    const { controller } = createHarness({ runtime, events });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'MODEL_LOAD_FAILED',
    });
    expect(runtime.destroy).toHaveBeenCalledTimes(1);
    expect(events).toContain('runtime:destroy');
    expect(document.getElementById('waifu')).toBeNull();
    await expect(controller.triggerAction('greet')).rejects.toBeInstanceOf(
      WidgetError,
    );
  });

  it('rejects when the Core loader fails', async () => {
    const { controller, runtimeFactory } = createHarness({
      coreLoad: async () => {
        throw new WidgetError('CORE_LOAD_FAILED', 'core failed');
      },
    });
    await expect(controller.ready).rejects.toMatchObject({
      code: 'CORE_LOAD_FAILED',
    });
    expect(runtimeFactory).not.toHaveBeenCalled();
    expect(document.getElementById('waifu')).toBeNull();
  });
});

describe('WidgetController browser methods', () => {
  it('waits for initialization before showing a custom message', async () => {
    let resolveLoad!: (capabilities: ModelCapabilities) => void;
    const loadResult = new Promise<ModelCapabilities>((resolve) => {
      resolveLoad = resolve;
    });
    const { controller } = createHarness({ runtime: createRuntime([], loadResult) });

    let shown = false;
    const pending = controller.showMessage('loading done').then(() => {
      shown = true;
    });
    await Promise.resolve();
    expect(shown).toBe(false);
    expect(document.getElementById('waifu-tips')?.textContent).toBe('');

    resolveLoad(capabilities);
    await pending;
    expect(shown).toBe(true);
    const tips = document.getElementById('waifu-tips')!;
    expect(tips.textContent).toBe('loading done');
    expect(tips.classList.contains('waifu-tips-active')).toBe(true);
    controller.destroy();
  });

  it('renders page messages as plain text, replaces them, and clears on empty text', async () => {
    const { controller } = createHarness();
    await controller.ready;
    const tips = document.getElementById('waifu-tips')!;

    await controller.showMessage('<b>hello</b>');
    expect(tips.innerHTML).toBe('&lt;b&gt;hello&lt;/b&gt;');

    await controller.showMessage('second', { duration: 0 });
    expect(tips.textContent).toBe('second');
    await controller.showMessage('');
    expect(tips.classList.contains('waifu-tips-active')).toBe(false);
    controller.destroy();
  });

  it('rejects invalid message arguments', async () => {
    const { controller } = createHarness();
    await controller.ready;
    await expect(controller.showMessage(123 as unknown as string)).rejects.toThrow(
      TypeError,
    );
    await expect(
      controller.showMessage('x', { duration: -1 }),
    ).rejects.toThrow(TypeError);
    controller.destroy();
  });

  it('runs configured actions through the runtime and reports action failures', async () => {
    const { controller, runtime } = createHarness();
    await controller.ready;

    await expect(controller.triggerAction('greet')).resolves.toEqual({ ok: true });
    expect(runtime.playMotion).toHaveBeenCalledWith('Greeting', undefined);

    await expect(controller.triggerAction('shy')).resolves.toEqual({ ok: true });
    expect(runtime.setExpression).toHaveBeenCalledWith('F01');

    await expect(controller.triggerAction('unknown')).resolves.toEqual({
      ok: false,
      code: 'ACTION_NOT_FOUND',
    });
  });

  it('loads optional message rules and starts automatic messages', async () => {
    const { controller } = createHarness({
      config: { waifuPath: '/waifu-tips.json' },
      tipsFetch: async () =>
        jsonResponse({
          message: { welcome: '', copy: 'copied' },
        }),
    });
    await controller.ready;
    window.dispatchEvent(new Event('copy'));
    expect(document.getElementById('waifu-tips')?.textContent).toBe('copied');
    controller.destroy();
  });

  it('keeps the widget usable when the optional message config cannot be loaded', async () => {
    const { controller } = createHarness({
      config: { waifuPath: '/waifu-tips.json' },
      tipsFetch: async () => jsonResponse({}, false),
    });
    await expect(controller.ready).resolves.toBeUndefined();
    await expect(controller.triggerAction('greet')).resolves.toEqual({ ok: true });
    await controller.showMessage('still works');
    expect(document.getElementById('waifu-tips')?.textContent).toBe('still works');
    controller.destroy();
  });

  it('removes DOM, listeners, timers, and runtime resources on destroy', async () => {
    const { controller, runtime } = createHarness();
    await controller.ready;
    controller.destroy();
    expect(runtime.destroy).toHaveBeenCalledTimes(1);
    expect(document.getElementById('waifu')).toBeNull();
  });
});

describe('WidgetController with the real CoreLoader', () => {
  it('injects only the configured v5 Core script and waits for its load event', async () => {
    const events: string[] = [];
    const runtime = createRuntime(events);
    const config = normalizeConfig({
      model: '/model.json',
      cubism5Core: '/core/live2dcubismcore.min.js',
    });
    const controller = new WidgetController(config, {
      fetch: vi.fn(async () =>
        jsonResponse({ FileReferences: { Motions: {} } }),
      ) as unknown as typeof fetch,
      coreLoader: new CoreLoader(),
      runtimeFactory: async () => runtime,
    });
    let ready = false;
    void controller.ready.then(() => {
      ready = true;
    });
    await vi.waitFor(() => expect(document.scripts).toHaveLength(1));
    expect(Array.from(document.scripts).map((script) => script.getAttribute('src'))).toEqual([
      '/core/live2dcubismcore.min.js',
    ]);
    expect(ready).toBe(false);

    (window as unknown as Record<string, unknown>).Live2DCubismCore = {};
    try {
      document.scripts[0].dispatchEvent(new Event('load'));
      await controller.ready;
      expect(ready).toBe(true);
      expect(runtime.load).toHaveBeenCalledTimes(1);
    } finally {
      delete (window as unknown as Record<string, unknown>).Live2DCubismCore;
      controller.destroy();
    }
  });
});
