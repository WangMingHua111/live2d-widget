export type WidgetErrorCode =
  | 'MODEL_FETCH_FAILED'
  | 'MODEL_JSON_INVALID'
  | 'CORE_PATH_MISSING'
  | 'CORE_LOAD_FAILED'
  | 'CORE_GLOBAL_MISSING'
  | 'RUNTIME_UNAVAILABLE'
  | 'MODEL_LOAD_FAILED'
  | 'WEBGL_UNAVAILABLE';

export class WidgetError extends Error {
  constructor(
    public readonly code: WidgetErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'WidgetError';
  }
}
