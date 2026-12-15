import type { ActionConfig, ActionResult } from './types.js';
import type { ModelCapabilities, ModelRuntime } from './model/runtime.js';

export function runAction(
  name: string,
  actions: Record<string, ActionConfig>,
  capabilities: ModelCapabilities,
  runtime: ModelRuntime,
): ActionResult {
  const action = Object.prototype.hasOwnProperty.call(actions, name)
    ? actions[name]
    : undefined;
  if (!action) {
    return { ok: false, code: 'ACTION_NOT_FOUND' };
  }

  if ('motion' in action) {
    const count = capabilities.motions[action.motion] ?? 0;
    if (
      count === 0 ||
      (action.index !== undefined && action.index >= count)
    ) {
      return { ok: false, code: 'MOTION_NOT_FOUND' };
    }
    return runtime.playMotion(action.motion, action.index) === 'started'
      ? { ok: true }
      : { ok: false, code: 'MOTION_NOT_FOUND' };
  }

  if (!capabilities.expressions.includes(action.expression)) {
    return { ok: false, code: 'EXPRESSION_NOT_FOUND' };
  }
  return runtime.setExpression(action.expression) === 'started'
    ? { ok: true }
    : { ok: false, code: 'EXPRESSION_NOT_FOUND' };
}
