import { applyCoverUv, capDpr, computeCoverUvRatio, computeSplatSubsteps } from './math';
import {
  DEFAULT_FLUID_CONFIG,
  FluidConfig,
  FluidDiagnostics,
  FluidEngineInstance,
} from './types';

interface TrailNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export interface EngineCallbacks {
  onTelemetry?: (cursorUv: [number, number], speed: number) => void;
}

export class Canvas2DFallbackEngine implements FluidEngineInstance {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly maskCanvas: HTMLCanvasElement;
  private readonly maskCtx: CanvasRenderingContext2D;
  private readonly alphaCanvas: HTMLCanvasElement;
  private readonly alphaCtx: CanvasRenderingContext2D;
  private readonly callbacks: EngineCallbacks;

  private config: FluidConfig;
  private baseImg: HTMLImageElement | null = null;
  private revealImg: HTMLImageElement | null = null;
  private trail: TrailNode[] = [];
  private rafId: number | null = null;
  private paused = false;
  private destroyed = false;
  private lastTime = performance.now();
  private fps = 60;
  private frameTimeMs = 16.6;
  private splatCount = 0;
  private cursorUv: [number, number] = [0.5, 0.5];
  private prevPointer: { x: number; y: number } | null = null;
  private cursorSpeed = 0;

  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onPointerReset: () => void;
  private readonly onTouchMove: (e: TouchEvent) => void;
  private readonly onResize: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    baseImageUrl: string,
    revealImageUrl: string,
    initialConfig: Partial<FluidConfig> = {},
    callbacks: EngineCallbacks = {}
  ) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Unable to acquire 2D canvas context for fallback engine.');
    }
    this.canvas = canvas;
    this.ctx = ctx;
    this.maskCanvas = document.createElement('canvas');
    const maskCtx = this.maskCanvas.getContext('2d');
    if (!maskCtx) {
      throw new Error('Unable to acquire offscreen 2D mask context.');
    }
    this.maskCtx = maskCtx;
    this.alphaCanvas = document.createElement('canvas');
    const alphaCtx = this.alphaCanvas.getContext('2d');
    if (!alphaCtx) {
      throw new Error('Unable to acquire offscreen 2D alpha context.');
    }
    this.alphaCtx = alphaCtx;
    this.callbacks = callbacks;
    this.config = { ...DEFAULT_FLUID_CONFIG, ...initialConfig };

    this.loadImage(baseImageUrl, (img) => {
      this.baseImg = img;
    });
    this.loadImage(revealImageUrl, (img) => {
      this.revealImg = img;
    });

    this.onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      this.handlePointerInput(e.clientX, e.clientY);
    };
    this.onPointerReset = () => {
      this.prevPointer = null;
    };
    this.onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) {
        this.handlePointerInput(touch.clientX, touch.clientY);
      }
    };
    this.onResize = () => this.resize();

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('blur', this.onPointerReset, { passive: true });
    document.addEventListener('pointerleave', this.onPointerReset, { passive: true });
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this.onPointerReset, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });

    this.resize();
    this.triggerShockPulse(0.55, 0.48);
    this.loop(performance.now());
  }

  private loadImage(url: string, onLoad: (img: HTMLImageElement) => void): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.destroyed) {
        onLoad(img);
      }
    };
    img.src = url;
  }

  private handlePointerInput(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = (clientX - rect.left) / rect.width;
    const y = 1 - (clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      this.prevPointer = null;
      return;
    }

    this.cursorUv = [x, y];
    if (!this.prevPointer) {
      this.prevPointer = { x, y };
      this.pushNode(x, y, 0, 0);
      return;
    }

    const aspect = rect.width / Math.max(1, rect.height);
    const substeps = computeSplatSubsteps(this.prevPointer.x, this.prevPointer.y, x, y, aspect);
    let maxStepSpeed = 0;
    for (const s of substeps) {
      this.pushNode(s.x, s.y, s.dx * 0.35, s.dy * 0.35);
      maxStepSpeed = Math.max(maxStepSpeed, Math.hypot(s.dx, s.dy));
    }
    this.cursorSpeed = maxStepSpeed * 60;
    this.prevPointer = { x, y };
    this.callbacks.onTelemetry?.(this.cursorUv, this.cursorSpeed);
  }

  private pushNode(x: number, y: number, vx: number, vy: number): void {
    const minDim = Math.min(this.canvas.width, this.canvas.height);
    const radius = Math.max(36, Math.sqrt(this.config.splatRadius) * minDim * 1.45);
    this.trail.push({ x, y, vx, vy, radius, alpha: 0.92 });
    if (this.trail.length > 96) {
      this.trail.shift();
    }
    this.splatCount += 1;
  }

  public triggerShockPulse(normX = 0.55, normY = 0.48): void {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.pushNode(
        normX + Math.cos(a) * 0.03,
        normY + Math.sin(a) * 0.03,
        Math.cos(a) * 0.008,
        Math.sin(a) * 0.008
      );
    }
  }

  public injectSweep(points: Array<[number, number]>): void {
    if (points.length === 0) return;
    let prev = points[0];
    this.pushNode(prev[0], prev[1], 0, 0);
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    for (let i = 1; i < points.length; i++) {
      const curr = points[i];
      const substeps = computeSplatSubsteps(prev[0], prev[1], curr[0], curr[1], aspect);
      for (const s of substeps) {
        this.pushNode(s.x, s.y, s.dx * 0.35, s.dy * 0.35);
      }
      this.cursorUv = curr;
      prev = curr;
    }
  }

  public pause(): void {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resume(): void {
    if (this.destroyed || !this.paused) return;
    this.paused = false;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public resize(): void {
    const dpr = capDpr(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.maskCanvas.width = w;
      this.maskCanvas.height = h;
      this.alphaCanvas.width = w;
      this.alphaCanvas.height = h;
    }
  }

  public updateConfig(partial: Partial<FluidConfig>): void {
    this.config = { ...this.config, ...partial };
  }

  public getConfig(): FluidConfig {
    return { ...this.config };
  }

  public getDiagnostics(): FluidDiagnostics {
    return {
      backend: 'canvas2d',
      fps: Math.round(this.fps),
      frameTimeMs: Number(this.frameTimeMs.toFixed(2)),
      isPaused: this.paused,
      simWidth: this.canvas.width,
      simHeight: this.canvas.height,
      dyeWidth: this.canvas.width,
      dyeHeight: this.canvas.height,
      cursorUv: this.cursorUv,
      cursorSpeed: Number(this.cursorSpeed.toFixed(3)),
      splatCount: this.splatCount,
    };
  }

  private drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
    const ratio = computeCoverUvRatio(w, h, img.naturalWidth || w, img.naturalHeight || h);
    const topLeft = applyCoverUv(0, 0, ratio);
    const botRight = applyCoverUv(1, 1, ratio);
    const sx = topLeft.x * img.naturalWidth;
    const sy = topLeft.y * img.naturalHeight;
    const sw = (botRight.x - topLeft.x) * img.naturalWidth;
    const sh = (botRight.y - topLeft.y) * img.naturalHeight;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }

  private loop = (now: number): void => {
    if (this.destroyed || this.paused) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.0166);
    const rawElapsed = Math.max(1, now - this.lastTime);
    this.frameTimeMs = rawElapsed;
    this.fps = this.fps * 0.9 + (1000 / rawElapsed) * 0.1;
    this.lastTime = now;

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.fillStyle = '#0A0B0D';
    this.ctx.fillRect(0, 0, w, h);

    if (this.baseImg) {
      this.drawCoverImage(this.ctx, this.baseImg, w, h);
    }

    const decay = Math.pow(this.config.densityDissipation, dt * 60);
    const velDecay = Math.pow(this.config.velocityDissipation, dt * 60);
    this.trail = this.trail.filter((node) => {
      node.x += node.vx * dt * 15;
      node.y += node.vy * dt * 15;
      node.vx *= velDecay;
      node.vy *= velDecay;
      node.alpha *= decay;
      return node.alpha > 0.02;
    });

    if (this.revealImg && this.trail.length > 0) {
      this.maskCtx.clearRect(0, 0, w, h);
      this.maskCtx.globalCompositeOperation = 'source-over';
      this.drawCoverImage(this.maskCtx, this.revealImg, w, h);
      this.maskCtx.globalCompositeOperation = 'destination-in';

      this.alphaCtx.clearRect(0, 0, w, h);
      for (const node of this.trail) {
        const px = node.x * w;
        const py = (1 - node.y) * h;
        const grad = this.alphaCtx.createRadialGradient(px, py, 0, px, py, node.radius);
        grad.addColorStop(0, `rgba(255,255,255,${node.alpha})`);
        grad.addColorStop(0.65, `rgba(255,255,255,${node.alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        this.alphaCtx.fillStyle = grad;
        this.alphaCtx.beginPath();
        this.alphaCtx.arc(px, py, node.radius, 0, Math.PI * 2);
        this.alphaCtx.fill();
      }
      this.maskCtx.drawImage(this.alphaCanvas, 0, 0);
      this.maskCtx.globalCompositeOperation = 'source-over';
      this.ctx.drawImage(this.maskCanvas, 0, 0);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    this.destroyed = true;
    this.pause();
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('blur', this.onPointerReset);
    document.removeEventListener('pointerleave', this.onPointerReset);
    this.canvas.removeEventListener('touchmove', this.onTouchMove);
    this.canvas.removeEventListener('touchend', this.onPointerReset);
    window.removeEventListener('resize', this.onResize);
  }
}
