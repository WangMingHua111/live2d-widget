/**
 * @file `initWidget` entry: validates the configuration, mounts the toggle
 * button and builds the Widget (builder pattern).
 * @module widget/builder
 */

import logger from '../core/logger.js';
import { StateStore, STORAGE_KEYS } from '../core/state-store.js';
import type { WidgetConfig } from '../domain/types.js';
import { WidgetShell } from '../ui/shell.js';
import { Widget } from './widget.js';

/**
 * Initialize the Live2D widget.
 *
 * @param config - Widget configuration.
 * @returns The widget facade exposing messages, motions, expressions,
 * model/texture switching and events; `null` when the widget is disabled
 * via localStorage (after `widget.disable()`).
 */
export async function initWidget(config: WidgetConfig): Promise<Widget | null> {
  if (typeof config === 'string' || !config) {
    logger.error(
      'Your config for Live2D initWidget is outdated. initWidget now accepts an options object and returns the widget API. See README for migration.'
    );
    return null;
  }

  logger.setLevel(config.logLevel);

  const store = new StateStore();
  if (store.getString(STORAGE_KEYS.waifuDisabled) === 'true') {
    return null;
  }

  const shell = new WidgetShell();
  const widget = new Widget(config, shell, store);
  shell.mountToggle(() => {
    void widget.onToggleClick();
  });

  if (Widget.wasRecentlyQuit(store)) {
    // Stay dormant; the toggle button wakes the widget on click.
    setTimeout(() => shell.showToggle(), 0);
  } else {
    await widget.wake();
  }

  return widget;
}
