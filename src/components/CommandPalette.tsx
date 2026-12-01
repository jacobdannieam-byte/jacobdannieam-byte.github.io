import { ArrowRight, Compass, FileText, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProjectItem } from '../data/portfolio';
import { DebugVisualizationMode } from '../engine/types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: ProjectItem[];
  onNavigateSection: (sectionId: string) => void;
  onSelectProject: (project: ProjectItem) => void;
  onToggleFluidLab: () => void;
  onTriggerShockPulse: () => void;
  onSetDebugMode: (mode: DebugVisualizationMode) => void;
  resumeUrl: string;
}

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  projects,
  onNavigateSection,
  onSelectProject,
  onToggleFluidLab,
  onTriggerShockPulse,
  onSetDebugMode,
  resumeUrl,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions = useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = [
      {
        id: 'nav-hero',
        group: 'Navigation',
        label: 'Jump to Hero Fluid Canvas',
        hint: 'SEC 01',
        run: () => onNavigateSection('hero'),
      },
      {
        id: 'nav-work',
        group: 'Navigation',
        label: 'Jump to Selected Engineering Work',
        hint: 'SEC 02',
        run: () => onNavigateSection('work'),
      },
      {
        id: 'nav-fab',
        group: 'Navigation',
        label: 'Jump to Fabrication, Fieldcraft & Honors',
        hint: 'SEC 03',
        run: () => onNavigateSection('fabrication'),
      },
      {
        id: 'nav-stack',
        group: 'Navigation',
        label: 'Jump to Technical Stack Matrix',
        hint: 'SEC 04',
        run: () => onNavigateSection('stack'),
      },
      {
        id: 'nav-contact',
        group: 'Navigation',
        label: 'Jump to Contact & Internship CTA',
        hint: 'SEC 05',
        run: () => onNavigateSection('contact'),
      },
    ];

    const fluidActions: PaletteAction[] = [
      {
        id: 'fluid-pulse',
        group: 'Fluid Solver',
        label: 'Trigger Shockwave Pulse at Nosecone',
        hint: 'WEBGL2',
        run: () => {
          onNavigateSection('hero');
          onTriggerShockPulse();
        },
      },
      {
        id: 'fluid-lab',
        group: 'Fluid Solver',
        label: 'Toggle Fluid Lab Parameter GUI (lil-gui)',
        hint: '?debug=true',
        run: () => onToggleFluidLab(),
      },
      {
        id: 'shader-composite',
        group: 'Shader Views',
        label: 'Shader Mode: Dual-Layer Liquid Composite',
        hint: 'MODE 0',
        run: () => onSetDebugMode(0),
      },
      {
        id: 'shader-density',
        group: 'Shader Views',
        label: 'Shader Mode: Density Mask Only',
        hint: 'MODE 1',
        run: () => onSetDebugMode(1),
      },
      {
        id: 'shader-velocity',
        group: 'Shader Views',
        label: 'Shader Mode: Navier-Stokes Velocity Field',
        hint: 'MODE 2',
        run: () => onSetDebugMode(2),
      },
      {
        id: 'shader-curl',
        group: 'Shader Views',
        label: 'Shader Mode: Vorticity / Curl Field',
        hint: 'MODE 3',
        run: () => onSetDebugMode(3),
      },
      {
        id: 'open-resume',
        group: 'Documents',
        label: 'Open Dannie_Jacob_Resume.pdf',
        hint: 'PDF',
        run: () => {
          window.open(resumeUrl, '_blank', 'noopener,noreferrer');
        },
      },
    ];

    const projectActions: PaletteAction[] = projects.map((project) => ({
      id: `proj-${project.id}`,
      group: 'Mission Dossiers',
      label: `${project.code} — ${project.title}`,
      hint: project.category,
      run: () => onSelectProject(project),
    }));

    return [...projectActions, ...fluidActions, ...navActions];
  }, [
    projects,
    onNavigateSection,
    onSelectProject,
    onToggleFluidLab,
    onTriggerShockPulse,
    onSetDebugMode,
    resumeUrl,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 10);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mission Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0A0B0D]/80 px-4 pt-24 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/[0.14] bg-[#121418] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#38BDF8]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dossiers, shader views, or sections..."
            className="w-full bg-transparent font-mono-telemetry text-sm text-[#F3F4F6] placeholder-[#9CA3AF] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded border border-white/[0.1] bg-[#0A0B0D] p-1 text-[#9CA3AF] hover:text-[#F3F4F6]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div data-lenis-prevent className="max-h-[58dvh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono-telemetry text-xs uppercase tracking-wider text-[#9CA3AF]">
              No matching command or dossier found.
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((action, idx) => (
                <li key={action.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      action.run();
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left transition ${
                      idx === selectedIndex ? 'bg-white/[0.08]' : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {action.group === 'Fluid Solver' || action.group === 'Shader Views' ? (
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[#E85D04]" />
                      ) : action.group === 'Documents' ? (
                        <FileText className="h-3.5 w-3.5 text-[#38BDF8]" />
                      ) : action.group === 'Navigation' ? (
                        <Compass className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-[#F3F4F6]">{action.label}</div>
                        <div className="font-mono-telemetry text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                          {action.group}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 font-mono-telemetry text-[10px] uppercase tracking-wider text-[#38BDF8]">
                      {action.hint}
                      <ArrowRight className="h-3 w-3 text-[#9CA3AF]" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
