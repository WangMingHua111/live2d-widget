/**
 * @file Leveled logger.
 * @module core/logger
 */

/**
 * Available log levels, ordered from the least to the most verbose.
 */
export type LogLevel = 'error' | 'warn' | 'info' | 'trace';

const levelOrder: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  trace: 3,
};

/**
 * Simple leveled logger writing to the console.
 */
export class Logger {
  private level: LogLevel;

  constructor(level: LogLevel = 'info') {
    this.level = level;
  }

  setLevel(level: LogLevel | undefined): void {
    if (!level) return;
    this.level = level;
  }

  getLevel(): LogLevel {
    return this.level;
  }

  private shouldLog(level: LogLevel): boolean {
    return levelOrder[level] <= levelOrder[this.level];
  }

  error(message: unknown, ...args: unknown[]): void {
    if (this.shouldLog('error')) {
      console.error('[Live2D Widget][ERROR]', message, ...args);
    }
  }

  warn(message: unknown, ...args: unknown[]): void {
    if (this.shouldLog('warn')) {
      console.warn('[Live2D Widget][WARN]', message, ...args);
    }
  }

  info(message: unknown, ...args: unknown[]): void {
    if (this.shouldLog('info')) {
      console.log('[Live2D Widget][INFO]', message, ...args);
    }
  }

  trace(message: unknown, ...args: unknown[]): void {
    if (this.shouldLog('trace')) {
      console.log('[Live2D Widget][TRACE]', message, ...args);
    }
  }
}

/**
 * Shared default logger instance used across the library.
 */
const logger = new Logger();

export default logger;
