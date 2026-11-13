import { IRuntime, ModelSetting } from './types.js';
/**
 * Detect the Cubism version from a model setting JSON.
 * @param setting - Parsed model setting JSON.
 * @returns 3 for Cubism 3+ (model3.json), 2 otherwise.
 */
export declare function detectModelVersion(setting: ModelSetting): 2 | 3;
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
export declare class RuntimeFactory {
    private readonly options;
    private readonly loading;
    constructor(options?: RuntimeFactoryOptions);
    /**
     * Ensure the external core script for a Cubism version is loaded.
     * @param version - 2 for Cubism 2 core, 5 for Cubism Core (3+).
     */
    ensureCore(version: 2 | 5): Promise<void>;
    /**
     * Create a runtime for the given model setting, loading its core first.
     * @param setting - Parsed model setting JSON.
     */
    create(setting: ModelSetting): Promise<IRuntime>;
}
