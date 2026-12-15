export interface TimeGreeting {
    hour: string;
    text: string;
}
export interface SelectorMessage {
    selector: string;
    text: string | string[];
}
export interface SeasonMessage {
    date: string;
    text: string | string[];
}
export interface MessageTexts {
    default?: string[];
    copy?: string;
    visibilitychange?: string;
    welcome?: string;
    referrer?: string;
}
export interface MessageConfig {
    message?: MessageTexts;
    time?: TimeGreeting[];
    seasons?: SeasonMessage[];
    mouseover?: SelectorMessage[];
    click?: SelectorMessage[];
}
export declare function normalizeMessageConfig(input: unknown): MessageConfig;
