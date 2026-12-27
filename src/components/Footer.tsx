import { ALLIANCE_CONFIG } from '../data/alliance';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[rgba(232,190,90,0.18)] bg-[#070605] px-5 py-10 text-sm text-[#a89f92] sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>
            © 2026{' '}
            <span className="font-bold text-[#e8be5a]" style={{ fontFamily: 'var(--font-display)' }}>
              {ALLIANCE_CONFIG.name}
            </span>
          </span>
          <span aria-hidden="true" className="text-[#5c5347]">
            ·
          </span>
          <span className="font-mono text-xs text-[#f5f0e6]">{ALLIANCE_CONFIG.serverDisplay}</span>
          <span aria-hidden="true" className="text-[#5c5347]">
            ·
          </span>
          <span>{ALLIANCE_CONFIG.tagline}</span>
        </p>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span>
            WhatsApp:{' '}
            <a
              href={ALLIANCE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono font-semibold text-[#e8be5a] underline-offset-4 hover:underline"
            >
              {ALLIANCE_CONFIG.whatsappDisplay}
            </a>
          </span>
          <span aria-hidden="true" className="text-[#5c5347]">
            ·
          </span>
          <span>
            Discord:{' '}
            <strong className="font-mono font-semibold text-[#f5f0e6]">
              {ALLIANCE_CONFIG.discordHandle}
            </strong>
          </span>
        </p>
      </div>
    </footer>
  );
}
