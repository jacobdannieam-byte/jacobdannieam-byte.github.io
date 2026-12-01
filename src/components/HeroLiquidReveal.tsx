import { ArrowDown, Eye, FileText, SlidersHorizontal, Sparkles } from 'lucide-react';
import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { FluidRevealEngine } from '../engine/FluidRevealEngine';
import { DEFAULT_FLUID_CONFIG, FluidConfig, FluidEngineInstance } from '../engine/types';
import { useIntersectionObserver } from '../hooks/useIntersectionObserver';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeroLiquidRevealProps {
  fluidLabOpen: boolean;
  onToggleFluidLab: () => void;
  onSolverStatusChange?: (status: {
    active: boolean;
    backend: 'webgl2' | 'canvas2d' | 'reduced-motion';
  }) => void;
  engineRef?: MutableRefObject<FluidEngineInstance | null>;
  onNavigateSection: (sectionId: string) => void;
  resumeUrl: string;
}

const HERO_BASE_URL = '/assets/hero-base.webp';
const HERO_REVEAL_URL = '/assets/hero-reveal.webp';

export function HeroLiquidReveal({
  fluidLabOpen,
  onToggleFluidLab,
  onSolverStatusChange,
  engineRef,
  onNavigateSection,
  resumeUrl,
}: HeroLiquidRevealProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const internalEngineRef = useRef<FluidEngineInstance | null>(null);
  const coordReadoutRef = useRef<HTMLSpanElement | null>(null);
  const speedReadoutRef = useRef<HTMLSpanElement | null>(null);
  const guiContainerRef = useRef<HTMLDivElement | null>(null);

  const reducedMotion = useReducedMotion();
  const isIntersecting = useIntersectionObserver(containerRef, { threshold: 0 });
  const isIntersectingRef = useRef(isIntersecting);
  isIntersectingRef.current = isIntersecting;
  const [staticLayer, setStaticLayer] = useState<'base' | 'reveal'>('base');
  const [backend, setBackend] = useState<'webgl2' | 'canvas2d' | 'reduced-motion'>(
    reducedMotion ? 'reduced-motion' : 'webgl2'
  );

  // Initialize / destroy engine cleanly (React StrictMode safe)
  useEffect(() => {
    if (reducedMotion) {
      setBackend('reduced-motion');
      onSolverStatusChange?.({ active: false, backend: 'reduced-motion' });
      window.__FLUID_DEBUG__ = {
        getDiagnostics: () => ({
          backend: 'reduced-motion',
          fps: 0,
          frameTimeMs: 0,
          isPaused: true,
          simWidth: 0,
          simHeight: 0,
          dyeWidth: 0,
          dyeHeight: 0,
          cursorUv: [0.5, 0.5],
          cursorSpeed: 0,
          splatCount: 0,
        }),
        triggerShockPulse: () => {
          setStaticLayer((prev) => (prev === 'base' ? 'reveal' : 'base'));
        },
        injectSweep: () => {},
      };
      return () => {
        delete window.__FLUID_DEBUG__;
      };
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = FluidRevealEngine.createWithFallback(
      canvas,
      HERO_BASE_URL,
      HERO_REVEAL_URL,
      {},
      {
        onTelemetry: (uv, speed) => {
          if (coordReadoutRef.current) {
            coordReadoutRef.current.textContent = `[${uv[0].toFixed(2)}, ${uv[1].toFixed(2)}]`;
          }
          if (speedReadoutRef.current) {
            const mach = Math.min(9.99, speed * 0.45);
            speedReadoutRef.current.textContent = `M ${mach.toFixed(2)}`;
          }
        },
      }
    );

    internalEngineRef.current = engine;
    if (engineRef) {
      engineRef.current = engine;
    }

    const diag = engine.getDiagnostics();
    setBackend(diag.backend);
    onSolverStatusChange?.({ active: !diag.isPaused, backend: diag.backend });

    window.__FLUID_DEBUG__ = {
      getDiagnostics: () => engine.getDiagnostics(),
      triggerShockPulse: (nx?: number, ny?: number) => engine.triggerShockPulse(nx, ny),
      injectSweep: (pts) => engine.injectSweep(pts),
    };

    const handleVisibility = () => {
      if (document.hidden) {
        engine.pause();
        onSolverStatusChange?.({ active: false, backend: engine.getDiagnostics().backend });
      } else if (isIntersectingRef.current) {
        engine.resume();
        onSolverStatusChange?.({ active: true, backend: engine.getDiagnostics().backend });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.destroy();
      internalEngineRef.current = null;
      if (engineRef) {
        engineRef.current = null;
      }
      delete window.__FLUID_DEBUG__;
    };
    // Intentionally omit isIntersecting so scrolling does not recreate WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Viewport IntersectionObserver auto-pause
  useEffect(() => {
    const engine = internalEngineRef.current;
    if (!engine || reducedMotion) return;

    if (!isIntersecting || document.hidden) {
      engine.pause();
      onSolverStatusChange?.({ active: false, backend: engine.getDiagnostics().backend });
    } else {
      engine.resume();
      onSolverStatusChange?.({ active: true, backend: engine.getDiagnostics().backend });
    }
  }, [isIntersecting, reducedMotion, onSolverStatusChange]);

  // Code-split lil-gui Fluid Lab (?debug=true or HUD toggle)
  useEffect(() => {
    if (reducedMotion) return;
    const isUrlDebug =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === 'true';

    if (!isUrlDebug && !fluidLabOpen) return;

    let cancelled = false;
    let guiInstance: { destroy: () => void } | null = null;

    void import('lil-gui').then(({ GUI }) => {
      if (cancelled || !internalEngineRef.current) return;
      const engine = internalEngineRef.current;
      const state: FluidConfig = { ...engine.getConfig() };

      const gui = new GUI({
        title: 'FLUID LAB // NAVIER-STOKES SOLVER',
        container: guiContainerRef.current ?? undefined,
      });
      guiInstance = gui;

      const sync = () => engine.updateConfig({ ...state });

      gui
        .add(state, 'debugMode', {
          Composite: 0,
          'Density Mask Only': 1,
          'Velocity Field': 2,
          'Vorticity / Curl': 3,
        })
        .name('View Mode')
        .onChange(sync);

      gui.add(state, 'simResolution', [64, 128, 192, 256]).name('Sim Grid').onChange(sync);
      gui.add(state, 'dyeResolution', [256, 512, 768, 1024]).name('Dye Grid').onChange(sync);
      gui.add(state, 'velocityDissipation', 0.9, 0.995, 0.001).name('Vel Dissipation').onChange(sync);
      gui.add(state, 'densityDissipation', 0.9, 0.995, 0.001).name('Dye Dissipation').onChange(sync);
      gui.add(state, 'curl', 0, 50, 0.5).name('Vorticity Curl').onChange(sync);
      gui.add(state, 'splatRadius', 0.0008, 0.01, 0.0002).name('Splat Radius').onChange(sync);
      gui.add(state, 'splatForce', 1000, 10000, 100).name('Splat Force').onChange(sync);
      gui.add(state, 'pressureIterations', 6, 32, 1).name('Jacobi Iters').onChange(sync);
      gui.add(state, 'distortion', 0, 0.06, 0.001).name('UV Refraction').onChange(sync);
      gui.add(state, 'maskThresholdLow', 0.01, 0.35, 0.01).name('Mask Low').onChange(sync);
      gui.add(state, 'maskThresholdHigh', 0.15, 0.9, 0.01).name('Mask High').onChange(sync);
      gui.add(state, 'edgeGlow', 0, 0.25, 0.005).name('Edge Sheen').onChange(sync);
      gui.add(state, 'ambientMotion').name('Idle Streamline').onChange(sync);

      const actions = {
        triggerShockPulse: () => engine.triggerShockPulse(0.55, 0.48),
        resetDefaults: () => {
          Object.assign(state, DEFAULT_FLUID_CONFIG);
          engine.updateConfig(DEFAULT_FLUID_CONFIG);
          gui.controllersRecursive().forEach((c) => c.updateDisplay());
        },
      };
      gui.add(actions, 'triggerShockPulse').name('Trigger Shock Pulse');
      gui.add(actions, 'resetDefaults').name('Reset Defaults');
    });

    return () => {
      cancelled = true;
      guiInstance?.destroy();
    };
  }, [fluidLabOpen, reducedMotion]);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative h-[100dvh] min-h-[640px] w-full overflow-hidden border-b border-white/[0.08] bg-[#0A0B0D]"
    >
      {/* Background Canvas or Reduced-Motion Static Crossfade */}
      {reducedMotion ? (
        <div className="absolute inset-0">
          <img
            src={HERO_BASE_URL}
            alt="Matte carbon hypersonic waverider surface"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              staticLayer === 'base' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <img
            src={HERO_REVEAL_URL}
            alt="Schlieren shockwave and internal CAD X-ray telemetry"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              staticLayer === 'reveal' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          data-testid="hero-fluid-canvas"
          className="absolute inset-0 h-full w-full touch-pan-y"
        />
      )}

      {/* Subtle editorial gradient scrim so bottom-left typography always remains crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0B0D]/90 via-[#0A0B0D]/25 to-[#0A0B0D]/40"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A0B0D]/80 via-[#0A0B0D]/20 to-transparent"
      />

      {/* Fluid Lab GUI mount point */}
      <div
        ref={guiContainerRef}
        className="pointer-events-auto fixed right-4 top-16 z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto"
      />

      {/* Minimal Aerospace Telemetry HUD Overlay */}
      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-6 pb-8 pt-24 sm:px-10 sm:pb-10">
        {/* Top Micro-Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono-telemetry text-[11px] uppercase tracking-[0.16em] text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-[#121418]/75 px-2.5 py-1 text-[#F3F4F6] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E85D04]" />
              SOLVER // {backend.toUpperCase()}
            </span>
            <span className="hidden sm:inline">30.6280° N, 96.3344° W · COLLEGE STATION, TX</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {reducedMotion ? (
              <button
                type="button"
                onClick={() => setStaticLayer((prev) => (prev === 'base' ? 'reveal' : 'base'))}
                className="inline-flex items-center gap-1.5 rounded border border-[#38BDF8]/40 bg-[#121418]/85 px-3 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#38BDF8] transition hover:border-[#38BDF8] hover:bg-[#38BDF8]/10"
              >
                <Eye className="h-3.5 w-3.5" />
                Switch View ({staticLayer === 'base' ? 'Matte Carbon' : 'Schlieren X-Ray'})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => internalEngineRef.current?.triggerShockPulse(0.55, 0.48)}
                  className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#121418]/80 px-3 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#F3F4F6] backdrop-blur-sm transition hover:border-[#E85D04] hover:text-[#E85D04]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E85D04]" />
                  Shock Pulse
                </button>
                <button
                  type="button"
                  onClick={onToggleFluidLab}
                  aria-pressed={fluidLabOpen}
                  className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider backdrop-blur-sm transition ${
                    fluidLabOpen
                      ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                      : 'border-white/[0.12] bg-[#121418]/80 text-[#9CA3AF] hover:border-[#38BDF8]/60 hover:text-[#F3F4F6]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Fluid Lab
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bottom Editorial Title Block + Live Cursor Telemetry */}
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap gap-2 font-mono-telemetry text-[11px] uppercase tracking-[0.14em]">
              <span className="rounded border border-[#E85D04]/40 bg-[#E85D04]/10 px-2.5 py-1 text-[#E85D04]">
                CLASS OF 2029 // HONORS
              </span>
              <span className="rounded border border-white/[0.1] bg-[#121418]/80 px-2.5 py-1 text-[#F3F4F6]">
                NAR HPR L1
              </span>
              <span className="rounded border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-2.5 py-1 text-[#38BDF8]">
                SICK $10K TOP 10
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-5xl font-bold uppercase tracking-tight text-[#F3F4F6] sm:text-7xl">
                Dannie Jacob
              </h1>
              <p className="font-mono-telemetry text-xs uppercase tracking-[0.14em] text-[#38BDF8] sm:text-sm">
                Aerospace Engineering · Computer Science · Mathematics — Texas A&amp;M University
              </p>
              <p className="max-w-xl text-base leading-relaxed text-[#9CA3AF] sm:text-lg">
                Building hypersonic solvers, autonomous flight digital twins, and 30,000-ft recovery
                systems.
              </p>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateSection('work')}
                className="inline-flex items-center gap-2 rounded bg-[#E85D04] px-5 py-2.5 font-mono-telemetry text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0B0D] transition hover:bg-[#ff6d12]"
              >
                Explore Selected Work
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded border border-white/[0.14] bg-[#121418]/85 px-5 py-2.5 font-mono-telemetry text-xs font-medium uppercase tracking-[0.14em] text-[#F3F4F6] backdrop-blur-sm transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
              >
                <FileText className="h-3.5 w-3.5" />
                Resume PDF
              </a>
            </div>
          </div>

          {/* Bottom-Right Live Cursor Telemetry Hint */}
          <div className="flex flex-col items-start gap-2 border-l border-white/[0.12] pl-4 font-mono-telemetry text-[11px] uppercase tracking-[0.15em] text-[#9CA3AF] lg:items-end lg:border-l-0 lg:border-r lg:pl-0 lg:pr-4">
            <div className="flex flex-wrap items-center gap-2 text-[#F3F4F6]">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#38BDF8]" />
              <span>MOVE CURSOR TO DISTURB FLOW</span>
              <span ref={coordReadoutRef} className="whitespace-nowrap text-[#38BDF8]">
                [0.55, 0.48]
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#9CA3AF]">
              <span className="whitespace-nowrap">
                FLOW VELOCITY:{' '}
                <span ref={speedReadoutRef} className="whitespace-nowrap text-[#E85D04]">
                  M 0.00
                </span>
              </span>
              <span className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={() => onNavigateSection('work')}
                className="pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap text-[#9CA3AF] transition hover:text-[#F3F4F6]"
              >
                SCROLL TO TELEMETRY
                <ArrowDown className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
