import { useState } from 'react';
import { ArrowUpRight, Check, Copy, MessageCircle } from 'lucide-react';
import { ALLIANCE_CONFIG, TRIUMPH_RECORDS } from '../data/alliance';

export function TriumphSection() {
  const [copiedDiscord, setCopiedDiscord] = useState(false);

  const handleCopyDiscord = async () => {
    try {
      await navigator.clipboard.writeText(ALLIANCE_CONFIG.discordHandle);
      setCopiedDiscord(true);
      window.setTimeout(() => setCopiedDiscord(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
      {/* Asymmetric Editorial Triumph Timeline */}
      <section
        id="triumph"
        aria-labelledby="triumph-heading"
        className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16"
      >
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#e8be5a] uppercase">
            Campaign History
          </p>
          <h2
            id="triumph-heading"
            className="section-heading-gold mt-2 text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Three consecutive seasons crowned in Triumph.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#a89f92] sm:text-base">
            Representing{' '}
            <span className="font-semibold text-[#f5f0e6]">{ALLIANCE_CONFIG.serverDisplay}</span>,{' '}
            <span className="font-semibold text-[#e8be5a]">{ALLIANCE_CONFIG.name}</span> earned
            back-to-back-to-back Settlement victories across outnumbered and full-coalition wars.
          </p>
        </div>

        {/* Hairline Ledger Rows with subtle hover glide */}
        <div className="divide-y divide-[rgba(232,190,90,0.2)] border-y border-[rgba(232,190,90,0.2)]">
          {TRIUMPH_RECORDS.map((record) => (
            <article
              key={record.id}
              className="group grid gap-3 px-2 py-7 transition-colors duration-200 hover:bg-[rgba(232,190,90,0.035)] sm:grid-cols-[64px_1fr_auto] sm:items-baseline sm:gap-6 sm:px-3"
            >
              <span className="font-mono text-sm font-medium tabular-nums text-[#d4513f] transition-transform duration-150 group-hover:translate-x-1">
                {record.index}.
              </span>

              <div>
                <h3
                  className="text-2xl font-bold text-[#f5f0e6] transition-colors group-hover:text-[#fce292]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {record.season} {record.label}{' '}
                  <span className="font-mono text-xl font-bold tabular-nums text-[#e8be5a]">
                    {record.matchup}
                  </span>
                </h3>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-[#a89f92]">
                  {record.description}
                </p>
              </div>

              <span className="font-mono text-xs font-medium text-[#a89f92] sm:text-right">
                {record.summary}
              </span>
            </article>
          ))}
        </div>
      </section>

      {/* Two-Column Split Contact Command Desk */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="mt-20 grid gap-8 border-t border-[rgba(245,240,230,0.1)] pt-16 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16"
      >
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#e8be5a] uppercase">
            Diplomacy &amp; Recruitment
          </p>
          <h2
            id="contact-heading"
            className="section-heading-gold mt-2 text-[clamp(1.85rem,3vw,2.35rem)] font-bold tracking-tight"
          >
            Contact {ALLIANCE_CONFIG.name}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#a89f92] sm:text-base">
            Reach alliance leadership directly for Season 4 recruitment, diplomacy, or squad
            transfers.
          </p>
        </div>

        <div className="divide-y divide-[rgba(232,190,90,0.18)] rounded-lg border border-[rgba(232,190,90,0.28)] bg-[#13110e]">
          <a
            href={ALLIANCE_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-[#1b1713]"
          >
            <div className="flex items-center gap-4">
              <MessageCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-[#e8be5a]" />
              <div>
                <p className="text-xs font-medium text-[#a89f92]">WhatsApp</p>
                <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#f5f0e6] group-hover:text-[#e8be5a]">
                  {ALLIANCE_CONFIG.whatsappDisplay}
                </p>
              </div>
            </div>
            <ArrowUpRight
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-[#a89f92] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#e8be5a]"
            />
          </a>

          <button
            type="button"
            onClick={handleCopyDiscord}
            className="group flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[#1b1713]"
          >
            <div>
              <p className="text-xs font-medium text-[#a89f92]">Discord</p>
              <p className="mt-0.5 font-mono text-lg font-semibold text-[#f5f0e6] group-hover:text-[#e8be5a]">
                {ALLIANCE_CONFIG.discordHandle}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#e8be5a]">
              {copiedDiscord ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 text-[#86efac]" />
                  <span className="text-[#86efac]">Copied</span>
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-4 w-4" />
                  <span>Copy</span>
                </>
              )}
            </span>
          </button>
        </div>
      </section>
    </main>
  );
}
