import type { ResolvedConfig, ActionResult, Live2DWidget, ShowMessageOptions } from './types.js';
import { CoreLoader } from './model/core.js';
import type { ModelRuntime, ModelVersion } from './model/runtime.js';
import { type MessageSystemEnv } from './message/system.js';
import { type WidgetShell } from './ui.js';
export interface WidgetDeps {
    fetch?: typeof fetch;
    coreLoader?: Pick<CoreLoader, 'load'>;
    runtimeFactory?: (version: ModelVersion) => Promise<ModelRuntime>;
    shell?: WidgetShell;
    messageEnv?: MessageSystemEnv;
}
export declare class WidgetController implements Live2DWidget {
    private readonly config;
    private readonly deps;
    readonly ready: Promise<void>;
    private shell;
    private presenter;
    private messageSystem;
    private runtime;
    private capabilities;
    private stopDrag;
    private cleaned;
    constructor(config: ResolvedConfig, deps?: WidgetDeps);
    showMessage(text: string, options?: ShowMessageOptions): Promise<void>;
    triggerAction(name: string): Promise<ActionResult>;
    destroy(): void;
    private initialize;
    private loadMessageConfig;
    private cleanup;
}
