export type ModelVersion = 2 | 5;

export interface ModelCapabilities {
  motions: Record<string, number>;
  expressions: string[];
}

export interface ModelRuntime {
  load(
    host: HTMLElement,
    modelUrl: string,
    modelJson: unknown,
  ): Promise<ModelCapabilities>;
  playMotion(group: string, index?: number): 'started' | 'motion-not-found';
  setExpression(name: string): 'started' | 'expression-not-found';
  destroy(): void;
}
