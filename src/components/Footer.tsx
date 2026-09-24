import React from 'react';
import { Zap } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.145] bg-[#050505]">
      <div className="max-w-7xl mx-auto px-6 sm:px-14 py-16">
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
            <p className="text-sm text-muted mt-4 max-w-sm font-mono text-xs leading-relaxed">
              Autonomous sub-micron tool wear prediction, digital image processing metrology, and remaining useful life (RUL) forecasting for Electrochemical Discharge Machining.
            </p>
            <div className="mt-6 flex items-center gap-2 font-mono text-[11px] text-muted">
              <span className="w-2 h-2 rounded-full bg-success" />
              <span>MODEL ENGINE: XGBOOST + OPENCV DIP</span>
            </div>
          </div>

          {/* Column 2: DIP Metrology */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-4">
              DIP Metrology
            </h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li><a href="#telemetry" className="text-muted hover:text-white transition-colors">Canny Edge Density</a></li>
              <li><a href="#telemetry" className="text-muted hover:text-white transition-colors">Roughness Ra Proxy</a></li>
              <li><a href="#telemetry" className="text-muted hover:text-white transition-colors">Convex Hull Deficit</a></li>
              <li><a href="#telemetry" className="text-muted hover:text-white transition-colors">Tip Solidity Index</a></li>
            </ul>
          </div>

          {/* Column 3: ML Models */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Wear Models
            </h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li><a href="#models" className="text-muted hover:text-white transition-colors">XGBoost Regressor</a></li>
              <li><a href="#models" className="text-muted hover:text-white transition-colors">Neural Net Classifier</a></li>
              <li><a href="#models" className="text-muted hover:text-white transition-colors">Energy Feature Maps</a></li>
              <li><a href="#models" className="text-muted hover:text-white transition-colors">Anomaly Clustering</a></li>
            </ul>
          </div>

          {/* Column 4: Hardware Specs */}
          <div>
            <h4 className="font-mono text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Machine Specs
            </h4>
            <ul className="space-y-2.5 font-mono text-xs">
              <li><span className="text-muted">Electrode: WC-Co / SS304</span></li>
              <li><span className="text-muted">Workpiece: Borosilicate / Soda Lime</span></li>
              <li><span className="text-muted">Electrolyte: NaOH / KOH</span></li>
              <li><span className="text-muted">Sampling: 2.5 MHz ADC</span></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/[0.1] mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="font-mono text-xs text-muted">
            (c) 2024-2026 ECDM Advanced Machining Research Lab. All rights reserved.
          </p>
          <div className="flex gap-6 font-mono text-xs text-muted">
            <a href="#docs" className="hover:text-white transition-colors">Docs</a>
            <a href="#telemetry" className="hover:text-white transition-colors">Workbench</a>
            <a href="#models" className="hover:text-white transition-colors">Benchmarks</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
