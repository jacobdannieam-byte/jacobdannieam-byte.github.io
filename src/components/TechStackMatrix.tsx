import { ArrowUp, Cpu } from 'lucide-react';
import { ProjectItem, StackCategory, stackItemMatchesProject } from '../data/portfolio';

interface TechStackMatrixProps {
  categories: StackCategory[];
  projects: ProjectItem[];
  activeStackFilter: string | null;
  onSelectStackFilter: (item: string | null) => void;
  onJumpToWork: () => void;
}

export function TechStackMatrix({
  categories,
  projects,
  activeStackFilter,
  onSelectStackFilter,
  onJumpToWork,
}: TechStackMatrixProps) {
  return (
    <section
      id="stack"
      aria-labelledby="stack-heading"
      className="border-b border-white/[0.08] bg-[#0A0B0D] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="mb-12 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono-telemetry text-[11px] uppercase tracking-[0.18em] text-[#38BDF8]">
              <Cpu className="h-3.5 w-3.5 text-[#E85D04]" />
              SECTION 04 // TECHNICAL STACK MATRIX
            </div>
            <h2
              id="stack-heading"
              className="font-display text-3xl font-bold tracking-tight text-[#F3F4F6] sm:text-5xl"
            >
              Simulation, Compute &amp; Shop Tooling
            </h2>
            <p className="max-w-2xl text-sm text-[#9CA3AF]">
              Structured capability matrix — click any highlighted tool to cross-filter matching
              engineering dossiers in Section 02.
            </p>
          </div>

          {activeStackFilter && (
            <button
              type="button"
              onClick={onJumpToWork}
              className="inline-flex items-center gap-2 self-start rounded border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-2 font-mono-telemetry text-xs uppercase tracking-wider text-[#38BDF8] transition hover:bg-[#38BDF8]/20 sm:self-auto"
            >
              <span>View &ldquo;{activeStackFilter}&rdquo; Projects</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              data-testid="stack-column"
              className="flex flex-col rounded-xl border border-white/[0.08] bg-[#121418] p-6"
            >
              <div className="mb-4 border-b border-white/[0.08] pb-3">
                <div className="font-mono-telemetry text-[10px] uppercase tracking-[0.16em] text-[#E85D04]">
                  {cat.code}
                </div>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#F3F4F6]">
                  {cat.title}
                </h3>
              </div>

              <ul className="space-y-2">
                {cat.items.map((item) => {
                  const matchCount = projects.filter((p) =>
                    stackItemMatchesProject(item, p)
                  ).length;
                  const isActive = activeStackFilter === item;
                  const clickable = matchCount > 0;

                  return (
                    <li key={item}>
                      {clickable ? (
                        <button
                          type="button"
                          onClick={() => {
                            const next = isActive ? null : item;
                            onSelectStackFilter(next);
                          }}
                          aria-pressed={isActive}
                          className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left font-mono-telemetry text-xs transition ${
                            isActive
                              ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#F3F4F6]'
                              : 'border-white/[0.06] bg-[#0A0B0D]/70 text-[#9CA3AF] hover:border-[#38BDF8]/40 hover:text-[#F3F4F6]'
                          }`}
                        >
                          <span>{item}</span>
                          <span className="shrink-0 text-[10px] text-[#38BDF8]">
                            [{matchCount}]
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center justify-between rounded border border-white/[0.05] bg-[#0A0B0D]/40 px-3 py-2 font-mono-telemetry text-xs text-[#9CA3AF]">
                          <span>{item}</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
