export type DebugVisualizationMode = 0 | 1 | 2 | 3;

export interface FluidConfig {
  simResolution: number;
  dyeResolution: number;
  velocityDissipation: number;
  densityDissipation: number;
  curl: number;
  splatRadius: number;
  splatForce: number;
  pressureIterations: number;
  pressureDecay: number;
  distortion: number;
  maskThresholdLow: number;
  maskThresholdHigh: number;
  edgeGlow: number;
  debugMode: DebugVisualizationMode;
  ambientMotion: boolean;
}

export const DEFAULT_FLUID_CONFIG: FluidConfig = {
  simResolution: 128,
  dyeResolution: 512,
  velocityDissipation: 0.97,
  densityDissipation: 0.965,
  curl: 22.0,
  splatRadius: 0.0032,
  splatForce: 4800,
  pressureIterations: 18,
  pressureDecay: 0.8,
  distortion: 0.018,
  maskThresholdLow: 0.08,
  maskThresholdHigh: 0.45,
  edgeGlow: 0.06,
  debugMode: 0,
  ambientMotion: true,
};

export interface FluidDiagnostics {
  backend: 'webgl2' | 'canvas2d' | 'reduced-motion';
  fps: number;
  frameTimeMs: number;
  isPaused: boolean;
  simWidth: number;
  simHeight: number;
  dyeWidth: number;
  dyeHeight: number;
  cursorUv: [number, number];
  cursorSpeed: number;
  splatCount: number;
}

export interface FluidEngineInstance {
  pause(): void;
  resume(): void;
  resize(): void;
  updateConfig(partial: Partial<FluidConfig>): void;
  getConfig(): FluidConfig;
  getDiagnostics(): FluidDiagnostics;
  triggerShockPulse(normX?: number, normY?: number): void;
  injectSweep(points: Array<[number, number]>): void;
  destroy(): void;
}
