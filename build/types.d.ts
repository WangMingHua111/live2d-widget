import type { LogLevel } from './logger.js';
export interface MotionAction {
    motion: string;
    index?: number;
}
export interface ExpressionAction {
    expression: string;
}
export type ActionConfig = MotionAction | ExpressionAction;
export interface WidgetConfig {
    model: string;
    cubism2Core?: string;
    cubism5Core?: string;
    actions?: Record<string, ActionConfig>;
    waifuPath?: string;
    drag?: boolean;
    logLevel?: LogLevel;
}
export interface ResolvedConfig {
    model: string;
    cubism2Core?: string;
    cubism5Core?: string;
    actions: Record<string, ActionConfig>;
    waifuPath?: string;
    drag: boolean;
    logLevel: LogLevel;
}
export type ActionFailureCode = 'ACTION_NOT_FOUND' | 'MOTION_NOT_FOUND' | 'EXPRESSION_NOT_FOUND';
export type ActionResult = {
    ok: true;
} | {
    ok: false;
    code: ActionFailureCode;
};
export interface ShowMessageOptions {
    duration?: number;
}
export interface Live2DWidget {
    readonly ready: Promise<void>;
    showMessage(text: string, options?: ShowMessageOptions): Promise<void>;
    triggerAction(name: string): Promise<ActionResult>;
}
