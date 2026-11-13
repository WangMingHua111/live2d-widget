/**
 * @file External resource loading utilities (adapter over fetch/DOM APIs).
 * @module core/resources
 */

import logger from './logger.js';

const loadedScripts = new Set<string>();
const jsonCache = new Map<string, unknown>();
const bufferCache = new Map<string, ArrayBuffer>();

/**
 * Load an external script (or stylesheet) once and resolve when loaded.
 * Subsequent calls with the same URL resolve immediately.
 * @param url - Resource URL.
 * @param type - Either 'js' or 'css'.
 */
export function loadExternalResource(url: string, type: 'js' | 'css'): Promise<string> {
  if (type === 'js' && loadedScripts.has(url)) {
    return Promise.resolve(url);
  }
  return new Promise((resolve, reject) => {
    let tag: HTMLScriptElement | HTMLLinkElement;
    if (type === 'css') {
      tag = document.createElement('link');
      tag.rel = 'stylesheet';
      tag.href = url;
    } else {
      tag = document.createElement('script');
      tag.src = url;
    }
    tag.onload = () => {
      if (type === 'js') loadedScripts.add(url);
      resolve(url);
    };
    tag.onerror = () => reject(new Error(`Failed to load resource: ${url}`));
    document.head.appendChild(tag);
  });
}

/**
 * Fetch and parse a JSON resource, with optional in-memory caching.
 * @param url - JSON URL.
 * @param cache - Whether to cache successful results (default true).
 */
export async function fetchJson<T = any>(url: string, cache = true): Promise<T | null> {
  if (cache && jsonCache.has(url)) {
    return jsonCache.get(url) as T | null;
  }
  let result: T | null;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      logger.warn(`fetchJson: HTTP ${response.status} for ${url}`);
      return null;
    }
    result = (await response.json()) as T;
  } catch (err) {
    logger.warn(`fetchJson failed for ${url}`, err);
    return null;
  }
  if (cache) jsonCache.set(url, result);
  return result;
}

/**
 * Fetch a binary resource as ArrayBuffer, with in-memory caching.
 * @param url - Binary URL.
 */
export async function fetchArrayBuffer(url: string): Promise<ArrayBuffer> {
  const cached = bufferCache.get(url);
  if (cached) return cached;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
  }
  const buffer = await response.arrayBuffer();
  bufferCache.set(url, buffer);
  return buffer;
}

/**
 * Load an image element with cross-origin support.
 * @param url - Image URL.
 */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    image.src = url;
  });
}
