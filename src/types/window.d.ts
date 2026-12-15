import type { Live2DWidget, WidgetConfig } from '../types.js';

declare global {
  interface Window {
    initWidget: (config: WidgetConfig) => Live2DWidget;
    live2dWidget: Live2DWidget;
  }
}

export {};
