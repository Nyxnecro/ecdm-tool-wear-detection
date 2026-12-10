import React, { useEffect, useState } from 'react';
import { Camera, Cpu, FileText, LayoutGrid, LineChart, Menu, X, Zap } from 'lucide-react';
import { WearStage, WorkspaceTab } from '@/types/analysis';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  hasSpecimen: boolean;
  wearStage: WearStage;
  wearMm: number;
  backendConnected: boolean;
  trainedCount: number;
}

const NAV_TABS: { id: WorkspaceTab; step: string; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', step: '1', label: 'Overview', icon: LayoutGrid },
  { id: 'inspection', step: '2', label: 'Inspection', icon: Camera },
  { id: 'calibration', step: '3', label: 'Calibration', icon: Cpu },
  { id: 'analytics', step: '4', label: 'Analytics', icon: LineChart },
  { id: 'report', step: '5', label: 'Lab Report', icon: FileText },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  hasSpecimen,
  wearStage,
  wearMm,
  backendConnected,
  trainedCount,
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
      <header className="sticky top-0 left-0 right-0 z-50 w-full bg-black/90 backdrop-blur-md border-b border-white/[0.08] px-6 sm:px-10 py-3 print:hidden">
        <div className="flex items-center justify-between w-full max-w-7xl mx-auto gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-2.5 group text-left flex-shrink-0"
          >
            <div className="w-7 h-7 rounded-sm bg-white/5 border border-white/[0.15] flex items-center justify-center transition-all duration-200 group-hover:border-accent group-hover:bg-accent/10">
              <Zap className="w-3.5 h-3.5 text-accent transition-transform duration-200 group-hover:scale-110" />
            </div>
            <div className="flex flex-col">
              <span className="font-['Inter'] font-semibold text-[15px] text-white tracking-tight leading-none">
                ECDM<span className="text-accent ml-0.5">//</span>PULSE
              </span>
              <span className="font-mono text-[8.5px] text-neutral-400 tracking-widest uppercase mt-0.5">
                Tool Wear Metrology
              </span>
            </div>
          </button>

          {/* Desktop Numbered Workflow Tabs */}
          <nav className="hidden lg:flex items-center bg-[#09090b] border border-white/[0.12] p-1 gap-1">
            {NAV_TABS.map(({ id, step, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                    isActive
                      ? 'bg-white text-black font-semibold'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>
                    {step}. {label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Status Summary */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('inspection')}
              className="v-chip text-[10px] border border-white/[0.1] bg-[#0c0c0e] hover:border-white/25 transition-colors"
              title="Active specimen wear status"
            >
              <span className={`v-chip-dot ${hasSpecimen ? 'bg-[#62c073]' : 'bg-neutral-500'}`} />
              <span className="text-neutral-300">
                {hasSpecimen ? `${wearStage}: ${wearMm.toFixed(3)} mm` : 'No Scan Loaded'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelect('calibration')}
              className="v-chip text-[10px] border border-white/[0.1] bg-[#0c0c0e] hover:border-accent/40 transition-colors"
              title="Model calibration and backend mode"
            >
              <span
                className={`v-chip-dot ${
                  backendConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-neutral-300">
                {backendConnected ? 'API Online' : 'Local Engine'} • {trainedCount} Trained
              </span>
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex lg:hidden items-center">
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

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col justify-between p-8 lg:hidden">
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

          <nav className="flex flex-col items-stretch justify-center gap-3 my-auto">
            {NAV_TABS.map(({ id, step, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`px-5 py-3.5 font-mono text-sm uppercase tracking-wider flex items-center gap-3 border transition-all ${
                    isActive
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-[#0a0a0a] text-white border-white/15'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>
                    {step}. {label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="font-mono text-xs text-neutral-400 text-center">
            {backendConnected ? 'Python FastAPI Online' : 'Local Browser Engine'} • {trainedCount} Samples Trained
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
