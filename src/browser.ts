/**
 * @file Browser (IIFE) entry: mounts the public API on `window.Live2DWidgets`.
 * @module browser
 */

import { initWidget } from './widget/builder.js';
import { Widget } from './widget/widget.js';
import { EventBus } from './core/event-bus.js';
import logger from './core/logger.js';

declare const __WIDGET_VERSION__: string;

const Live2DWidgets = {
  initWidget,
  Widget,
  EventBus,
  logger,
  version: typeof __WIDGET_VERSION__ !== 'undefined' ? __WIDGET_VERSION__ : 'dev',
};

(window as any).Live2DWidgets = Live2DWidgets;
