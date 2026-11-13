/**
 * @file Runtime creation (simple factory + strategy selection).
 * @module runtime/factory
 */

import logger from '../core/logger.js';
import { loadExternalResource } from '../core/resources.js';
import { Cubism2Runtime } from './cubism2/index.js';
import { Cubism5Runtime } from './cubism5/index.js';
import type { IRuntime, ModelSetting } from './types.js';

/**
 * Detect the Cubism version from a model setting JSON.
 * @param setting - Parsed model setting JSON.
 * @returns 3 for Cubism 3+ (model3.json), 2 otherwise.
 */
export function detectModelVersion(setting: ModelSetting): 2 | 3 {
  if (setting?.Version === 3 || setting?.FileReferences) {
    return 3;
  }
  return 2;
}

export interface RuntimeFactoryOptions {
  /** URL of the Cubism 2 core script (live2d.min.js). */
  cubism2Path?: string;
  /** URL of the Cubism 5 core script (live2dcubismcore.min.js). */
  cubism5Path?: string;
}

/**
 * Creates runtime implementations on demand, lazily loading the external
 * Cubism core scripts exactly like the classic widget does.
 */
export class RuntimeFactory {
  private readonly options: RuntimeFactoryOptions;
  private readonly loading = new Map<2 | 5, Promise<void>>();

  constructor(options: RuntimeFactoryOptions = {}) {
    this.options = options;
  }

  /**
   * Ensure the external core script for a Cubism version is loaded.
   * @param version - 2 for Cubism 2 core, 5 for Cubism Core (3+).
   */
  ensureCore(version: 2 | 5): Promise<void> {
    const pending = this.loading.get(version);
    if (pending) return pending;

    const path = version === 2 ? this.options.cubism2Path : this.options.cubism5Path;
    const globalName = version === 2 ? 'Live2D' : 'Live2DCubismCore';
    const task = (async () => {
      if (!(globalName in window)) {
        if (!path) {
          throw new Error(
            `No cubism${version}Path configured, cannot load ${globalName} core.`
          );
        }
        await loadExternalResource(path, 'js');
      }
      if (!(globalName in window)) {
        throw new Error(`${globalName} is not available after loading ${path}.`);
      }
    })();
    this.loading.set(version, task);
    task.catch((err) => {
      // Allow retries after a failure.
      this.loading.delete(version);
      logger.error(err);
    });
    return task;
  }

  /**
   * Create a runtime for the given model setting, loading its core first.
   * @param setting - Parsed model setting JSON.
   */
  async create(setting: ModelSetting): Promise<IRuntime> {
    const version = detectModelVersion(setting);
    if (version === 2) {
      await this.ensureCore(2);
      return new Cubism2Runtime();
    }
    await this.ensureCore(5);
    return new Cubism5Runtime();
  }
}
