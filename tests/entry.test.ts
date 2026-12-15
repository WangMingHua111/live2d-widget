import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '';
  delete (window as unknown as Record<string, unknown>).live2dWidget;
  delete (window as unknown as Record<string, unknown>).initWidget;
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  delete (window as unknown as Record<string, unknown>).live2dWidget;
  delete (window as unknown as Record<string, unknown>).initWidget;
});

describe('browser entry', () => {
  it('rejects invalid configuration synchronously without creating a widget', async () => {
    const { initWidget } = await import('../src/waifu-tips.js');
    expect(window.initWidget).toBe(initWidget);
    expect(() => initWidget({} as never)).toThrow(TypeError);
    expect((window as unknown as Record<string, unknown>).live2dWidget).toBeUndefined();
    expect(document.getElementById('waifu')).toBeNull();
  });

  it('returns one controller, exposes it on window, and reuses it for repeated calls', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, json: async () => ({}) }) as Response),
    );
    const { initWidget } = await import('../src/waifu-tips.js');
    const first = initWidget({ model: '/model.json' });
    const readyResult = first.ready.then(
      () => ({ ok: true }),
      (error) => error,
    );
    const second = initWidget({ model: '/other.json' });

    expect(first).toBe(second);
    expect((window as unknown as Record<string, unknown>).live2dWidget).toBe(first);
    expect(
      (console.warn as unknown as ReturnType<typeof vi.fn>).mock.calls.some((args) =>
        args.some(
          (arg) => typeof arg === 'string' && arg.includes('already initialized'),
        ),
      ),
    ).toBe(true);
    await expect(readyResult).resolves.toMatchObject({ code: 'MODEL_FETCH_FAILED' });
    expect(document.getElementById('waifu')).toBeNull();
  });
});
