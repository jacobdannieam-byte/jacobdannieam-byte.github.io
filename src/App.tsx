import Lenis from 'lenis';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { ExperienceTimeline } from './components/ExperienceTimeline';
import { FooterContact } from './components/FooterContact';
import { HeroLiquidReveal } from './components/HeroLiquidReveal';
import { Navbar } from './components/Navbar';
import { ProjectGrid } from './components/ProjectGrid';
import { ProjectModal } from './components/ProjectModal';
import { TechStackMatrix } from './components/TechStackMatrix';
import {
  ACADEMIC_AND_HONORS,
  CONTACT_PROFILE,
  HARDWARE_AND_FIELDCRAFT,
  PROJECTS,
  ProjectCategory,
  ProjectItem,
  TECH_STACK_MATRIX,
} from './data/portfolio';
import { DebugVisualizationMode, FluidEngineInstance } from './engine/types';
import { useReducedMotion } from './hooks/useReducedMotion';

export function App() {
  const reducedMotion = useReducedMotion();
  const engineRef = useRef<FluidEngineInstance | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [solverStatus, setSolverStatus] = useState<{
    active: boolean;
    backend: 'webgl2' | 'canvas2d' | 'reduced-motion';
  }>({
    active: !reducedMotion,
    backend: reducedMotion ? 'reduced-motion' : 'webgl2',
  });

  const [fluidLabOpen, setFluidLabOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === 'true';
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>('All');
  const [activeStackFilter, setActiveStackFilter] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(() => {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash.replace(/^#/, '');
    return PROJECTS.find((p) => p.id === hash || p.slug === hash) ?? null;
  });

  // Initialize Lenis smooth inertia scrolling when reduced motion is disabled
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.2,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Pause Lenis while modals/palettes are open so inner scrolling behaves naturally
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (selectedProject || commandPaletteOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [selectedProject, commandPaletteOpen]);

  // Global Ctrl+K / Cmd+K Command Palette shortcut
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Sync modal URL hash
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (selectedProject) {
      window.history.replaceState(null, '', `#${selectedProject.id}`);
    } else if (window.location.hash.startsWith('#project-')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [selectedProject]);

  const navigateToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: sectionId === 'hero' ? 0 : -56 });
    } else {
      target.scrollIntoView({ behavior: 'auto' });
    }
  }, []);

  const handleSetDebugMode = useCallback((mode: DebugVisualizationMode) => {
    engineRef.current?.updateConfig({ debugMode: mode });
  }, []);

  const handleTriggerShockPulse = useCallback(() => {
    engineRef.current?.triggerShockPulse(0.55, 0.48);
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F3F4F6]">
      <Navbar
        solverActive={solverStatus.active}
        fluidLabOpen={fluidLabOpen}
        onToggleFluidLab={() => setFluidLabOpen((prev) => !prev)}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onNavigateSection={navigateToSection}
        resumeUrl={CONTACT_PROFILE.resumePdfUrl}
      />

      <main>
        <HeroLiquidReveal
          fluidLabOpen={fluidLabOpen}
          onToggleFluidLab={() => setFluidLabOpen((prev) => !prev)}
          onSolverStatusChange={setSolverStatus}
          engineRef={engineRef}
          onNavigateSection={navigateToSection}
          resumeUrl={CONTACT_PROFILE.resumePdfUrl}
        />

        <ProjectGrid
          projects={PROJECTS}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          activeStackFilter={activeStackFilter}
          onClearStackFilter={() => setActiveStackFilter(null)}
          onSelectProject={setSelectedProject}
        />

        <ExperienceTimeline
          hardwareAndFieldcraft={HARDWARE_AND_FIELDCRAFT}
          academicAndHonors={ACADEMIC_AND_HONORS}
        />

        <TechStackMatrix
          categories={TECH_STACK_MATRIX}
          projects={PROJECTS}
          activeStackFilter={activeStackFilter}
          onSelectStackFilter={setActiveStackFilter}
          onJumpToWork={() => navigateToSection('work')}
        />
      </main>

      <FooterContact profile={CONTACT_PROFILE} />

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        projects={PROJECTS}
        onNavigateSection={navigateToSection}
        onSelectProject={setSelectedProject}
        onToggleFluidLab={() => setFluidLabOpen((prev) => !prev)}
        onTriggerShockPulse={handleTriggerShockPulse}
        onSetDebugMode={handleSetDebugMode}
        resumeUrl={CONTACT_PROFILE.resumePdfUrl}
      />
    </div>
  );
}

export default App;
