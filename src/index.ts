/**
 * @file Main ESM entry of live2d-widgets.
 * @module index
 */

import './styles/waifu.css';

// Public API
export { initWidget } from './widget/builder.js';
export { Widget } from './widget/widget.js';
export type { WidgetEvents, ChangeOptions } from './widget/widget.js';

// Configuration & data types
export type {
  WidgetConfig,
  Tips,
  TipsMessages,
  TimeGreeting,
  SelectorTip,
  SeasonTip,
  ModelListEntry,
  CdnModelList,
  ResolvedModel,
  ModelInfo,
} from './domain/types.js';

// Message API (for building custom UIs)
export { MessageBubble, welcomeMessage, i18n } from './ui/message-bubble.js';
export type { MessageOptions } from './ui/message-bubble.js';

// Core utilities
export { EventBus } from './core/event-bus.js';
export { Logger, default as logger } from './core/logger.js';
export type { LogLevel } from './core/logger.js';
export { StateStore } from './core/state-store.js';

// Runtime layer (advanced usage)
export type { IRuntime, RuntimeEvents, MotionPriority, ModelSetting } from './runtime/types.js';
export { MOTION_PRIORITY, } from './runtime/types.js';
export { RuntimeFactory, detectModelVersion } from './runtime/factory.js';
export { Cubism2Runtime } from './runtime/cubism2/index.js';
export { Cubism5Runtime } from './runtime/cubism5/index.js';

// UI building blocks (advanced usage)
export { WidgetShell } from './ui/shell.js';
export { TipsController } from './ui/tips-controller.js';
export { DragController } from './ui/drag-controller.js';
export { ModelService } from './domain/model-service.js';

/** Library version, injected at build time. */
declare const __WIDGET_VERSION__: string;
export const version: string = typeof __WIDGET_VERSION__ !== 'undefined' ? __WIDGET_VERSION__ : 'dev';
