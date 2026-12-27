import { useState } from 'react';
import { Menu, SlidersHorizontal, X } from 'lucide-react';
import type { ScreenRoute } from '../types/game';
import { BrandEmblem } from './BrandEmblem';

interface HeaderProps {
  currentScreen: ScreenRoute;
  onNavigate: (route: ScreenRoute) => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ route: ScreenRoute; label: string }> = [
  { route: 'home', label: 'मुख्य पृष्ठ' },
  { route: 'practice', label: 'अभ्यास' },
  { route: 'leaderboard', label: 'तालिका' },
  { route: 'achievements', label: 'उपलब्धियाँ' },
];

export function Header({ currentScreen, onNavigate, onOpenSettings }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: ScreenRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2A3A58] bg-[#0B1220]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:rounded-md"
          aria-label="व्याकरण महायुद्ध मुख्य पृष्ठ"
        >
          <BrandEmblem className="h-7 w-7 shrink-0" />
          <span className="font-display text-lg font-bold tracking-normal text-[#F5F1E8] sm:text-xl">
            व्याकरण महायुद्ध
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="मुख्य नेविगेशन"
          className="hidden items-center gap-5 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              currentScreen === item.route ||
              (item.route === 'home' &&
                (currentScreen === 'mahayuddh' ||
                  currentScreen === 'timeChallenge' ||
                  currentScreen === 'wordMatching' ||
                  currentScreen === 'sentenceFix' ||
                  currentScreen === 'results'));
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`relative whitespace-nowrap shrink-0 py-1 text-base font-medium transition-colors ${
                  active
                    ? 'text-[#D4A843]'
                    : 'text-[#A8B3C7] hover:text-[#F5F1E8]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#D4A843]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="hidden items-center gap-2 whitespace-nowrap shrink-0 rounded-md border border-[#D4A843]/60 bg-[#121B2E] px-4 py-2 text-sm font-semibold text-[#F5F1E8] transition-colors hover:border-[#D4A843] hover:bg-[#18233A] lg:inline-flex"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#D4A843]" />
            <span>सेटिंग्स</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#2A3A58] bg-[#121B2E] text-[#F5F1E8] lg:hidden"
            aria-label={mobileMenuOpen ? 'मेनू बंद करें' : 'मेनू खोलें'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="मोबाइल नेविगेशन"
          className="border-t border-[#2A3A58] bg-[#121B2E] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = currentScreen === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`flex min-h-[44px] items-center rounded-md px-3 text-left text-base font-medium transition-colors ${
                    active
                      ? 'bg-[#18233A] text-[#D4A843]'
                      : 'text-[#F5F1E8] hover:bg-[#18233A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSettings();
              }}
              className="mt-2 flex min-h-[44px] items-center gap-2 rounded-md border border-[#D4A843]/50 bg-[#0B1220] px-3 text-base font-semibold text-[#D4A843]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>सेटिंग्स एवं ध्वनि</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

