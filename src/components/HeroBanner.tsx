import { MouseEvent, useState } from 'react';
import { ArrowRight, Shield } from 'lucide-react';
import { ALLIANCE_CONFIG, TRIUMPH_RECORDS } from '../data/alliance';
import { EmberField } from './EmberField';

interface HeroBannerProps {
  compact?: boolean;
  onRegisterClick?: () => void;
  onRosterClick?: () => void;
}

export function HeroBanner({ compact = false, onRegisterClick, onRosterClick }: HeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * -16, y: ny * -10 });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  return (
    <section
      id="top"
      aria-label={`${ALLIANCE_CONFIG.name} ${ALLIANCE_CONFIG.serverDisplay} overview`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mt-[64px] w-full overflow-hidden border-b border-[rgba(232,190,90,0.18)] bg-[#0a0908]"
    >
      {/* Background photographic texture with subtle cursor parallax */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {!imgFailed ? (
          <img
            src={ALLIANCE_CONFIG.heroImage}
            alt="Battlefield horizon behind the WismilaK alliance header"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full scale-[1.06] object-cover object-center opacity-50 transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(${parallax.x.toFixed(1)}px, ${parallax.y.toFixed(1)}px, 0) scale(1.06)`,
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#23140e] via-[#12100d] to-[#0a0908]">
            <Shield className="h-20 w-20 text-[#e8be5a]/20" />
          </div>
        )}
        <EmberField />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0a0908] via-[rgba(10,9,8,0.8)] to-[rgba(10,9,8,0.64)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[rgba(10,9,8,0.42)] via-transparent to-[#0a0908]"
        />
      </div>

      {/* Content */}
      <div
        className={`relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10 ${
          compact ? 'py-12 sm:py-16' : 'py-16 sm:py-24 lg:py-28'
        }`}
      >
        {compact ? (
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.14em] text-[#e8be5a] uppercase">
              {ALLIANCE_CONFIG.serverDisplay}
              <span aria-hidden="true" className="mx-2 text-[#a89f92]">
                ·
              </span>
              {ALLIANCE_CONFIG.tagline}
            </p>
            <h1 className="hero-wismilak-gold-black mt-2 text-[clamp(2.5rem,5vw,4rem)] font-extrabold leading-[1.06] tracking-normal">
              {ALLIANCE_CONFIG.name}
            </h1>
          </div>
        ) : (
          <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
            {/* Left Editorial Column */}
            <div>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-[#e8be5a]">
                <span className="font-mono">{ALLIANCE_CONFIG.serverDisplay}</span>
                <span aria-hidden="true" className="text-[#a89f92]">
                  ·
                </span>
                <span>{ALLIANCE_CONFIG.tagline}</span>
              </p>

              <h1 className="hero-wismilak-gold-black mt-3 text-[clamp(3.35rem,7.2vw,5.75rem)] font-extrabold leading-[1.04] tracking-normal">
                {ALLIANCE_CONFIG.name}
              </h1>

              <p
                className="mt-5 max-w-xl text-base leading-relaxed text-[#f5f0e6]/88 sm:text-lg"
                style={{ textWrap: 'balance' }}
              >
                {ALLIANCE_CONFIG.heroMottoLines.join(' ')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {onRegisterClick && (
                  <button
                    type="button"
                    onClick={onRegisterClick}
                    className="gold-cta-button inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-7 py-3.5 text-sm font-bold"
                  >
                    <span>Register for {ALLIANCE_CONFIG.seasonTitle}</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                )}

                {onRosterClick && (
                  <button
                    type="button"
                    onClick={onRosterClick}
                    className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[rgba(245,240,230,0.22)] bg-[rgba(19,17,14,0.75)] px-6 py-3.5 text-sm font-semibold text-[#f5f0e6] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#e8be5a] hover:text-[#e8be5a]"
                  >
                    View Pejuang List
                  </button>
                )}
              </div>
            </div>

            {/* Right Vertical Triumph Ledger Panel */}
            <aside
              aria-label="Triumph Summary"
              className="rounded-lg border border-[rgba(232,190,90,0.28)] bg-[rgba(18,15,12,0.82)] p-6 backdrop-blur-sm transition-colors duration-200 hover:border-[rgba(232,190,90,0.52)] sm:p-7"
            >
              <div className="flex items-baseline justify-between border-b border-[rgba(245,240,230,0.1)] pb-4">
                <h2 className="text-xs font-semibold tracking-[0.14em] text-[#a89f92] uppercase">
                  Settlement Record
                </h2>
                <span className="font-mono text-xs font-semibold text-[#e8be5a]">3× Triumph</span>
              </div>

              <div className="divide-y divide-[rgba(245,240,230,0.08)]">
                {TRIUMPH_RECORDS.map((record) => (
                  <div
                    key={record.id}
                    className="group flex items-center justify-between gap-4 py-4 transition-transform duration-150 first:pt-5 last:pb-1 hover:translate-x-1"
                  >
                    <div>
                      <p
                        className="text-lg font-bold text-[#f5f0e6] transition-colors group-hover:text-[#e8be5a]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {record.season} {record.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[#a89f92]">{record.summary}</p>
                    </div>
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#e8be5a]">
                      {record.matchup}
                    </span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
