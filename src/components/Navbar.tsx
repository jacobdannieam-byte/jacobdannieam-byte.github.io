import { Command, FileText, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';

interface NavbarProps {
  solverActive: boolean;
  fluidLabOpen: boolean;
  onToggleFluidLab: () => void;
  onOpenCommandPalette: () => void;
  onNavigateSection: (sectionId: string) => void;
  resumeUrl: string;
}

function formatUtcClock(date: Date): string {
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} UTC`;
}

export function Navbar({
  solverActive,
  fluidLabOpen,
  onToggleFluidLab,
  onOpenCommandPalette,
  onNavigateSection,
  resumeUrl,
}: NavbarProps) {
  const [utcTime, setUtcTime] = useState<string>(() => formatUtcClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setUtcTime(formatUtcClock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#0A0B0D]/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        {/* Left Masthead */}
        <div className="flex items-center gap-3">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('hero');
            }}
            className="font-mono-telemetry text-xs font-semibold uppercase tracking-[0.18em] text-[#F3F4F6] transition hover:text-[#E85D04]"
          >
            DJ // 2029
          </a>
          <span className="hidden h-3.5 w-px bg-white/[0.12] sm:inline-block" />
          <span className="hidden font-mono-telemetry text-[11px] text-[#9CA3AF] md:inline">
            {utcTime}
          </span>
          <span
            className={`hidden items-center gap-1.5 rounded border px-2 py-0.5 font-mono-telemetry text-[10px] uppercase tracking-[0.14em] sm:inline-flex ${
              solverActive
                ? 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]'
                : 'border-white/[0.08] bg-[#121418] text-[#9CA3AF]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                solverActive ? 'bg-[#38BDF8]' : 'bg-[#9CA3AF]'
              }`}
            />
            {solverActive ? 'FLOW // ACTIVE' : 'FLOW // STANDBY'}
          </span>
        </div>

        {/* Center Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {[
            { id: 'work', label: 'Work' },
            { id: 'fabrication', label: 'Fabrication & Honors' },
            { id: 'stack', label: 'Stack' },
            { id: 'contact', label: 'Contact' },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection(item.id);
              }}
              className="font-mono-telemetry text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF] transition hover:text-[#F3F4F6]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open Mission Command Palette"
            className="inline-flex items-center gap-1.5 rounded border border-white/[0.1] bg-[#121418] px-2.5 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#9CA3AF] transition hover:border-[#38BDF8]/60 hover:text-[#F3F4F6]"
          >
            <Command className="h-3 w-3 text-[#38BDF8]" />
            <span className="sm:hidden">Menu</span>
            <span className="hidden sm:inline">Ctrl+K</span>
          </button>

          <button
            type="button"
            onClick={onToggleFluidLab}
            aria-pressed={fluidLabOpen}
            className={`hidden items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-wider transition sm:inline-flex ${
              fluidLabOpen
                ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'border-white/[0.1] bg-[#121418] text-[#9CA3AF] hover:border-white/25 hover:text-[#F3F4F6]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            Lab
          </button>

          <a
            href={resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-[#E85D04]/45 bg-[#E85D04]/10 px-3 py-1.5 font-mono-telemetry text-[11px] font-medium uppercase tracking-[0.12em] text-[#E85D04] transition hover:bg-[#E85D04] hover:text-[#0A0B0D]"
          >
            <FileText className="h-3 w-3" />
            <span>Resume PDF</span>
          </a>
        </div>
      </div>
    </header>
  );
}
