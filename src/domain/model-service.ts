/**
 * @file Model and texture (skin) resolution (repository pattern).
 *
 * Supports two sources:
 * - CDN mode: `model_list.json` under `cdnPath`, with optional
 *   `textures.cache` per model for Cubism 2 skin switching.
 * - Local mode: the `models` list from the tips configuration.
 * @module domain/model-service
 */

import logger from '../core/logger.js';
import { fetchJson } from '../core/resources.js';
import { StateStore, STORAGE_KEYS } from '../core/state-store.js';
import { detectModelVersion } from '../runtime/factory.js';
import type { ModelSetting } from '../runtime/types.js';
import type {
  CdnModelList,
  ModelListEntry,
  ResolvedModel,
  WidgetConfig,
} from './types.js';

export interface ModelServiceOptions {
  cdnPath?: string;
  apiPath?: string;
  models?: ModelListEntry[];
}

/**
 * Resolves model ids / texture (skin) ids to concrete setting URLs and
 * persists the current selection.
 */
export class ModelService {
  public readonly useCDN: boolean;
  private readonly cdnPath: string;
  private readonly store: StateStore;
  private readonly localModels: ModelListEntry[];
  private modelList: CdnModelList | null = null;

  private _modelId: number;
  private _textureId: number;

  private constructor(options: ModelServiceOptions, store: StateStore, defaultModelId?: number) {
    let { apiPath, cdnPath } = options;
    let useCDN = false;
    if (typeof cdnPath === 'string') {
      if (!cdnPath.endsWith('/')) cdnPath += '/';
      useCDN = true;
    } else if (typeof apiPath === 'string') {
      if (!apiPath.endsWith('/')) apiPath += '/';
      cdnPath = apiPath;
      useCDN = true;
      logger.warn('apiPath option is deprecated. Please use cdnPath instead.');
    }

    this.useCDN = useCDN;
    this.cdnPath = cdnPath || '';
    this.store = store;
    this.localModels = options.models ?? [];

    const storedModelId = store.getNumber(STORAGE_KEYS.modelId, -1);
    this._modelId = storedModelId >= 0 ? storedModelId : defaultModelId ?? 0;
    this._textureId = store.getNumber(STORAGE_KEYS.modelTexturesId, -1);
    if (this._textureId < 0) this._textureId = 0;
  }

  /**
   * Create the service and validate the persisted selection against the
   * available model list (CDN mode fetches model_list.json).
   */
  static async create(
    config: WidgetConfig,
    models: ModelListEntry[],
    store: StateStore
  ): Promise<ModelService> {
    const service = new ModelService(
      { cdnPath: config.cdnPath, apiPath: config.apiPath, models },
      store,
      config.modelId
    );
    if (!service.useCDN && service.localModels.length === 0) {
      throw new Error('Invalid initWidget argument: no models configured.');
    }

    if (service.useCDN) {
      service.modelList = await fetchJson<CdnModelList>(
        `${service.cdnPath}model_list.json`
      );
      if (!service.modelList) {
        throw new Error(`Failed to load model list from ${service.cdnPath}`);
      }
      if (service.modelId >= service.modelList.models.length) {
        service.modelId = 0;
      }
      const modelName = service.modelList.models[service.modelId];
      if (Array.isArray(modelName)) {
        if (service.textureId >= modelName.length) {
          service.textureId = 0;
        }
      } else {
        const settingPath = `${service.cdnPath}model/${modelName}/index.json`;
        const setting = await fetchJson<ModelSetting>(settingPath);
        if (setting && detectModelVersion(setting) === 2) {
          const textureCache = await service.loadTextureCache(modelName);
          if (textureCache.length > 0 && service.textureId >= textureCache.length) {
            service.textureId = 0;
          }
        }
      }
    } else {
      if (service.modelId >= service.localModels.length) {
        service.modelId = 0;
      }
      const paths = service.localModels[service.modelId]?.paths ?? [];
      if (service.textureId >= paths.length) {
        service.textureId = 0;
      }
    }
    return service;
  }

  get modelId(): number {
    return this._modelId;
  }

