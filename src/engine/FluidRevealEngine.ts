import advectionFrag from './shaders/advection.frag.glsl?raw';
import baseVert from './shaders/base.vert.glsl?raw';
import clearFrag from './shaders/clear.frag.glsl?raw';
import compositeFrag from './shaders/composite.frag.glsl?raw';
import curlFrag from './shaders/curl.frag.glsl?raw';
import divergenceFrag from './shaders/divergence.frag.glsl?raw';
import gradSubtractFrag from './shaders/gradSubtract.frag.glsl?raw';
import pressureFrag from './shaders/pressure.frag.glsl?raw';
import splatFrag from './shaders/splat.frag.glsl?raw';
import vorticityFrag from './shaders/vorticity.frag.glsl?raw';

import { Canvas2DFallbackEngine, EngineCallbacks } from './Canvas2DFallbackEngine';
import { capDpr, computeGridResolution, computeSplatSubsteps } from './math';
import {
  DEFAULT_FLUID_CONFIG,
  FluidConfig,
  FluidDiagnostics,
  FluidEngineInstance,
} from './types';

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (unit: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

interface ProgramWrapper {
  program: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation | null>;
  bind: () => void;
  uniform: (name: string) => WebGLUniformLocation | null;
}

interface ImageTextureEntry {
  texture: WebGLTexture;
  width: number;
  height: number;
}

interface FormatSpec {
  internalFormat: number;
  format: number;
  type: number;
}

export class FluidRevealEngine implements FluidEngineInstance {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly callbacks: EngineCallbacks;

  private config: FluidConfig;
  private paused = false;
  private destroyed = false;
  private rafId: number | null = null;
  private lastTime = performance.now();
  private lastPointerActivity = performance.now();
  private fps = 60;
  private frameTimeMs = 16.6;
  private splatCount = 0;
  private cursorUv: [number, number] = [0.55, 0.48];
  private prevPointer: { x: number; y: number } | null = null;
  private cursorSpeed = 0;
  private pendingPointers: Array<{ x: number; y: number; dx: number; dy: number }> = [];

  private readonly quadVao: WebGLVertexArrayObject;
  private readonly quadVbo: WebGLBuffer;
  private readonly quadIbo: WebGLBuffer;
  private readonly shaders: WebGLShader[] = [];
  private readonly programs: ProgramWrapper[] = [];
  private readonly imageTextures = new Set<WebGLTexture>();
  private simTextures: WebGLTexture[] = [];
  private simFramebuffers: WebGLFramebuffer[] = [];

  private readonly splatProgram: ProgramWrapper;
  private readonly curlProgram: ProgramWrapper;
  private readonly vorticityProgram: ProgramWrapper;
  private readonly divergenceProgram: ProgramWrapper;
  private readonly clearProgram: ProgramWrapper;
  private readonly pressureProgram: ProgramWrapper;
  private readonly gradSubtractProgram: ProgramWrapper;
  private readonly advectionProgram: ProgramWrapper;
  private readonly compositeProgram: ProgramWrapper;

  private readonly rgbaFormat: FormatSpec;
  private readonly rgFormat: FormatSpec;
  private readonly rFormat: FormatSpec;
  private readonly texFiltering: number;

  private velocity!: DoubleFBO;
  private density!: DoubleFBO;
  private pressure!: DoubleFBO;
  private curlFbo!: FBO;
  private divergenceFbo!: FBO;

  private baseImageEntry: ImageTextureEntry;
  private revealImageEntry: ImageTextureEntry;

  private readonly onPointerMove: (e: PointerEvent) => void;
  private readonly onPointerReset: () => void;
  private readonly onTouchMove: (e: TouchEvent) => void;
  private readonly onResize: () => void;
  private readonly onContextLost: (e: Event) => void;
  private readonly onContextRestored: () => void;
  private fbosInitialized = false;

  public static createWithFallback(
    canvas: HTMLCanvasElement,
    baseImageUrl: string,
    revealImageUrl: string,
    initialConfig: Partial<FluidConfig> = {},
    callbacks: EngineCallbacks = {}
  ): FluidEngineInstance {
    const forceFallback =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('fallback') === 'canvas2d';

    if (!forceFallback) {
      try {
        return new FluidRevealEngine(
          canvas,
          baseImageUrl,
          revealImageUrl,
          initialConfig,
          callbacks
        );
      } catch (err) {
        console.warn('WebGL2 FluidRevealEngine unavailable, degrading to Canvas2D fallback:', err);
      }
    }

    return new Canvas2DFallbackEngine(
      canvas,
      baseImageUrl,
      revealImageUrl,
      initialConfig,
      callbacks
    );
  }

  constructor(
    canvas: HTMLCanvasElement,
    baseImageUrl: string,
    revealImageUrl: string,
    initialConfig: Partial<FluidConfig> = {},
    callbacks: EngineCallbacks = {}
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      throw new Error('WebGL2 context not supported.');
    }

    const colorBufferFloat = gl.getExtension('EXT_color_buffer_float');
    if (!colorBufferFloat) {
      throw new Error('EXT_color_buffer_float extension unavailable.');
    }
    const linearFloat = gl.getExtension('OES_texture_float_linear');

    this.canvas = canvas;
    this.gl = gl;
    this.callbacks = callbacks;
    this.config = { ...DEFAULT_FLUID_CONFIG, ...initialConfig };
    this.texFiltering = linearFloat ? gl.LINEAR : gl.NEAREST;

    this.rgbaFormat = this.resolveRenderableFormat(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, {
      internalFormat: gl.RGBA16F,
      format: gl.RGBA,
      type: gl.HALF_FLOAT,
    });
    this.rgFormat = this.resolveRenderableFormat(gl.RG16F, gl.RG, gl.HALF_FLOAT, this.rgbaFormat);
    this.rFormat = this.resolveRenderableFormat(gl.R16F, gl.RED, gl.HALF_FLOAT, this.rgbaFormat);

    // Fullscreen quad setup
    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    const ibo = gl.createBuffer();
    if (!vao || !vbo || !ibo) {
      throw new Error('Failed to allocate WebGL2 quad buffers.');
    }
    this.quadVao = vao;
    this.quadVbo = vbo;
    this.quadIbo = ibo;

    gl.bindVertexArray(this.quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.quadIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    gl.bindVertexArray(null);

    // Compile programs
    const vertShader = this.compileShader(gl.VERTEX_SHADER, baseVert);
    this.splatProgram = this.createProgram(vertShader, splatFrag);
    this.curlProgram = this.createProgram(vertShader, curlFrag);
    this.vorticityProgram = this.createProgram(vertShader, vorticityFrag);
    this.divergenceProgram = this.createProgram(vertShader, divergenceFrag);
    this.clearProgram = this.createProgram(vertShader, clearFrag);
    this.pressureProgram = this.createProgram(vertShader, pressureFrag);
    this.gradSubtractProgram = this.createProgram(vertShader, gradSubtractFrag);
    this.advectionProgram = this.createProgram(vertShader, advectionFrag);
    this.compositeProgram = this.createProgram(vertShader, compositeFrag);

    // Initial 2x2 dark textures so hero renders immediately with zero flash
    this.baseImageEntry = this.createPlaceholderTexture(10, 11, 13);
    this.revealImageEntry = this.createPlaceholderTexture(18, 28, 42);
    this.loadImageTexture(baseImageUrl, (entry) => {
      const oldTex = this.baseImageEntry.texture;
      this.baseImageEntry = entry;
      this.deleteImageTexture(oldTex);
    });
    this.loadImageTexture(revealImageUrl, (entry) => {
      const oldTex = this.revealImageEntry.texture;
      this.revealImageEntry = entry;
      this.deleteImageTexture(oldTex);
    });

    this.resize();
    this.initFramebuffers();
    this.fbosInitialized = true;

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
    this.onResize = () => {
      this.resize();
    };
    this.onContextLost = (e: Event) => {
      e.preventDefault();
      this.pause();
    };
    this.onContextRestored = () => {
      if (this.destroyed) return;
      this.initFramebuffers();
      this.resume();
    };

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('blur', this.onPointerReset, { passive: true });
    document.addEventListener('pointerleave', this.onPointerReset, { passive: true });
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: true });
    this.canvas.addEventListener('touchend', this.onPointerReset, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
    this.canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.onContextRestored);

    // Subtle initial shockwave near vehicle nosecone so visitors immediately see the reveal
    this.triggerShockPulse(0.55, 0.48);
    this.loop(performance.now());
  }

  private resolveRenderableFormat(
    internalFormat: number,
    format: number,
    type: number,
    fallback: FormatSpec
  ): FormatSpec {
    const gl = this.gl;
    const texture = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!texture || !fbo) {
      return fallback;
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(texture);

    if (status === gl.FRAMEBUFFER_COMPLETE) {
      return { internalFormat, format, type };
    }
    return fallback;
  }

  private compileShader(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) {
      throw new Error('Failed to create WebGLShader.');
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader) ?? 'Unknown shader error';
      gl.deleteShader(shader);
      throw new Error(`Shader compilation failed: ${info}`);
    }
    this.shaders.push(shader);
    return shader;
  }

  private createProgram(vertexShader: WebGLShader, fragmentSource: string): ProgramWrapper {
    const gl = this.gl;
    const fragShader = this.compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!program) {
      throw new Error('Failed to create WebGLProgram.');
    }
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragShader);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program) ?? 'Unknown link error';
      gl.deleteProgram(program);
      throw new Error(`Program linking failed: ${info}`);
    }

    const uniforms = new Map<string, WebGLUniformLocation | null>();
    const wrapper: ProgramWrapper = {
      program,
      uniforms,
      bind: () => gl.useProgram(program),
      uniform: (name: string) => {
        if (!uniforms.has(name)) {
          uniforms.set(name, gl.getUniformLocation(program, name));
        }
        return uniforms.get(name) ?? null;
      },
    };
    this.programs.push(wrapper);
    return wrapper;
  }

  private createFBO(width: number, height: number, spec: FormatSpec, filter: number): FBO {
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const texture = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!texture || !fbo) {
      throw new Error('Failed to allocate FBO.');
    }
    this.simTextures.push(texture);
    this.simFramebuffers.push(fbo);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, spec.internalFormat, width, height, 0, spec.format, spec.type, null);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return {
      texture,
      fbo,
      width,
      height,
      texelSizeX: 1 / width,
      texelSizeY: 1 / height,
      attach: (unit: number) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return unit;
      },
    };
  }

  private createDoubleFBO(width: number, height: number, spec: FormatSpec, filter: number): DoubleFBO {
    let fbo1 = this.createFBO(width, height, spec, filter);
    let fbo2 = this.createFBO(width, height, spec, filter);
    return {
      width,
      height,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1;
      },
      set read(v: FBO) {
        fbo1 = v;
      },
      get write() {
        return fbo2;
      },
      set write(v: FBO) {
        fbo2 = v;
      },
      swap() {
        const tmp = fbo1;
        fbo1 = fbo2;
        fbo2 = tmp;
      },
    };
  }

  private disposeSimFramebuffers(): void {
    const gl = this.gl;
    for (const tex of this.simTextures) gl.deleteTexture(tex);
    for (const fbo of this.simFramebuffers) gl.deleteFramebuffer(fbo);
    this.simTextures = [];
    this.simFramebuffers = [];
  }

  private deleteImageTexture(tex: WebGLTexture): void {
    if (this.imageTextures.delete(tex)) {
      this.gl.deleteTexture(tex);
    }
  }

  private initFramebuffers(): void {
    this.disposeSimFramebuffers();

    const simRes = computeGridResolution(
      this.config.simResolution,
      this.canvas.width,
      this.canvas.height
    );
    const dyeRes = computeGridResolution(
      this.config.dyeResolution,
      this.canvas.width,
      this.canvas.height
    );

    this.velocity = this.createDoubleFBO(simRes.width, simRes.height, this.rgFormat, this.texFiltering);
    this.density = this.createDoubleFBO(dyeRes.width, dyeRes.height, this.rgbaFormat, this.texFiltering);
    this.pressure = this.createDoubleFBO(simRes.width, simRes.height, this.rFormat, this.gl.NEAREST);
    this.curlFbo = this.createFBO(simRes.width, simRes.height, this.rFormat, this.gl.NEAREST);
    this.divergenceFbo = this.createFBO(simRes.width, simRes.height, this.rFormat, this.gl.NEAREST);
  }

  private createPlaceholderTexture(r: number, g: number, b: number): ImageTextureEntry {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) {
      throw new Error('Failed to create placeholder texture.');
    }
    this.imageTextures.add(tex);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const data = new Uint8Array([
      r, g, b, 255, r, g, b, 255,
      r, g, b, 255, r, g, b, 255,
    ]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return { texture: tex, width: 1920, height: 1080 };
  }

  private loadImageTexture(url: string, onLoaded: (entry: ImageTextureEntry) => void): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.destroyed) return;
      const gl = this.gl;
      const tex = gl.createTexture();
      if (!tex) return;
      this.imageTextures.add(tex);

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, null);

      onLoaded({
        texture: tex,
        width: img.naturalWidth || 1920,
        height: img.naturalHeight || 1080,
      });
    };
    img.src = url;
  }

  private blit(target: FBO | null): void {
    const gl = this.gl;
    if (target === null) {
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    }
    gl.bindVertexArray(this.quadVao);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  private splat(x: number, y: number, dx: number, dy: number, dyeIntensity = 1.0): void {
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);

    // 1. Velocity splat
    this.splatProgram.bind();
    gl.uniform1i(this.splatProgram.uniform('uTarget'), this.velocity.read.attach(0));
    gl.uniform1f(this.splatProgram.uniform('uAspectRatio'), aspect);
    gl.uniform2f(this.splatProgram.uniform('uPoint'), x, y);
    gl.uniform3f(this.splatProgram.uniform('uColor'), dx, dy, 0.0);
    gl.uniform1f(this.splatProgram.uniform('uRadius'), this.correctRadius(this.config.splatRadius, aspect));
    gl.uniform1f(this.splatProgram.uniform('uMaxValue'), 10000.0);
    gl.uniform2f(this.splatProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 2. Density / reveal dye splat
    gl.uniform1i(this.splatProgram.uniform('uTarget'), this.density.read.attach(0));
    gl.uniform3f(this.splatProgram.uniform('uColor'), dyeIntensity, dyeIntensity, dyeIntensity);
    gl.uniform1f(this.splatProgram.uniform('uRadius'), this.correctRadius(this.config.splatRadius * 1.15, aspect));
    gl.uniform1f(this.splatProgram.uniform('uMaxValue'), 1.35);
    gl.uniform2f(this.splatProgram.uniform('uTexelSize'), this.density.texelSizeX, this.density.texelSizeY);
    this.blit(this.density.write);
    this.density.swap();

    this.splatCount += 1;
  }

  private correctRadius(radius: number, aspect: number): number {
    return aspect > 1 ? radius * aspect : radius;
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
    this.lastPointerActivity = performance.now();

    if (!this.prevPointer) {
      this.prevPointer = { x, y };
      this.pendingPointers.push({ x, y, dx: 0, dy: 0 });
      this.callbacks.onTelemetry?.(this.cursorUv, 0);
      return;
    }

    const aspect = rect.width / Math.max(1, rect.height);
    const substeps = computeSplatSubsteps(this.prevPointer.x, this.prevPointer.y, x, y, aspect);
    let maxStepSpeed = 0;
    for (const s of substeps) {
      this.pendingPointers.push({
        x: s.x,
        y: s.y,
        dx: s.dx * this.config.splatForce,
        dy: s.dy * this.config.splatForce,
      });
      maxStepSpeed = Math.max(maxStepSpeed, Math.hypot(s.dx, s.dy));
    }
    this.cursorSpeed = maxStepSpeed * 60;
    this.prevPointer = { x, y };
    this.callbacks.onTelemetry?.(this.cursorUv, this.cursorSpeed);
  }

  public triggerShockPulse(normX = 0.55, normY = 0.48): void {
    const spokes = 12;
    const speed = this.config.splatForce * 0.015;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      this.pendingPointers.push({
        x: normX + Math.cos(a) * 0.02,
        y: normY + Math.sin(a) * 0.02,
        dx: Math.cos(a) * speed,
        dy: Math.sin(a) * speed,
      });
    }
    this.lastPointerActivity = performance.now();
  }

  public injectSweep(points: Array<[number, number]>): void {
    if (points.length === 0) return;
    let prev = points[0];
    this.pendingPointers.push({ x: prev[0], y: prev[1], dx: 0, dy: 0 });
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    for (let i = 1; i < points.length; i++) {
      const curr = points[i];
      const substeps = computeSplatSubsteps(prev[0], prev[1], curr[0], curr[1], aspect);
      for (const s of substeps) {
        this.pendingPointers.push({
          x: s.x,
          y: s.y,
          dx: s.dx * this.config.splatForce,
          dy: s.dy * this.config.splatForce,
        });
      }
      this.cursorUv = curr;
      prev = curr;
    }
    this.lastPointerActivity = performance.now();
  }

  private stepSimulation(dt: number, now: number): void {
    const gl = this.gl;
    gl.disable(gl.BLEND);

    // 1. Input Splatting
    while (this.pendingPointers.length > 0) {
      const p = this.pendingPointers.shift()!;
      const speedMag = Math.hypot(p.dx, p.dy);
      const dye = Math.min(1.1, 0.38 + speedMag * 0.008);
      this.splat(p.x, p.y, p.dx, p.dy, dye);
    }

    // Gentle ambient Mach streamline when idle > 2.8s
    if (this.config.ambientMotion && now - this.lastPointerActivity > 2800) {
      const t = now * 0.00085;
      const ax = 0.62 + Math.cos(t) * 0.14;
      const ay = 0.48 + Math.sin(t * 2.0) * 0.07;
      const adx = -Math.sin(t) * 18.0;
      const ady = Math.cos(t * 2.0) * 14.0;
      this.splat(ax, ay, adx, ady, 0.16);
    }

    // 2. Curl
    this.curlProgram.bind();
    gl.uniform2f(this.curlProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.curlProgram.uniform('uVelocity'), this.velocity.read.attach(0));
    this.blit(this.curlFbo);

    // 3. Vorticity Confinement
    this.vorticityProgram.bind();
    gl.uniform2f(this.vorticityProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.vorticityProgram.uniform('uVelocity'), this.velocity.read.attach(0));
    gl.uniform1i(this.vorticityProgram.uniform('uCurl'), this.curlFbo.attach(1));
    gl.uniform1f(this.vorticityProgram.uniform('uCurlStrength'), this.config.curl);
    gl.uniform1f(this.vorticityProgram.uniform('uDt'), dt);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 4. Divergence
    this.divergenceProgram.bind();
    gl.uniform2f(this.divergenceProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.divergenceProgram.uniform('uVelocity'), this.velocity.read.attach(0));
    this.blit(this.divergenceFbo);

    // 5a. Clear Pressure
    this.clearProgram.bind();
    gl.uniform2f(this.clearProgram.uniform('uTexelSize'), this.pressure.texelSizeX, this.pressure.texelSizeY);
    gl.uniform1i(this.clearProgram.uniform('uTexture'), this.pressure.read.attach(0));
    gl.uniform1f(this.clearProgram.uniform('uValue'), this.config.pressureDecay);
    this.blit(this.pressure.write);
    this.pressure.swap();

    // 5b. Pressure Solve (Jacobi)
    this.pressureProgram.bind();
    gl.uniform2f(this.pressureProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.pressureProgram.uniform('uDivergence'), this.divergenceFbo.attach(0));
    const iterations = Math.max(4, Math.min(40, Math.round(this.config.pressureIterations)));
    for (let i = 0; i < iterations; i++) {
      gl.uniform1i(this.pressureProgram.uniform('uPressure'), this.pressure.read.attach(1));
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    // 6. Gradient Subtraction
    this.gradSubtractProgram.bind();
    gl.uniform2f(this.gradSubtractProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.gradSubtractProgram.uniform('uPressure'), this.pressure.read.attach(0));
    gl.uniform1i(this.gradSubtractProgram.uniform('uVelocity'), this.velocity.read.attach(1));
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 7a. Advect Velocity
    this.advectionProgram.bind();
    gl.uniform2f(this.advectionProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    const velId = this.velocity.read.attach(0);
    gl.uniform1i(this.advectionProgram.uniform('uVelocity'), velId);
    gl.uniform1i(this.advectionProgram.uniform('uSource'), velId);
    gl.uniform1f(this.advectionProgram.uniform('uDt'), dt);
    gl.uniform1f(this.advectionProgram.uniform('uDissipation'), this.config.velocityDissipation);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 7b. Advect Density / Reveal Mask
    gl.uniform2f(this.advectionProgram.uniform('uTexelSize'), this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.advectionProgram.uniform('uVelocity'), this.velocity.read.attach(0));
    gl.uniform1i(this.advectionProgram.uniform('uSource'), this.density.read.attach(1));
    gl.uniform1f(this.advectionProgram.uniform('uDt'), dt);
    gl.uniform1f(this.advectionProgram.uniform('uDissipation'), this.config.densityDissipation);
    this.blit(this.density.write);
    this.density.swap();

    // 8. Final Composite to Screen
    this.compositeProgram.bind();
    gl.uniform2f(this.compositeProgram.uniform('uTexelSize'), 1 / this.canvas.width, 1 / this.canvas.height);
    gl.uniform1i(this.compositeProgram.uniform('uBaseImage'), this.attachImageTexture(2, this.baseImageEntry.texture));
    gl.uniform1i(this.compositeProgram.uniform('uRevealImage'), this.attachImageTexture(3, this.revealImageEntry.texture));
    gl.uniform1i(this.compositeProgram.uniform('uDensity'), this.density.read.attach(0));
    gl.uniform1i(this.compositeProgram.uniform('uVelocity'), this.velocity.read.attach(1));
    gl.uniform1i(this.compositeProgram.uniform('uCurl'), this.curlFbo.attach(4));
    gl.uniform2f(this.compositeProgram.uniform('uResolution'), this.canvas.width, this.canvas.height);
    gl.uniform2f(
      this.compositeProgram.uniform('uBaseImageRes'),
      this.baseImageEntry.width,
      this.baseImageEntry.height
    );
    gl.uniform2f(
      this.compositeProgram.uniform('uRevealImageRes'),
      this.revealImageEntry.width,
      this.revealImageEntry.height
    );
    gl.uniform2f(
      this.compositeProgram.uniform('uSimTexelSize'),
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1f(this.compositeProgram.uniform('uDistortion'), this.config.distortion);
    gl.uniform1f(this.compositeProgram.uniform('uMaskThresholdLow'), this.config.maskThresholdLow);
    gl.uniform1f(this.compositeProgram.uniform('uMaskThresholdHigh'), this.config.maskThresholdHigh);
    gl.uniform1f(this.compositeProgram.uniform('uEdgeGlow'), this.config.edgeGlow);
    gl.uniform1i(this.compositeProgram.uniform('uDebugMode'), this.config.debugMode);
    this.blit(null);
  }

  private attachImageTexture(unit: number, texture: WebGLTexture): number {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    return unit;
  }

  private loop = (now: number): void => {
    if (this.destroyed || this.paused) return;
    const rawElapsed = Math.max(1, now - this.lastTime);
    const dt = Math.min(rawElapsed / 1000, 0.0166);
    this.frameTimeMs = rawElapsed;
    this.fps = this.fps * 0.9 + (1000 / rawElapsed) * 0.1;
    this.lastTime = now;

    this.stepSimulation(dt, now);
    this.rafId = requestAnimationFrame(this.loop);
  };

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
      if (this.fbosInitialized) {
        const nextSim = computeGridResolution(this.config.simResolution, w, h);
        const aspectDelta =
          Math.abs(nextSim.width / nextSim.height - this.velocity.width / this.velocity.height) /
          Math.max(0.01, this.velocity.width / this.velocity.height);
        if (aspectDelta > 0.1) {
          this.initFramebuffers();
        }
      }
    }
  }

  public updateConfig(partial: Partial<FluidConfig>): void {
    const prevSim = this.config.simResolution;
    const prevDye = this.config.dyeResolution;
    this.config = { ...this.config, ...partial };
    if (
      (partial.simResolution !== undefined && partial.simResolution !== prevSim) ||
      (partial.dyeResolution !== undefined && partial.dyeResolution !== prevDye)
    ) {
      this.initFramebuffers();
    }
  }

  public getConfig(): FluidConfig {
    return { ...this.config };
  }

  public getDiagnostics(): FluidDiagnostics {
    return {
      backend: 'webgl2',
      fps: Math.round(this.fps),
      frameTimeMs: Number(this.frameTimeMs.toFixed(2)),
      isPaused: this.paused,
      simWidth: this.velocity.width,
      simHeight: this.velocity.height,
      dyeWidth: this.density.width,
      dyeHeight: this.density.height,
      cursorUv: this.cursorUv,
      cursorSpeed: Number(this.cursorSpeed.toFixed(3)),
      splatCount: this.splatCount,
    };
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.pause();

    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('blur', this.onPointerReset);
    document.removeEventListener('pointerleave', this.onPointerReset);
    this.canvas.removeEventListener('touchmove', this.onTouchMove);
    this.canvas.removeEventListener('touchend', this.onPointerReset);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    const gl = this.gl;
    this.disposeSimFramebuffers();
    for (const tex of this.imageTextures) gl.deleteTexture(tex);
    this.imageTextures.clear();
    for (const prog of this.programs) gl.deleteProgram(prog.program);
    for (const sh of this.shaders) gl.deleteShader(sh);
    gl.deleteBuffer(this.quadVbo);
    gl.deleteBuffer(this.quadIbo);
    gl.deleteVertexArray(this.quadVao);
  }
}
