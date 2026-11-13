/**
 * @file Leveled logger.
 * @module core/logger
 */
/**
 * Available log levels, ordered from the least to the most verbose.
 */
export type LogLevel = 'error' | 'warn' | 'info' | 'trace';
/**
 * Simple leveled logger writing to the console.
 */
export declare class Logger {
    private level;
    constructor(level?: LogLevel);
    setLevel(level: LogLevel | undefined): void;
    getLevel(): LogLevel;
    private shouldLog;
    error(message: unknown, ...args: unknown[]): void;
    warn(message: unknown, ...args: unknown[]): void;
    info(message: unknown, ...args: unknown[]): void;
    trace(message: unknown, ...args: unknown[]): void;
}
/**
 * Shared default logger instance used across the library.
 */
declare const logger: Logger;
export default logger;
