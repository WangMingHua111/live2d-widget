import { normalizeConfig } from './config.js';
import logger from './logger.js';
import type { Live2DWidget, WidgetConfig } from './types.js';
import { WidgetController } from './widget.js';

let instance: Live2DWidget | null = null;

export function initWidget(config: WidgetConfig): Live2DWidget {
  const resolved = normalizeConfig(config);
  if (instance) {
    logger.warn('Live2D widget is already initialized; returning the existing instance.');
    return instance;
  }

  logger.setLevel(resolved.logLevel);
  const controller = new WidgetController(resolved);
  instance = controller;
  window.live2dWidget = controller;
  return controller;
}

window.initWidget = initWidget;
