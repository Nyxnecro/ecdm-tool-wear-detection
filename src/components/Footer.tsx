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
      <div className="max-w-7xl mx-auto px-6 sm:px-10 py-12">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12">
          {/* Column 1: Brand Info */}
          <div className="col-span-2">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-sm bg-white/5 border border-white/[0.18] flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 text-accent" />
              </div>
              <span className="font-['Inter'] font-semibold text-lg text-white tracking-tight">
                ECDM<span className="text-accent ml-1">//</span>PULSE
              </span>
            </div>
            <p className="text-muted mt-4 max-w-sm font-mono text-xs leading-relaxed">
              Sub-micron tool wear prediction, digital image processing metrology, and remaining useful life (RUL) forecasting for Electrochemical Discharge Machining.
            </p>
            <div className="mt-5 flex items-center gap-2 font-mono text-[11px] text-muted">
              <span className="w-2 h-2 rounded-full bg-success" />
              <span>MODEL ENGINE: XGBOOST + OPENCV / CANVAS DIP</span>
            </div>
          </div>

          {/* Column 2: Workspaces */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-3.5">
              Workspaces
            </h4>
            <ul className="space-y-2 font-mono text-xs">
              <li>
                <button type="button" onClick={() => jump('overview')} className="text-muted hover:text-white transition-colors">
                  Overview
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('inspection')} className="text-muted hover:text-white transition-colors">
                  Inspection &amp; DIP
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('calibration')} className="text-muted hover:text-white transition-colors">
                  ML Calibration
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('report')} className="text-muted hover:text-white transition-colors">
                  Lab Report Export
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Analytics */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-3.5">
              Wear Models
            </h4>
            <ul className="space-y-2 font-mono text-xs">
              <li>
                <button type="button" onClick={() => jump('analytics')} className="text-muted hover:text-white transition-colors">
                  XGBoost Regressor
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('analytics')} className="text-muted hover:text-white transition-colors">
                  Neural Net Classifier
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('analytics')} className="text-muted hover:text-white transition-colors">
                  Time Wear Curves
                </button>
              </li>
              <li>
                <button type="button" onClick={() => jump('analytics')} className="text-muted hover:text-white transition-colors">
                  Failure Matrix
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Hardware Specs */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-3.5">
              Machine Specs
            </h4>
            <ul className="space-y-2 font-mono text-xs">
              <li><span className="text-muted">Electrode: WC-Co / SS304</span></li>
              <li><span className="text-muted">Workpiece: Borosilicate / Soda Lime</span></li>
              <li><span className="text-muted">Electrolyte: NaOH / KOH</span></li>
              <li><span className="text-muted">Sampling: 2.5 MHz ADC</span></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/[0.1] mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="font-mono text-xs text-muted">
            (c) 2024-2026 ECDM Advanced Machining Research Lab. All rights reserved.
          </p>
          <div className="flex gap-6 font-mono text-xs text-muted">
            <button type="button" onClick={() => jump('inspection')} className="hover:text-white transition-colors">
              Workbench
            </button>
            <button type="button" onClick={() => jump('analytics')} className="hover:text-white transition-colors">
              Benchmarks
            </button>
            <button type="button" onClick={() => jump('report')} className="hover:text-white transition-colors">
              Reports
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
