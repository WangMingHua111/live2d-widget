export class WidgetError extends Error {
    constructor(code, message, options) {
        super(message, options);
        this.code = code;
        this.name = 'WidgetError';
    }
}
