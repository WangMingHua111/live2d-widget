import type {
  ModelCapabilities,
  ModelVersion,
} from './runtime.js';

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function detectModelVersion(modelJson: unknown): ModelVersion {
  if (
    isRecord(modelJson) &&
    (modelJson.Version === 3 || isRecord(modelJson.FileReferences))
  ) {
    return 5;
  }
  return 2;
}

function motionCounts(motions: unknown): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!isRecord(motions)) return counts;
  for (const [group, entries] of Object.entries(motions)) {
    if (Array.isArray(entries) && entries.length > 0) {
      counts[group] = entries.length;
    }
  }
  return counts;
}

function expressionNames(expressions: unknown, key: 'name' | 'Name'): string[] {
  if (!Array.isArray(expressions)) return [];
  const names: string[] = [];
  for (const expression of expressions) {
    if (isRecord(expression) && typeof expression[key] === 'string') {
      names.push(expression[key]);
    }
  }
  return names;
}

export function capabilitiesFromModelJson(
  version: ModelVersion,
  modelJson: unknown,
): ModelCapabilities {
  if (!isRecord(modelJson)) {
    return { motions: {}, expressions: [] };
  }

  if (version === 5) {
    const references = isRecord(modelJson.FileReferences)
      ? modelJson.FileReferences
      : {};
    return {
      motions: motionCounts(references.Motions),
      expressions: expressionNames(references.Expressions, 'Name'),
    };
  }

  return {
    motions: motionCounts(modelJson.motions),
    expressions: expressionNames(modelJson.expressions, 'name'),
  };
}
