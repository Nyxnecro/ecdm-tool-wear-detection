import React from 'react';
import { ArrowRight, Camera, Cpu, FileText, LineChart } from 'lucide-react';
import Hero from '@/components/Hero';
import MetricsGrid from '@/components/MetricsGrid';
import { WorkspaceTab } from '@/types/analysis';

interface OverviewTabProps {
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const WORKFLOW_STEPS: {
  step: string;
  tab: WorkspaceTab;
  title: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    step: '01',
    tab: 'inspection',
    title: 'Inspect Micrograph',
    description: 'Upload a microscope/SEM tool scan or load a sample to measure tip loss, edge roughness, and wear area.',
    icon: Camera,
  },
  {
    step: '02',
    tab: 'calibration',
    title: 'Calibrate ML Model',
    description: 'Train the wear prediction model on single or batch laboratory images, or connect the Python FastAPI engine.',
    icon: Cpu,
  },
  {
    step: '03',
    tab: 'analytics',
    title: 'Analyze Wear Trends',
    description: 'Explore how machining time, voltage, and duty cycle accelerate wear, and compare ML model accuracy.',
    icon: LineChart,
  },
  {
    step: '04',
    tab: 'report',
    title: 'Export Lab Report',
    description: 'Review your auto-filled A4 engineering report and download it in Excel (.xlsx), Word (.doc), or PDF.',
    icon: FileText,
  },
];

const WEAR_REGIMES = [
  {
    stage: 'Fresh',
    range: '0.00 – 0.05 mm',
    rul: '80% – 100% RUL',
    color: '#4ade80',
    meaning: 'Sharp 90° electrode corners. Optimal drilling accuracy with negligible wear.',
  },
  {
    stage: 'Normal',
    range: '0.05 – 0.15 mm',
    rul: '40% – 80% RUL',
    color: '#52a8ff',
    meaning: 'Steady spark erosion and mild corner rounding. Safe for standard machining.',
  },
  {
    stage: 'Accelerated',
    range: '0.15 – 0.25 mm',
    rul: '1% – 40% RUL',
    color: '#f59e0b',
    meaning: 'Rapid tip shortening and flank taper. Schedule electrode redressing soon.',
  },
  {
    stage: 'Critical',
    range: '> 0.25 mm',
    rul: '0% RUL (Limit)',
    color: '#ef4444',
    meaning: 'Tolerance limit exceeded. Stop machining and replace electrode immediately.',
  },
];

export const OverviewTab: React.FC<OverviewTabProps> = ({ onNavigateTab }) => {
  return (
    <div>
      <Hero onNavigateTab={onNavigateTab} />

      {/* Systematic 4-Step Workflow */}
      <section className="py-12 px-6 sm:px-10 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <p className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1.5">
              HOW IT WORKS // 4-STEP WORKFLOW
            </p>
            <h2 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
              Systematic Tool Wear Analysis Pipeline
            </h2>
          </div>
          <span className="font-mono text-xs text-neutral-400">
            Click any step to open that workspace
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKFLOW_STEPS.map(({ step, tab, title, description, icon: Icon }) => (
            <button
              key={tab}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="text-left tech-card p-5 bg-[#09090b] border border-white/[0.12] hover:border-accent/60 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="step-badge">STEP {step}</span>
                  <div className="w-8 h-8 bg-white/[0.04] border border-white/[0.1] flex items-center justify-center text-accent group-hover:bg-accent/15 group-hover:border-accent/40 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="font-display font-medium text-white text-base mb-2 group-hover:text-accent transition-colors">
                  {title}
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {description}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-white/[0.08] flex items-center justify-between font-mono text-[11px] text-accent">
                <span>Open {title}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Plain-Language Wear Stage Reference Guide */}
      <section className="py-8 px-6 sm:px-10 max-w-7xl mx-auto">
        <div className="mb-6">
          <p className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1.5">
            CLASSIFICATION STANDARDS
          </p>
          <h2 className="font-display font-medium text-white text-2xl tracking-tight">
            Electrode Wear Stage Reference Guide
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WEAR_REGIMES.map((item) => (
            <div
              key={item.stage}
              className="tech-card p-5 bg-[#09090b] border border-white/[0.12] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-2"
                    style={{ color: item.color }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.stage}
                  </span>
                  <span className="font-mono text-[10px] text-neutral-400">{item.rul}</span>
                </div>
                <div className="font-mono text-base font-semibold text-white mb-2">
                  {item.range}
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">{item.meaning}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <MetricsGrid />
    </div>
  );
};
