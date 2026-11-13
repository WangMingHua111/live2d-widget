import { Cubism5Model } from './model.js';
/**
 * Manages mutually exclusive part groups with eased opacity transitions.
 */
export declare class Cubism5Pose {
    private partGroups;
    private partGroupCounts;
    private fadeTimeSeconds;
    private lastModel;
    static load(url: string): Promise<Cubism5Pose | null>;
    private parse;
    updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void;
    private reset;
    private copyPartOpacities;
    private doFade;
}
