import type { ModelCapabilities, ModelVersion } from './runtime.js';
export declare function detectModelVersion(modelJson: unknown): ModelVersion;
export declare function capabilitiesFromModelJson(version: ModelVersion, modelJson: unknown): ModelCapabilities;
