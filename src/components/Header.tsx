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
import { ecdmApi } from '@/services/api';

interface HeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  backendConnected: boolean;
  onReconnectBackend?: () => Promise<void>;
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
  onReconnectBackend,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showApiModal, setShowApiModal] = useState(false);
  const [urlInput, setUrlInput] = useState(ecdmApi.getBaseUrl());
  const [isConnecting, setIsConnecting] = useState(false);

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

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setIsConnecting(true);
    ecdmApi.setBaseUrl(urlInput.trim());
    if (onReconnectBackend) {
      await onReconnectBackend();
    }
    setIsConnecting(false);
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

          {/* Clickable Connection Indicator (visible on all screen sizes) */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative flex items-center">
              <button
                type="button"
                onClick={() => {
                  setUrlInput(ecdmApi.getBaseUrl());
                  setShowApiModal((v) => !v);
                }}
                className="flex items-center gap-2 font-mono text-[11px] text-neutral-300 hover:text-white px-2.5 py-1 border border-white/10 hover:border-white/25 bg-[#09090b] transition-colors"
                title="Click to inspect or change Backend API URL"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    backendConnected ? 'bg-emerald-400' : 'bg-neutral-500'
                  }`}
                />
                <span>{backendConnected ? 'API Connected' : 'Local Mode'}</span>
              </button>

              {showApiModal && (
                <form
                  onSubmit={handleConnect}
                  className="absolute right-0 top-10 w-80 p-4 bg-[#0c0c0e] border border-white/20 shadow-2xl space-y-3 font-mono text-xs z-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold">Backend API URL</span>
                    <button
                      type="button"
                      onClick={() => setShowApiModal(false)}
                      className="text-neutral-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://your-app.onrender.com"
                    className="w-full bg-black border border-white/20 px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-accent"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] ${backendConnected ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {backendConnected ? 'Connected' : 'Not reachable yet'}
                    </span>
                    <button
                      type="submit"
                      disabled={isConnecting}
                      className="px-3 py-1 bg-white text-black font-semibold text-[11px] hover:opacity-90"
                    >
                      {isConnecting ? 'Checking...' : 'Connect'}
                    </button>
                  </div>
                </form>
              )}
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
