import { LogLevel } from '../core/logger.js';
import { ModelSetting } from '../runtime/types.js';
/** One entry of the local `models` list from the tips configuration. */
export interface ModelListEntry {
    /** Human readable name. */
    name: string;
    /** Setting JSON URLs; acts as the skin (texture) list of the model. */
    paths: string[];
    /** Message shown when this model is loaded. */
    message?: string;
}
/** Shape of `model_list.json` used in CDN mode. */
export interface CdnModelList {
    messages?: string[];
    models: (string | string[])[];
}
/** Time-based greeting configuration. */
export type TimeGreeting = {
    /** Time period, format "HH-HH". */
    hour: string;
    /** Message shown during this period. */
    text: string;
}[];
/** Selector based tips entry. */
export interface SelectorTip {
    selector: string;
    text: string | string[];
}
/** Seasonal tips entry. */
export interface SeasonTip {
    /** Date range, format "MM/DD" or "MM/DD-MM/DD". */
    date: string;
    text: string | string[];
}
/** Message templates from the tips configuration. */
export interface TipsMessages {
    default: string[];
    console: string;
    copy: string;
    visibilitychange: string;
    changeSuccess: string;
    changeFail: string;
    photo: string;
    goodbye: string;
    welcome: string;
    referrer: string;
    hoverBody: string | string[];
    tapBody: string | string[];
}
/** Full tips configuration (waifu-tips.json). */
export interface Tips {
    message: TipsMessages;
    time: TimeGreeting;
    mouseover: SelectorTip[];
    click: SelectorTip[];
    seasons: SeasonTip[];
    models: ModelListEntry[];
}
/** Options accepted by `initWidget`. */
export interface WidgetConfig {
    /** Path to the tips configuration JSON (waifu-tips.json). */
    waifuPath?: string;
    /** Path to the CDN root providing model_list.json (CDN mode). */
    cdnPath?: string;
    /** Deprecated alias of cdnPath. */
    apiPath?: string;
    /** URL of the Cubism 2 core script (live2d.min.js). */
    cubism2Path?: string;
    /** URL of the Cubism 5 core script (live2dcubismcore.min.js). */
    cubism5Path?: string;
    /** Initial model id. */
    modelId?: number;
    /** Enable dragging of the widget. */
    drag?: boolean;
    /** Log level. */
    logLevel?: LogLevel;
    /** Motion sound volume for lip sync, 0..1 (Cubism 5 only). */
    motionVolume?: number;
}
/** A resolved model ready to be loaded by a runtime. */
export interface ResolvedModel {
    /** URL of the model setting JSON. */
    settingPath: string;
    /** Parsed model setting JSON. */
    setting: ModelSetting;
    /** Optional message associated with the model. */
    message?: string;
}
/** Snapshot of the current model state, returned by `widget.getModelInfo()`. */
export interface ModelInfo {
    modelId: number;
    textureId: number;
    version: 2 | 5 | null;
    modelCount: number;
    motionGroups: string[];
    expressions: string[];
    settingPath: string | null;
}
