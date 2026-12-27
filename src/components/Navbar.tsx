import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ALLIANCE_CONFIG } from '../data/alliance';
import { PageView } from '../types';

interface NavbarProps {
  currentView: PageView;
  onNavigate: (view: PageView, sectionId?: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLink = (view: PageView, sectionId?: string) => {
    setMenuOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[64px] border-b border-[rgba(232,190,90,0.2)] bg-[rgba(10,9,8,0.88)] backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home', 'top')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-[1.45rem] font-extrabold tracking-normal transition-opacity hover:opacity-85"
        >
          <span className="brand-wismilak-gold-black">{ALLIANCE_CONFIG.name}</span>
        </button>

        {/* Zone 2: Minimal text navigation links */}
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          <button
            type="button"
            onClick={() => handleLink('home', 'triumph')}
            className={`cursor-pointer whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
              currentView === 'home'
                ? 'text-[#f5f0e6] hover:text-[#e8be5a]'
                : 'text-[#a89f92] hover:text-[#f5f0e6]'
            }`}
          >
            Triumph
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'contact')}
            className="cursor-pointer whitespace-nowrap shrink-0 text-sm font-medium text-[#a89f92] transition-colors hover:text-[#f5f0e6]"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => handleLink('roster')}
            className={`cursor-pointer whitespace-nowrap shrink-0 text-sm font-medium transition-colors ${
              currentView === 'roster'
                ? 'text-[#e8be5a] underline decoration-[#e8be5a] underline-offset-8'
                : 'text-[#a89f92] hover:text-[#f5f0e6]'
            }`}
          >
            Pejuang
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('register')}
            className={`hidden cursor-pointer whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-sm font-semibold transition-colors md:inline-flex ${
              currentView === 'register'
                ? 'bg-[#e8be5a] text-[#0a0908]'
                : 'border border-[rgba(232,190,90,0.45)] text-[#e8be5a] hover:border-[#f7d982] hover:bg-[rgba(232,190,90,0.12)]'
            }`}
          >
            Season 4 Registration
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[rgba(245,240,230,0.16)] text-[#f5f0e6] transition-colors hover:border-[#e8be5a] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="border-b border-[rgba(232,190,90,0.22)] bg-[#0f0d0b] px-5 py-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleLink('home', 'triumph')}
              className="flex min-h-[44px] cursor-pointer items-center rounded-md px-3 text-left text-sm font-medium text-[#f5f0e6] hover:bg-[rgba(232,190,90,0.08)]"
            >
              Triumph
            </button>
            <button
              type="button"
              onClick={() => handleLink('home', 'contact')}
              className="flex min-h-[44px] cursor-pointer items-center rounded-md px-3 text-left text-sm font-medium text-[#f5f0e6] hover:bg-[rgba(232,190,90,0.08)]"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => handleLink('roster')}
              className={`flex min-h-[44px] cursor-pointer items-center rounded-md px-3 text-left text-sm font-medium ${
                currentView === 'roster'
                  ? 'bg-[rgba(232,190,90,0.12)] text-[#e8be5a]'
                  : 'text-[#f5f0e6] hover:bg-[rgba(232,190,90,0.08)]'
              }`}
            >
              Pejuang
            </button>
            <button
              type="button"
              onClick={() => handleLink('register')}
              className="gold-cta-button mt-2 flex min-h-[44px] cursor-pointer items-center justify-center rounded-md px-4 text-sm font-bold"
            >
              Season 4 Registration
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
