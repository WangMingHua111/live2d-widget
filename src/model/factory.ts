import { WidgetError } from '../errors.js';
import type { ModelRuntime, ModelVersion } from './runtime.js';

export async function createRuntime(version: ModelVersion): Promise<ModelRuntime> {
  try {
    if (version === 2) {
      const { Cubism2Runtime } = await import('./cubism2.js');
      return new Cubism2Runtime();
    }
    const { Cubism5Runtime } = await import('./cubism5.js');
    return new Cubism5Runtime();
  } catch (error) {
    throw new WidgetError(
      'RUNTIME_UNAVAILABLE',
      `Failed to load the Cubism ${version} runtime`,
      { cause: error },
    );
  }
}
