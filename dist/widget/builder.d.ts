import { WidgetConfig } from '../domain/types.js';
import { Widget } from './widget.js';
/**
 * Initialize the Live2D widget.
 *
 * @param config - Widget configuration.
 * @returns The widget facade exposing messages, motions, expressions,
 * model/texture switching and events; `null` when the widget is disabled
 * via localStorage (after `widget.disable()`).
 */
export declare function initWidget(config: WidgetConfig): Promise<Widget | null>;
