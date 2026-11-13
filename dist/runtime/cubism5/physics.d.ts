import { Cubism5Model } from './model.js';
/**
 * Pendulum physics rig parsed from physics3.json.
 */
export declare class Cubism5Physics {
    private subRigs;
    private fps;
    private gravity;
    private wind;
    private currentRemainTime;
    private parameterCaches;
    private parameterInputCaches;
    private currentRigOutputs;
    private previousRigOutputs;
    static load(url: string): Promise<Cubism5Physics | null>;
    private parse;
    private initializeStrands;
    /**
     * Evaluate the physics rig and write output parameters into the model.
     */
    evaluate(model: Cubism5Model, deltaTimeSeconds: number): void;
    private getOutputValue;
    private updateOutputParameterValue;
    private updateParticles;
    private interpolate;
}
