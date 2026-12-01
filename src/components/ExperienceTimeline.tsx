import { Award, Wrench } from 'lucide-react';
import { ExperienceEntry } from '../data/portfolio';

interface ExperienceTimelineProps {
  hardwareAndFieldcraft: ExperienceEntry[];
  academicAndHonors: ExperienceEntry[];
}

export function ExperienceTimeline({
  hardwareAndFieldcraft,
  academicAndHonors,
}: ExperienceTimelineProps) {
  return (
    <section
      id="fabrication"
      aria-labelledby="fabrication-heading"
      className="border-b border-white/[0.08] bg-[#0A0B0D] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="mb-12 space-y-3 border-b border-white/[0.08] pb-8">
          <div className="flex items-center gap-2 font-mono-telemetry text-[11px] uppercase tracking-[0.18em] text-[#38BDF8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E85D04]" />
            SECTION 03 // HANDS-ON FABRICATION, LEADERSHIP &amp; HONORS
          </div>
          <h2
            id="fabrication-heading"
            className="font-display text-3xl font-bold tracking-tight text-[#F3F4F6] sm:text-5xl"
          >
            Machining, Fieldcraft &amp; Academic Standing
          </h2>
        </div>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Column A — Hardware, Machining & Fieldcraft */}
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
              <Wrench className="h-4 w-4 text-[#E85D04]" />
              <h3 className="font-mono-telemetry text-xs font-semibold uppercase tracking-[0.16em] text-[#F3F4F6]">
                Column A — Hardware, Machining &amp; Fieldcraft
              </h3>
            </div>

            <div className="space-y-4">
              {hardwareAndFieldcraft.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-white/[0.08] bg-[#121418] p-5 transition hover:border-white/20"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-telemetry text-[10px] uppercase tracking-[0.14em]">
                    <span className="text-[#E85D04]">{entry.code}</span>
                    <span className="text-[#9CA3AF]">{entry.timeframe}</span>
                  </div>
                  <h4 className="font-display text-lg font-semibold text-[#F3F4F6]">
                    {entry.title}
                  </h4>
                  <p className="mt-0.5 font-mono-telemetry text-[11px] text-[#38BDF8]">
                    {entry.organization}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">{entry.details}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-white/[0.08] bg-[#0A0B0D] px-2 py-0.5 font-mono-telemetry text-[10px] text-[#9CA3AF]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Column B — Academic Honors & Recognition */}
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
              <Award className="h-4 w-4 text-[#38BDF8]" />
              <h3 className="font-mono-telemetry text-xs font-semibold uppercase tracking-[0.16em] text-[#F3F4F6]">
                Column B — Academic Honors &amp; Recognition
              </h3>
            </div>

            <div className="space-y-4">
              {academicAndHonors.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-white/[0.08] bg-[#121418] p-5 transition hover:border-white/20"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-telemetry text-[10px] uppercase tracking-[0.14em]">
                    <span className="text-[#38BDF8]">{entry.code}</span>
                    <span className="text-[#9CA3AF]">{entry.timeframe}</span>
                  </div>
                  <h4 className="font-display text-lg font-semibold text-[#F3F4F6]">
                    {entry.title}
                  </h4>
                  <p className="mt-0.5 font-mono-telemetry text-[11px] text-[#E85D04]">
                    {entry.organization}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">{entry.details}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-white/[0.08] bg-[#0A0B0D] px-2 py-0.5 font-mono-telemetry text-[10px] text-[#9CA3AF]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
