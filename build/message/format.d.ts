import type { SeasonMessage, TimeGreeting } from './config.js';
export declare function randomText(text: string | string[], random?: () => number): string;
export declare function formatTemplate(template: string, ...args: string[]): string;
export interface WelcomeContext {
    pathname: string;
    hour: number;
    title: string;
    referrer: string;
    hostname: string;
    time?: TimeGreeting[];
    welcome?: string;
    referrerTemplate?: string;
}
export declare function pickWelcomeMessage(context: WelcomeContext): string;
export declare function seasonalMessages(seasons: SeasonMessage[] | undefined, now: Date, random?: () => number): string[];
