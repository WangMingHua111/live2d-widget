import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoreLoader } from '../src/model/core.js';
import { WidgetError } from '../src/errors.js';

function setGlobal(name: string) {
  (window as unknown as Record<string, unknown>)[name] = {};
}

afterEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  delete (window as unknown as Record<string, unknown>).Live2D;
  delete (window as unknown as Record<string, unknown>).Live2DCubismCore;
  vi.useRealTimers();
});

describe('CoreLoader', () => {
  it('uses an already loaded Core without requesting a script', async () => {
    setGlobal('Live2DCubismCore');
    const loader = new CoreLoader();
    await loader.load(5, '/core/live2dcubismcore.min.js');
    expect(document.scripts).toHaveLength(0);
  });

  it('deduplicates concurrent loads for the same URL', async () => {
    const loader = new CoreLoader();
    const first = loader.load(5, '/core/v5.js');
    const second = loader.load(5, '/core/v5.js');

    expect(document.scripts).toHaveLength(1);
    const script = document.scripts[0];
    expect(script.src).toContain('/core/v5.js');

    setGlobal('Live2DCubismCore');
    script.dispatchEvent(new Event('load'));
    await Promise.all([first, second]);
  });

  it('rejects a missing Core path', async () => {
    const loader = new CoreLoader();
    await expect(loader.load(2, '')).rejects.toMatchObject({
      code: 'CORE_PATH_MISSING',
    });
  });

  it('rejects when the Core script fails and removes it for a retry', async () => {
    const loader = new CoreLoader();
    const first = loader.load(2, '/core/v2.js');
    const script = document.scripts[0];
    script.dispatchEvent(new Event('error'));
    await expect(first).rejects.toMatchObject({ code: 'CORE_LOAD_FAILED' });
    expect(document.scripts).toHaveLength(0);

    const retry = loader.load(2, '/core/v2.js');
    expect(document.scripts).toHaveLength(1);
    const retryScript = document.scripts[0];
    setGlobal('Live2D');
    retryScript.dispatchEvent(new Event('load'));
    await expect(retry).resolves.toBeUndefined();
  });

  it('rejects when the script loads without exposing the expected global', async () => {
    const loader = new CoreLoader();
    const pending = loader.load(5, '/core/bad.js');
    document.scripts[0].dispatchEvent(new Event('load'));
    await expect(pending).rejects.toBeInstanceOf(WidgetError);
    await expect(pending).rejects.toMatchObject({ code: 'CORE_GLOBAL_MISSING' });

    const retry = loader.load(5, '/core/bad.js');
    document.scripts[0].dispatchEvent(new Event('load'));
    await expect(retry).rejects.toMatchObject({ code: 'CORE_GLOBAL_MISSING' });
  });

  it('rejects with CORE_LOAD_FAILED after the timeout', async () => {
    vi.useFakeTimers();
    const loader = new CoreLoader({ timeoutMs: 1000 });
    const pending = loader.load(5, '/core/slow.js');
    const assertion = expect(pending).rejects.toMatchObject({
      code: 'CORE_LOAD_FAILED',
    });
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
    expect(document.scripts).toHaveLength(0);
  });
});
