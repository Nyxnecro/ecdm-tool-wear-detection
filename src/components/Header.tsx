import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Camera,
  Clock,
  Database,
  FileText,
  LayoutDashboard,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import { WorkspaceTab } from '@/types/analysis';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  backendConnected: boolean;
}

const NAV_TABS: { id: WorkspaceTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inspection', label: 'Analyze', icon: Camera },
  { id: 'rul', label: 'RUL & Plan', icon: Clock },
  { id: 'database', label: 'Records', icon: Database },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  backendConnected,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleSelect = (tab: WorkspaceTab) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="sticky top-0 left-0 right-0 z-50 w-full bg-black/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-8 py-3 print:hidden">
        <div className="flex items-center justify-between w-full max-w-7xl mx-auto gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 group text-left flex-shrink-0"
          >
            <div className="w-7 h-7 rounded-sm bg-white/5 border border-white/[0.15] flex items-center justify-center transition-colors group-hover:border-accent">
              <Zap className="w-3.5 h-3.5 text-accent" />
            </div>
            <span className="font-['Inter'] font-semibold text-[15px] text-white tracking-tight">
              ECDM<span className="text-accent ml-0.5">//</span>PULSE
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center bg-[#09090b] border border-white/[0.1] p-1 gap-1">
            {NAV_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 transition-all ${
                    isActive
                      ? 'bg-white text-black'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Subtle Connection Indicator */}
          <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-neutral-400 flex-shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                backendConnected ? 'bg-emerald-400' : 'bg-neutral-500'
              }`}
            />
            <span>{backendConnected ? 'API Connected' : 'Local Mode'}</span>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="text-white p-2 focus:outline-none"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col justify-between p-6 lg:hidden">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2.5">
              <Zap className="w-5 h-5 text-accent" />
              <span className="font-['Inter'] font-semibold text-lg text-white">ECDM//PULSE</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="text-white p-2"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <nav className="flex flex-col gap-2 my-auto">
            {NAV_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`px-4 py-3 text-sm font-medium flex items-center gap-3 border ${
                    isActive
                      ? 'bg-white text-black border-white'
                      : 'bg-[#0a0a0a] text-white border-white/15'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="font-mono text-xs text-neutral-400 text-center">
            {backendConnected ? 'FastAPI + SQLite Connected' : 'Local Browser Mode'}
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
