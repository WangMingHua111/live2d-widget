/**
 * @file Persistent UI state (repository over localStorage).
 * @module core/state-store
 */

import logger from './logger.js';

/**
 * Keys kept compatible with previous releases so returning visitors keep
 * their model selection and quit state.
 */
export const STORAGE_KEYS = {
  modelId: 'modelId',
  modelTexturesId: 'modelTexturesId',
  waifuDisplay: 'waifu-display',
  waifuDisabled: 'waifu-disabled',
} as const;

/**
 * Safe wrapper around localStorage. Every access is guarded because
 * localStorage may throw in private browsing modes or sandboxed frames.
 */
export class StateStore {
  private get storage(): Storage | null {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  getNumber(key: string, fallback: number): number {
    const raw = this.storage?.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    const value = parseInt(raw, 10);
    return Number.isNaN(value) ? fallback : value;
  }

  setNumber(key: string, value: number): void {
    try {
      this.storage?.setItem(key, String(value));
    } catch (err) {
      logger.warn('StateStore.setNumber failed', err);
    }
  }

  getString(key: string): string | null {
    try {
      return this.storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  setString(key: string, value: string): void {
    try {
      this.storage?.setItem(key, value);
    } catch (err) {
      logger.warn('StateStore.setString failed', err);
    }
  }

  remove(key: string): void {
    try {
      this.storage?.removeItem(key);
    } catch (err) {
      logger.warn('StateStore.remove failed', err);
    }
  }
}
