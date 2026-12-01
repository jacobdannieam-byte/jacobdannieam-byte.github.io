import { ExternalLink, FileText, Github, Terminal, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ProjectItem } from '../data/portfolio';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!project) return;

    const previousActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousActive?.focus?.();
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0D]/80 p-4 backdrop-blur-md sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        data-lenis-prevent
        className="relative max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#121418] shadow-2xl"
      >
        {/* Sticky Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#121418]/95 px-6 py-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-3 font-mono-telemetry text-[11px] uppercase tracking-[0.14em]">
            <span className="text-[#E85D04]">MISSION DOSSIER // {project.code}</span>
            <span className="text-white/20">|</span>
            <span className="text-[#38BDF8]">{project.category}</span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex items-center gap-1.5 rounded border border-white/[0.12] bg-[#0A0B0D] px-2.5 py-1 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#9CA3AF] transition hover:border-[#E85D04] hover:text-[#F3F4F6]"
          >
            <span>ESC</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-8 p-6 sm:p-8">
          <div className="space-y-3">
            <p className="font-mono-telemetry text-xs uppercase tracking-[0.14em] text-[#9CA3AF]">
              {project.timeframe}
            </p>
            <h2
              id="modal-project-title"
              className="font-display text-2xl font-bold tracking-tight text-[#F3F4F6] sm:text-4xl"
            >
              {project.title}
            </h2>
            <p className="text-base leading-relaxed text-[#9CA3AF]">{project.summary}</p>
          </div>

          {/* Schematic Image */}
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0B0D]">
            <img
              src={project.image}
              alt={`${project.title} technical schematic`}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          {/* Key Metrics */}
          <div>
            <h3 className="mb-3 font-mono-telemetry text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]">
              Telemetry &amp; Key Metrics
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {project.keyMetrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-lg border border-white/[0.08] bg-[#0A0B0D] p-3.5"
                >
                  <div className="font-mono-telemetry text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                    {metric.label}
                  </div>
                  <div className="mt-1 font-mono-telemetry text-sm font-semibold text-[#F3F4F6]">
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Problem Statement + Engineering Approach */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#0A0B0D]/70 p-5">
              <h3 className="font-mono-telemetry text-[11px] uppercase tracking-[0.16em] text-[#E85D04]">
                Problem Statement
              </h3>
              <p className="text-sm leading-relaxed text-[#9CA3AF]">{project.problemStatement}</p>
            </div>

            <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#0A0B0D]/70 p-5">
              <h3 className="font-mono-telemetry text-[11px] uppercase tracking-[0.16em] text-[#38BDF8]">
                Engineering Approach
              </h3>
              <ul className="space-y-2 text-sm leading-relaxed text-[#9CA3AF]">
                {project.engineeringApproach.map((bullet) => (
                  <li key={bullet} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E85D04]" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Governing Equation / Architecture Pipeline */}
          <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0A0B0D] p-4">
            <div className="mb-1.5 flex items-center gap-2 font-mono-telemetry text-[10px] uppercase tracking-[0.16em] text-[#38BDF8]">
              <Terminal className="h-3.5 w-3.5" />
              Governing Model / Execution Pipeline
            </div>
            <code className="block overflow-x-auto font-mono-telemetry text-xs text-[#F3F4F6]">
              {project.equationsOrArchitecture}
            </code>
          </div>

          {/* Stack & Links */}
          <div className="flex flex-col justify-between gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded border border-white/[0.1] bg-[#0A0B0D] px-2.5 py-1 font-mono-telemetry text-[11px] text-[#F3F4F6]"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {project.links.length > 0 ? (
                project.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded bg-[#E85D04] px-4 py-2 font-mono-telemetry text-xs font-semibold uppercase tracking-wider text-[#0A0B0D] transition hover:bg-[#ff6d12]"
                  >
                    {link.kind === 'github' ? (
                      <Github className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                    <span>{link.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))
              ) : (
                <span className="rounded border border-white/[0.08] bg-[#0A0B0D] px-3 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#9CA3AF]">
                  Artifact Repository // Available on Request
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
