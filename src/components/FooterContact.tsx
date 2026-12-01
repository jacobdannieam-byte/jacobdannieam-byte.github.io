import { Check, Copy, ExternalLink, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { useState } from 'react';
import { ContactProfile } from '../data/portfolio';

interface FooterContactProps {
  profile: ContactProfile;
}

export function FooterContact({ profile }: FooterContactProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <footer
      id="contact"
      className="telemetry-grid-bg relative bg-[#0A0B0D] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="rounded-2xl border border-white/[0.12] bg-[#121418]/95 p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center gap-2 font-mono-telemetry text-[11px] uppercase tracking-[0.18em] text-[#E85D04]">
                <span className="h-2 w-2 rounded-full bg-[#E85D04]" />
                SECTION 05 // MISSION AVAILABILITY &amp; CONTACT
              </div>
              <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-[#F3F4F6] sm:text-4xl">
                {profile.ctaHeadline}
              </h2>
              <p className="font-mono-telemetry text-xs uppercase tracking-[0.12em] text-[#9CA3AF]">
                US CITIZEN · HOUSTON &amp; COLLEGE STATION, TX · OPEN TO RELOCATION
              </p>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-5">
              <a
                href={profile.resumePdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between rounded-lg bg-[#E85D04] px-5 py-3.5 font-mono-telemetry text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0B0D] transition hover:bg-[#ff6d12]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FileText className="h-4 w-4" />
                  Download Dannie_Jacob_Resume.pdf
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center justify-between rounded-lg border border-white/[0.1] bg-[#0A0B0D] px-4 py-3 font-mono-telemetry text-xs text-[#F3F4F6] transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                    <span className="truncate">{profile.email}</span>
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-[#0A0B0D] px-4 py-3 font-mono-telemetry text-xs uppercase tracking-wider text-[#9CA3AF] transition hover:border-white/30 hover:text-[#F3F4F6]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                      <span className="text-[#38BDF8]">Email Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between rounded-lg border border-white/[0.1] bg-[#0A0B0D] px-4 py-3 font-mono-telemetry text-xs text-[#F3F4F6] transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Github className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>GitHub</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF]" />
                </a>

                {profile.linkedinUrl ? (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between rounded-lg border border-white/[0.1] bg-[#0A0B0D] px-4 py-3 font-mono-telemetry text-xs text-[#F3F4F6] transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Linkedin className="h-3.5 w-3.5 text-[#38BDF8]" />
                      <span>LinkedIn</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF]" />
                  </a>
                ) : (
                  <div
                    title="LinkedIn URL pending in src/data/portfolio.ts"
                    className="inline-flex items-center justify-between rounded-lg border border-dashed border-white/[0.12] bg-[#0A0B0D]/60 px-4 py-3 font-mono-telemetry text-[11px] uppercase tracking-wider text-[#9CA3AF]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Linkedin className="h-3.5 w-3.5 text-[#9CA3AF]" />
                      <span>LinkedIn</span>
                    </span>
                    <span className="text-[10px]">PENDING</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-3 border-t border-white/[0.08] pt-6 font-mono-telemetry text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF] sm:flex-row sm:items-center">
            <span>{profile.name} // {profile.tagline}</span>
            <span>BUILT WITH REACT 19 + CUSTOM WEBGL2 NAVIER-STOKES SOLVER</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
