import { describe, expect, it, vi } from 'vitest';
import { runAction } from '../src/actions.js';
import type { ModelCapabilities, ModelRuntime } from '../src/model/runtime.js';

function createRuntime(overrides: Partial<ModelRuntime> = {}): ModelRuntime {
  return {
    load: vi.fn(),
    playMotion: vi.fn(() => 'started' as const),
    setExpression: vi.fn(() => 'started' as const),
    destroy: vi.fn(),
    ...overrides,
  };
}

const capabilities: ModelCapabilities = {
  motions: { Greeting: 2, Idle: 1 },
  expressions: ['F01'],
};

describe('runAction', () => {
  it('returns ACTION_NOT_FOUND for a name that is not configured', () => {
    const runtime = createRuntime();
    expect(runAction('missing', {}, capabilities, runtime)).toEqual({
      ok: false,
      code: 'ACTION_NOT_FOUND',
    });
    expect(runtime.playMotion).not.toHaveBeenCalled();
  });

  it('does not treat inherited object properties as configured actions', () => {
    const runtime = createRuntime();
    for (const name of ['toString', 'constructor', '__proto__']) {
      expect(runAction(name, {}, capabilities, runtime)).toEqual({
        ok: false,
        code: 'ACTION_NOT_FOUND',
      });
    }
  });

  it('plays a random motion when no index is configured', () => {
    const runtime = createRuntime();
    const result = runAction(
      'greet',
      { greet: { motion: 'Greeting' } },
      capabilities,
      runtime,
    );
    expect(result).toEqual({ ok: true });
    expect(runtime.playMotion).toHaveBeenCalledWith('Greeting', undefined);
  });

  it('plays the configured motion index', () => {
    const runtime = createRuntime();
    const result = runAction(
      'wave',
      { wave: { motion: 'Greeting', index: 1 } },
      capabilities,
      runtime,
    );
    expect(result).toEqual({ ok: true });
    expect(runtime.playMotion).toHaveBeenCalledWith('Greeting', 1);
  });

  it('reports a missing motion group and an out-of-range index', () => {
    const runtime = createRuntime();
    expect(
      runAction('x', { x: { motion: 'Nope' } }, capabilities, runtime),
    ).toEqual({ ok: false, code: 'MOTION_NOT_FOUND' });
    expect(
      runAction('x', { x: { motion: 'Greeting', index: 2 } }, capabilities, runtime),
    ).toEqual({ ok: false, code: 'MOTION_NOT_FOUND' });
    expect(runtime.playMotion).not.toHaveBeenCalled();
  });

  it('maps a runtime motion failure to MOTION_NOT_FOUND', () => {
    const runtime = createRuntime({
      playMotion: vi.fn(() => 'motion-not-found' as const),
    });
    expect(
      runAction('x', { x: { motion: 'Greeting' } }, capabilities, runtime),
    ).toEqual({ ok: false, code: 'MOTION_NOT_FOUND' });
  });

  it('switches a configured expression and reports a missing one', () => {
    const runtime = createRuntime();
    expect(
      runAction('shy', { shy: { expression: 'F01' } }, capabilities, runtime),
    ).toEqual({ ok: true });
    expect(runtime.setExpression).toHaveBeenCalledWith('F01');

    expect(
      runAction('shy', { shy: { expression: 'F99' } }, capabilities, runtime),
    ).toEqual({ ok: false, code: 'EXPRESSION_NOT_FOUND' });
    expect(runtime.setExpression).toHaveBeenCalledTimes(1);
  });

  it('maps a runtime expression failure to EXPRESSION_NOT_FOUND', () => {
    const runtime = createRuntime({
      setExpression: vi.fn(() => 'expression-not-found' as const),
    });
    expect(
      runAction('shy', { shy: { expression: 'F01' } }, capabilities, runtime),
    ).toEqual({ ok: false, code: 'EXPRESSION_NOT_FOUND' });
  });
});
