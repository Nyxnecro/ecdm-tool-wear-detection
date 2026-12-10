import React from 'react';
import { Zap } from 'lucide-react';
import { WorkspaceTab } from '@/types/analysis';

interface FooterProps {
  onNavigateTab?: (tab: WorkspaceTab) => void;
}

export default function Footer({ onNavigateTab }: FooterProps) {
  const jump = (tab: WorkspaceTab) => {
    onNavigateTab?.(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-white/[0.145] bg-[#050505] print:hidden">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-sm bg-white/5 border border-white/[0.18] flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-accent" />
              </div>
              <span className="font-['Inter'] font-semibold text-base text-white tracking-tight">
                ECDM<span className="text-accent ml-1">//</span>PULSE
              </span>
            </div>
            <p className="text-muted mt-3 max-w-md font-mono text-xs leading-relaxed">
              Post-experiment tool wear assessment, optical micrograph comparison, RUL estimation, and predictive maintenance platform for Electrochemical Discharge Machining (ECDM).
            </p>
          </div>

          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-3">
              Platform Modules
            </h4>
            <ul className="space-y-2 font-mono text-xs">
              <li>
                <button type="button" onClick={() => jump('dashboard')} className="text-muted hover:text-white transition-colors">
                  Overview Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('inspection')} className="text-muted hover:text-white transition-colors">
                  Tool Image Analysis
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('rul')} className="text-muted hover:text-white transition-colors">
                  RUL &amp; Maintenance
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('database')} className="text-muted hover:text-white transition-colors">
                  Experiment DB &amp; Passports
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-3">
              Analysis Scope
            </h4>
            <ul className="space-y-2 font-mono text-xs text-muted">
              <li>Post-Experiment Micrographs</li>
              <li>Fresh vs. Used Calibration</li>
              <li>XGBoost &amp; Random Forest ML</li>
              <li>PDF / Excel / Word Reports</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.1] mt-8 pt-5 flex flex-col sm:flex-row justify-between items-center gap-3 font-mono text-[11px] text-muted">
          <span>ECDM//PULSE — Mechanical Engineering Tool Wear Research Platform</span>
          <span>Post-Experiment Tool Wear Assessment &amp; Predictive Maintenance</span>
        </div>
      </div>
    </footer>
  );
}
