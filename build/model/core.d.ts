import type { ModelVersion } from './runtime.js';
export interface CoreLoaderOptions {
    timeoutMs?: number;
    scope?: Window & Record<string, any>;
    document?: Document;
}
export declare class CoreLoader {
    private readonly options;
    private readonly pending;
    private readonly timeoutMs;
    constructor(options?: CoreLoaderOptions);
    private get scope();
    private get doc();
    load(version: ModelVersion, url: string): Promise<void>;
    private injectScript;
}
