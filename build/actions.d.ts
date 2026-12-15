import type { ActionConfig, ActionResult } from './types.js';
import type { ModelCapabilities, ModelRuntime } from './model/runtime.js';
export declare function runAction(name: string, actions: Record<string, ActionConfig>, capabilities: ModelCapabilities, runtime: ModelRuntime): ActionResult;
