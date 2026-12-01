/// <reference types="vite/client" />

declare module '*.glsl?raw' {
  const src: string;
  export default src;
}

export interface FluidDebugHandle {
  getDiagnostics: () => {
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
  };
  triggerShockPulse: (normX?: number, normY?: number) => void;
  injectSweep: (points: Array<[number, number]>) => void;
}

declare global {
  interface Window {
    __FLUID_DEBUG__?: FluidDebugHandle;
  }
}