  set modelId(value: number) {
    this._modelId = value;
    this.store.setNumber(STORAGE_KEYS.modelId, value);
  }

  get textureId(): number {
    return this._textureId;
  }

  set textureId(value: number) {
    this._textureId = value;
    this.store.setNumber(STORAGE_KEYS.modelTexturesId, value);
  }

  get modelCount(): number {
    return this.useCDN ? this.modelList?.models.length ?? 0 : this.localModels.length;
  }

  /** Number of skins available for the current model (0/1 when unknown). */
  async textureCount(): Promise<number> {
    if (this.useCDN) {
      const entry = this.modelList?.models[this.modelId];
      if (Array.isArray(entry)) return entry.length;
      if (!entry) return 1;
      const settingPath = `${this.cdnPath}model/${entry}/index.json`;
      const setting = await fetchJson<ModelSetting>(settingPath);
      if (setting && detectModelVersion(setting) === 2) {
        const cache = await this.loadTextureCache(entry);
        return cache.length;
      }
      return 1;
    }
    return this.localModels[this.modelId]?.paths.length ?? 1;
  }

  private currentCdnModelName(): string | undefined {
    const entry = this.modelList?.models[this.modelId];
    return Array.isArray(entry) ? entry[this.textureId] : entry;
  }

  private async loadTextureCache(modelName: string): Promise<any[]> {
    const cache = await fetchJson<any[]>(
      `${this.cdnPath}model/${modelName}/textures.cache`
    );
    return cache || [];
  }

  /**
   * Resolve the currently selected model to a setting path + JSON.
   */
  async resolveCurrent(): Promise<ResolvedModel | null> {
    if (this.useCDN) {
      const modelName = this.currentCdnModelName();
      if (!modelName) return null;
      const settingPath = `${this.cdnPath}model/${modelName}/index.json`;
      const setting = await fetchJson<ModelSetting>(settingPath);
      if (!setting) return null;
      if (detectModelVersion(setting) === 2) {
        const textureCache = await this.loadTextureCache(modelName);
        if (textureCache.length > 0) {
          let textures = textureCache[this.textureId];
          if (typeof textures === 'string') textures = [textures];
          setting.textures = textures;
        }
      }
      const message = this.modelList?.messages?.[this.modelId];
      return { settingPath, setting, message };
    }

    const entry = this.localModels[this.modelId];
    if (!entry) return null;
    const settingPath = entry.paths[this.textureId];
    if (!settingPath) return null;
    const setting = await fetchJson<ModelSetting>(settingPath);
    if (!setting) return null;
    return { settingPath, setting, message: entry.message };
  }

  /**
   * Resolve an arbitrary setting URL (direct path mode).
   */
  async resolveByPath(settingPath: string): Promise<ResolvedModel | null> {
    const setting = await fetchJson<ModelSetting>(settingPath);
    if (!setting) return null;
    return { settingPath, setting };
  }

  /**
   * Advance to the next model; returns the resolved model and its message.
   */
  async nextModel(): Promise<ResolvedModel | null> {
    this.textureId = 0;
    const count = this.modelCount;
    if (count === 0) return null;
    this.modelId = (this.modelId + 1) % count;
    return this.resolveCurrent();
  }

  /**
   * Pick another skin of the current model; null when none available.
   */
  async randomTexture(): Promise<ResolvedModel | null> {
    const count = await this.textureCount();
    if (count <= 1) return null;
    const idx = Math.floor(Math.random() * (count - 1));
    this.textureId = idx >= this.textureId ? idx + 1 : idx;
    return this.resolveCurrent();
  }

  /**
   * Select a model by id; null when out of range.
   */
  async setModelById(id: number): Promise<ResolvedModel | null> {
    if (id < 0 || id >= this.modelCount) return null;
    this.textureId = 0;
    this.modelId = id;
    return this.resolveCurrent();
  }

  /**
   * Select a skin by id for the current model; null when out of range.
   */
  async setTextureById(id: number): Promise<ResolvedModel | null> {
    const count = await this.textureCount();
    if (id < 0 || id >= count) return null;
    this.textureId = id;
    return this.resolveCurrent();
  }
}
