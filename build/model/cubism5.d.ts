import type { ModelCapabilities, ModelRuntime } from './runtime.js';
export declare class Cubism5Runtime implements ModelRuntime {
    private delegate;
    private canvas;
    private capabilities;
    load(host: HTMLElement, modelUrl: string, modelJson: unknown): Promise<ModelCapabilities>;
    playMotion(group: string, index?: number): 'started' | 'motion-not-found';
    setExpression(name: string): 'started' | 'expression-not-found';
    destroy(): void;
}
