import React, { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  onSendRequirement: () => void;
  onBecomeSupplier: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onSendRequirement, onBecomeSupplier }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.max(0, (y / total) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: 'Categories', href: '#categories' },
    { label: 'Process', href: '#process' },
    { label: 'Suppliers', href: '#suppliers' },
    { label: 'Contact', href: '#contact' },
  ];

  const handleNav = (href: string) => {
    setMenuOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[var(--border)] bg-white/95 shadow-[0_8px_28px_-18px_rgba(7,40,38,0.22)] backdrop-blur-lg'
          : 'border-b border-[var(--border)]/70 bg-white/90 backdrop-blur-md'
      }`}
    >
      {/* Scroll progress indicator in brand pine-teal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[var(--accent)] transition-transform duration-150"
        style={{ transform: `scaleX(${scrollPct / 100})` }}
      />

      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-6 px-4 py-1.5 md:px-8">
        {/* Left: Exact brand logo seamlessly on white */}
        <a
          href="#top"
          className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-90 focus-visible:rounded-lg"
          aria-label="Veersourcing — Sourcing Agent from India"
        >
          <BrandMark compact />
        </a>

        {/* Right corner: Refined nav links + primary action */}
        <div className="ml-auto flex shrink-0 items-center gap-7">
          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNav(item.href)}
                className="nav-link-underline whitespace-nowrap shrink-0 text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--muted)] transition-colors hover:text-[var(--brand-dark)]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px bg-[var(--border-strong)] md:block"
          />

          <button
            type="button"
            onClick={onSendRequirement}
            className="vs-btn-motion hidden sm:inline-flex whitespace-nowrap shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--brand-dark)] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(10,75,71,0.55)] hover:bg-[var(--accent)]"
          >
            Send requirement
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] text-[var(--brand-dark)] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide drawer */}
      {menuOpen && (
        <div className="border-t border-[var(--border)] bg-white px-4 py-4 shadow-lg md:hidden tab-fade">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNav(item.href)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-left text-base font-medium text-[var(--brand-dark)] hover:bg-[var(--surface-alt)]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onBecomeSupplier();
              }}
              className="flex min-h-[44px] items-center rounded-xl px-3 text-left text-base font-medium text-[var(--muted)] hover:bg-[var(--surface-alt)]"
            >
              Become a supplier
            </button>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSendRequirement();
                }}
                className="vs-btn-motion flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-dark)] px-5 text-sm font-semibold text-white"
              >
                Send requirement
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
