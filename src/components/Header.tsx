import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Menu, X, Zap } from 'lucide-react';

interface NavLink {
  name: string;
  href: string;
}

const NAV_LINKS: NavLink[] = [
  { name: 'Upload Image', href: '#telemetry' },
  { name: 'Wear Detection', href: '#dip-inspection' },
  { name: 'Report Maker', href: '#report-maker' },
  { name: 'Wear Curves', href: '#wear-analytics' },
  { name: 'ML Models', href: '#models' },
  { name: 'Accuracy', href: '#metrics' },
];

export const Header: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 60);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <header
        className={`w-full left-0 right-0 z-50 px-6 sm:px-14 transition-all duration-300 ${
          isScrolled
            ? 'fixed top-0 bg-black/90 backdrop-blur-md border-b border-white/[0.08] py-3'
            : 'absolute top-[28px] bg-transparent py-0'
        }`}
      >
        <div className="flex items-center justify-between w-full max-w-7xl mx-auto">
          {/* Left: Geometric SVG logo + ECDM brand name */}
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 rounded-sm bg-white/5 border border-white/[0.15] flex items-center justify-center transition-all duration-200 group-hover:border-accent group-hover:bg-accent/10">
              <Zap className="w-3.5 h-3.5 text-accent transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="flex flex-col">
              <span className="font-['Inter'] font-semibold text-[15px] text-white tracking-tight leading-none">
                ECDM<span className="text-accent ml-0.5">//</span>PULSE
              </span>
              <span className="font-mono text-[8.5px] text-neutral-400 tracking-widest uppercase mt-0.5">
                Tool Wear Detection &amp; Metrology
              </span>
            </div>
          </a>

          {/* Center: Hidden-on-mobile nav links */}
          <nav className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="text-xs text-neutral-300 font-mono uppercase tracking-wider transition-colors duration-200 hover:text-white"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right: btn-square CTA */}
          <div className="hidden md:flex items-center gap-3">
            <div className="v-chip hidden lg:inline-flex text-[10px] border border-white/[0.08] bg-[#0c0c0e]">
              <span className="v-chip-dot bg-[#62c073]" />
              <span>SPARK SENSOR ACTIVE</span>
            </div>
            <a href="#telemetry" className="btn-square text-xs tracking-wider uppercase font-mono py-2 px-3.5">
              <span>Inspection Console</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </div>

          {/* Mobile hamburger menu toggle */}
          <div className="flex md:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="text-white p-2 focus:outline-none"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen mobile menu overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col justify-between p-8 md:hidden">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-accent" />
              <span className="font-['Inter'] font-medium text-[20px] text-white tracking-tight">
                ECDM//PULSE
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="text-white p-2 focus:outline-none"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex flex-col items-center justify-center gap-8 my-auto">
            {NAV_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-[20px] font-mono text-white transition-opacity duration-200 hover:opacity-70"
              >
                {link.name}
              </a>
            ))}
          </nav>

          <div className="flex justify-center w-full pb-4">
            <a
              href="#telemetry"
              onClick={() => setMobileMenuOpen(false)}
              className="btn-square text-sm px-6 py-3 w-full justify-center font-mono uppercase"
            >
              <span>Launch Live Console</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
