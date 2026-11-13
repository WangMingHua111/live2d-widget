import { ModelSetting } from '../types.js';
export interface MotionEntry {
    file: string;
    sound?: string;
    fadeInTime: number;
    fadeOutTime: number;
}
export interface ExpressionEntry {
    name: string;
    file: string;
}
export interface HitAreaEntry {
    id: string;
    name: string;
}
/**
 * Typed view over a parsed model3.json document.
 */
export declare class Model3Json {
    readonly raw: ModelSetting;
    readonly mocFile: string;
    readonly textures: string[];
    readonly physicsFile: string | null;
    readonly poseFile: string | null;
    readonly displayInfoFile: string | null;
    readonly userDataFile: string | null;
    readonly expressions: ExpressionEntry[];
    readonly motions: Record<string, MotionEntry[]>;
    readonly motionGroups: string[];
    readonly hitAreas: HitAreaEntry[];
    readonly eyeBlinkParameterIds: string[];
    readonly lipSyncParameterIds: string[];
    readonly layout: Record<string, number> | undefined;
    constructor(json: ModelSetting);
    getMotionCount(group: string): number;
    getMotion(group: string, index: number): MotionEntry | null;
}
