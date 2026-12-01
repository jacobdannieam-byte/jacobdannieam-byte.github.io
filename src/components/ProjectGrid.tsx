import { ArrowUpRight, Filter, X } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  PROJECT_CATEGORIES,
  ProjectCategory,
  ProjectItem,
  stackItemMatchesProject,
} from '../data/portfolio';

interface ProjectGridProps {
  projects: ProjectItem[];
  activeCategory: 'All' | ProjectCategory;
  onCategoryChange: (category: 'All' | ProjectCategory) => void;
  activeStackFilter: string | null;
  onClearStackFilter: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export function ProjectGrid({
  projects,
  activeCategory,
  onCategoryChange,
  activeStackFilter,
  onClearStackFilter,
  onSelectProject,
}: ProjectGridProps) {
  const filtered = projects.filter((p) => {
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesStack = !activeStackFilter || stackItemMatchesProject(activeStackFilter, p);
    return matchesCategory && matchesStack;
  });

  return (
    <section
      id="work"
      aria-labelledby="work-heading"
      className="relative border-b border-white/[0.08] bg-[#0A0B0D] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        {/* Section Header + Category Filters */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono-telemetry text-[11px] uppercase tracking-[0.18em] text-[#38BDF8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E85D04]" />
              SECTION 02 // SELECTED ENGINEERING &amp; RESEARCH WORK
            </div>
            <h2
              id="work-heading"
              className="font-display text-3xl font-bold tracking-tight text-[#F3F4F6] sm:text-5xl"
            >
              Flight Hardware, Solvers &amp; Autonomy
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-[#9CA3AF] sm:text-base">
              Click any mission dossier to inspect the problem statement, governing architecture,
              concrete telemetry metrics, and technical links.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <div
              role="group"
              aria-label="Filter projects by discipline"
              className="flex flex-wrap gap-2"
            >
              {PROJECT_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                const count =
                  category === 'All'
                    ? projects.length
                    : projects.filter((p) => p.category === category).length;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onCategoryChange(category)}
                    className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 font-mono-telemetry text-[11px] uppercase tracking-[0.12em] transition ${
                      isActive
                        ? 'border-[#E85D04] bg-[#E85D04]/15 text-[#F3F4F6]'
                        : 'border-white/[0.08] bg-[#121418] text-[#9CA3AF] hover:border-white/25 hover:text-[#F3F4F6]'
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[10px] ${
                        isActive ? 'text-[#E85D04]' : 'text-[#9CA3AF]/70'
                      }`}
                    >
                      [{count}]
                    </span>
                  </button>
                );
              })}
            </div>

            {activeStackFilter && (
              <div className="inline-flex items-center gap-2 rounded border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#38BDF8]">
                <Filter className="h-3 w-3" />
                <span>Stack Filter: {activeStackFilter}</span>
                <button
                  type="button"
                  onClick={onClearStackFilter}
                  aria-label="Clear stack filter"
                  className="ml-1 rounded p-0.5 transition hover:bg-[#38BDF8]/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bento Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#121418] p-10 text-center">
            <p className="font-mono-telemetry text-xs uppercase tracking-widest text-[#9CA3AF]">
              No projects match both &ldquo;{activeCategory}&rdquo; and &ldquo;{activeStackFilter}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('All');
                onClearStackFilter();
              }}
              className="mt-4 rounded border border-[#E85D04]/50 bg-[#E85D04]/10 px-4 py-2 font-mono-telemetry text-xs uppercase tracking-wider text-[#E85D04] transition hover:bg-[#E85D04] hover:text-[#0A0B0D]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
            {filtered.map((project, index) => {
              const spanClass =
                activeCategory === 'All' && !activeStackFilter && project.featured && index < 2
                  ? 'lg:col-span-6'
                  : 'lg:col-span-4';

              return (
                <motion.article
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.2) }}
                  data-testid="project-card"
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#121418] transition hover:border-[#38BDF8]/45 ${spanClass}`}
                >
                  {/* Subtle Lattice Corner Reticles on Hover */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2 top-2 z-10 h-2.5 w-2.5 border-l border-t border-transparent transition group-hover:border-[#E85D04]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 top-2 z-10 h-2.5 w-2.5 border-r border-t border-transparent transition group-hover:border-[#E85D04]"
                  />

                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="flex h-full w-full flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                  >
                    {/* Top Metadata Strip (kept clear of schematic artwork) */}
                    <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0A0B0D]/90 px-4 py-2.5 font-mono-telemetry text-[10px] uppercase tracking-[0.14em]">
                      <span className="text-[#38BDF8]">DOSSIER // {project.code}</span>
                      <span className="truncate rounded border border-white/[0.1] bg-[#121418] px-2 py-0.5 text-[#9CA3AF]">
                        {project.category}
                      </span>
                    </div>

                    {/* Schematic Thumbnail */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.08] bg-[#0A0B0D]">
                      <img
                        src={project.image}
                        alt={`${project.title} engineering schematic`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-xl font-semibold leading-snug text-[#F3F4F6] transition group-hover:text-[#38BDF8]">
                            {project.title}
                          </h3>
                          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E85D04]" />
                        </div>
                        <p className="font-mono-telemetry text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF]">
                          {project.timeframe}
                        </p>
                        <p className="text-sm leading-relaxed text-[#9CA3AF]">{project.summary}</p>
                      </div>

                      <div className="space-y-3 border-t border-white/[0.08] pt-4">
                        <div className="grid grid-cols-2 gap-2">
                          {project.keyMetrics.slice(0, 2).map((metric) => (
                            <div
                              key={metric.label}
                              className="rounded border border-white/[0.06] bg-[#0A0B0D]/70 px-2.5 py-1.5"
                            >
                              <div className="font-mono-telemetry text-[9px] uppercase tracking-wider text-[#9CA3AF]">
                                {metric.label}
                              </div>
                              <div className="font-mono-telemetry text-xs font-medium text-[#F3F4F6]">
                                {metric.value}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {project.stack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded border border-white/[0.08] bg-[#0A0B0D] px-2 py-0.5 font-mono-telemetry text-[10px] text-[#9CA3AF]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </button>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
