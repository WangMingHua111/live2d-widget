/**
 * @file External resource loading utilities (adapter over fetch/DOM APIs).
 * @module core/resources
 */
/**
 * Load an external script (or stylesheet) once and resolve when loaded.
 * Subsequent calls with the same URL resolve immediately.
 * @param url - Resource URL.
 * @param type - Either 'js' or 'css'.
 */
export declare function loadExternalResource(url: string, type: 'js' | 'css'): Promise<string>;
/**
 * Fetch and parse a JSON resource, with optional in-memory caching.
 * @param url - JSON URL.
 * @param cache - Whether to cache successful results (default true).
 */
export declare function fetchJson<T = any>(url: string, cache?: boolean): Promise<T | null>;
/**
 * Fetch a binary resource as ArrayBuffer, with in-memory caching.
 * @param url - Binary URL.
 */
export declare function fetchArrayBuffer(url: string): Promise<ArrayBuffer>;
/**
 * Load an image element with cross-origin support.
 * @param url - Image URL.
 */
export declare function loadImage(url: string): Promise<HTMLImageElement>;
