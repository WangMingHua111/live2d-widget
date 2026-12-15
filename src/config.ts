import type { LogLevel } from './logger.js';
import type { ActionConfig, ResolvedConfig, WidgetConfig } from './types.js';

const LOG_LEVELS: readonly LogLevel[] = ['error', 'warn', 'info', 'trace'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalNonEmptyString(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`${name} must be a non-empty string`);
  }
  return value.trim();
}

function normalizeActions(value: unknown): Record<string, ActionConfig> {
  if (value === undefined) return {};
  if (!isRecord(value)) {
    throw new TypeError('actions must be an object');
  }

  const actions: Record<string, ActionConfig> = {};
  for (const [name, raw] of Object.entries(value)) {
    if (name.trim() === '') {
      throw new TypeError('Action names must be non-empty');
    }
    if (!isRecord(raw)) {
      throw new TypeError(`Action "${name}" must be an object`);
    }

    const hasMotion = raw.motion !== undefined;
    const hasExpression = raw.expression !== undefined;
    if (hasMotion === hasExpression) {
      throw new TypeError(
        `Action "${name}" must define exactly one of motion or expression`,
      );
    }

    if (hasMotion) {
      if (typeof raw.motion !== 'string' || raw.motion.trim() === '') {
        throw new TypeError(`Action "${name}" motion must be a non-empty string`);
      }
      if (
        raw.index !== undefined &&
        (typeof raw.index !== 'number' ||
          !Number.isInteger(raw.index) ||
          raw.index < 0)
      ) {
        throw new TypeError(`Action "${name}" index must be a non-negative integer`);
      }
      const motion = raw.motion.trim();
      const index = raw.index as number | undefined;
      actions[name] = index === undefined ? { motion } : { motion, index };
    } else {
      if (typeof raw.expression !== 'string' || raw.expression.trim() === '') {
        throw new TypeError(
          `Action "${name}" expression must be a non-empty string`,
        );
      }
      actions[name] = { expression: raw.expression.trim() };
    }
  }
  return actions;
}

export function normalizeConfig(input: unknown): ResolvedConfig {
  if (!isRecord(input)) {
    throw new TypeError('initWidget expects a configuration object');
  }

  if (typeof input.model !== 'string' || input.model.trim() === '') {
    throw new TypeError('model must be a non-empty string');
  }

  if (input.drag !== undefined && typeof input.drag !== 'boolean') {
    throw new TypeError('drag must be a boolean');
  }

  if (
    input.logLevel !== undefined &&
    !LOG_LEVELS.includes(input.logLevel as LogLevel)
  ) {
    throw new TypeError(`logLevel must be one of ${LOG_LEVELS.join(', ')}`);
  }

  return {
    model: input.model.trim(),
    cubism2Core: optionalNonEmptyString(input.cubism2Core, 'cubism2Core'),
    cubism5Core: optionalNonEmptyString(input.cubism5Core, 'cubism5Core'),
    actions: normalizeActions(input.actions),
    waifuPath: optionalNonEmptyString(input.waifuPath, 'waifuPath'),
    drag: (input.drag as boolean | undefined) ?? true,
    logLevel: (input.logLevel as LogLevel | undefined) ?? 'info',
  };
}

export type { WidgetConfig };
