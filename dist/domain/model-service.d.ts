import { StateStore } from '../core/state-store.js';
import { ModelListEntry, ResolvedModel, WidgetConfig } from './types.js';
export interface ModelServiceOptions {
    cdnPath?: string;
    apiPath?: string;
    models?: ModelListEntry[];
}
/**
 * Resolves model ids / texture (skin) ids to concrete setting URLs and
 * persists the current selection.
 */
export declare class ModelService {
    readonly useCDN: boolean;
    private readonly cdnPath;
    private readonly store;
    private readonly localModels;
    private modelList;
    private _modelId;
    private _textureId;
    private constructor();
    /**
     * Create the service and validate the persisted selection against the
     * available model list (CDN mode fetches model_list.json).
     */
    static create(config: WidgetConfig, models: ModelListEntry[], store: StateStore): Promise<ModelService>;
    get modelId(): number;
    set modelId(value: number);
    get textureId(): number;
    set textureId(value: number);
    get modelCount(): number;
    /** Number of skins available for the current model (0/1 when unknown). */
    textureCount(): Promise<number>;
    private currentCdnModelName;
    private loadTextureCache;
    /**
     * Resolve the currently selected model to a setting path + JSON.
     */
    resolveCurrent(): Promise<ResolvedModel | null>;
    /**
     * Resolve an arbitrary setting URL (direct path mode).
     */
    resolveByPath(settingPath: string): Promise<ResolvedModel | null>;
    /**
     * Advance to the next model; returns the resolved model and its message.
     */
    nextModel(): Promise<ResolvedModel | null>;
    /**
     * Pick another skin of the current model; null when none available.
     */
    randomTexture(): Promise<ResolvedModel | null>;
    /**
     * Select a model by id; null when out of range.
     */
    setModelById(id: number): Promise<ResolvedModel | null>;
    /**
     * Select a skin by id for the current model; null when out of range.
     */
    setTextureById(id: number): Promise<ResolvedModel | null>;
}
