import React from 'react';
import { FileCode, Layers, ShieldCheck } from 'lucide-react';

interface WearStageRow {
  label: string;
  status: 'SAFE' | 'WARN' | 'STOP';
  dotColor: string;
  wearDelta: string;
  changeColor: string;
}

const WEAR_ROWS: WearStageRow[] = [
  {
    label: 'Stage 1 · Fresh Cylinder',
    status: 'SAFE',
    dotColor: 'bg-[#62c073]',
    wearDelta: '0.004 mm',
    changeColor: 'text-[#62c073]',
  },
  {
    label: 'Stage 2 · Micro-Chamfer',
    status: 'SAFE',
    dotColor: 'bg-[#62c073]',
    wearDelta: '0.038 mm',
    changeColor: 'text-[#62c073]',
  },
  {
    label: 'Stage 3 · Steady Roughness',
    status: 'SAFE',
    dotColor: 'bg-[#52a8ff]',
    wearDelta: '0.082 mm',
    changeColor: 'text-[#52a8ff]',
  },
  {
    label: 'Stage 4 · Spark Pitting',
    status: 'WARN',
    dotColor: 'bg-[#f59e0b]',
    wearDelta: '0.194 mm',
    changeColor: 'text-[#f59e0b]',
  },
  {
    label: 'Stage 5 · Tip Fracture',
    status: 'STOP',
    dotColor: 'bg-[#ef4444]',
    wearDelta: '0.284 mm',
    changeColor: 'text-[#ef4444]',
  },
];

interface FailureRow {
  type: string;
  count: string;
  percentage: string;
  barColor: string;
}

const FAILURE_ROWS: FailureRow[] = [
  {
    type: 'Gas Film Instability & Arcing',
    count: '1,247',
    percentage: '48%',
    barColor: 'bg-[#ef4444]',
  },
  {
    type: 'Secondary Side-Wall Overheating',
    count: '892',
    percentage: '34%',
    barColor: 'bg-[#f59e0b]',
  },
  {
    type: 'Electrode Tip Thermal Fatigue',
    count: '456',
    percentage: '18%',
    barColor: 'bg-accent',
  },
  {
    type: 'Debris Bridging Short-Circuit',
    count: '123',
    percentage: '5%',
    barColor: 'bg-[#62c073]',
  },
];

const SETTING_DIFFS = [
  { type: 'safe', text: 'Process: ECDM Micro-Hole Drilling (WC-Co)' },
  { type: 'danger', text: 'Voltage: 78.0 V  (Exceeds 60V safe ceiling)' },
  { type: 'danger', text: 'Duty Cycle: 75%  (Excessive heat buildup)' },
  { type: 'safe', text: 'Electrolyte: NaOH 20 wt% (Nominal)' },
  { type: 'warn', text: 'Feed Rate: 18.5 µm/s  (High tip contact force)' },
  { type: 'warn', text: 'Pulse-On: 85 µs  (Severe crater pitting)' },
  { type: 'danger', text: 'Result: Wear rate tripled -> Replace electrode' },
];

export default function BentoGrid() {
  return (
    <section id="models" className="py-6 px-6 sm:px-10 max-w-7xl mx-auto w-full">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CARD 1: Wear Stage Reference */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                1. Wear Stage Progression
              </h3>
            </div>
            <p className="text-xs text-neutral-400 mb-5">
              Typical linear tip loss measured across five tool wear milestones
            </p>

            <div className="space-y-1">
              {WEAR_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2.5 border-b border-white/[0.06] last:border-0"
                >
                  <span className="font-mono text-xs text-white/85 truncate max-w-[165px]">
                    {row.label}
                  </span>

                  <span className="v-chip py-0.5 px-2 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full mr-1 ${row.dotColor}`} />
                    {row.status}
                  </span>

                  <span className={`font-mono text-xs ${row.changeColor} font-medium`}>
                    {row.wearDelta}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-between font-mono text-[10px] text-muted">
            <span>CRITICAL LIMIT: 0.250 mm</span>
            <span className="text-success">ERROR: ±0.018 mm</span>
          </div>
        </div>

        {/* CARD 2: Primary Causes of Tool Wear */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Layers className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                2. Primary Wear &amp; Failure Causes
              </h3>
            </div>
            <p className="text-xs text-neutral-400 mb-5">
              Distribution of discharge anomalies across 2,718 recorded spark pulses
            </p>

            <div className="space-y-4">
              {FAILURE_ROWS.map((row) => (
                <div key={row.type}>
                  <div className="flex justify-between mb-1.5 font-mono text-xs">
                    <span className="text-neutral-300 truncate max-w-[215px]">{row.type}</span>
                    <span className="text-white font-medium">{row.percentage}</span>
                  </div>
                  <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.barColor}`}
                      style={{ width: row.percentage }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-between font-mono text-[10px] text-muted">
            <span>2,718 PULSES ANALYZED</span>
            <span className="text-accent">DETECTION CONFIDENCE: 98.4%</span>
          </div>
        </div>

        {/* CARD 3: Safe vs High-Wear Parameter Comparison */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <FileCode className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                3. Parameter Drift Alerts
              </h3>
            </div>
            <p className="text-xs text-neutral-400 mb-5">
              Example comparison showing which parameter shifts trigger rapid electrode wear
            </p>

            <div className="bg-black/60 p-3.5 font-mono text-[11px] leading-6 border border-white/[0.06] overflow-x-auto space-y-1">
              {SETTING_DIFFS.map((line, index) => {
                if (line.type === 'danger') {
                  return (
                    <div
                      key={index}
                      className="border-l-2 border-[#ef4444] pl-2.5 text-[#ef4444]/95 whitespace-nowrap"
                    >
                      ! {line.text}
                    </div>
                  );
                }
                if (line.type === 'warn') {
                  return (
                    <div
                      key={index}
                      className="border-l-2 border-accent pl-2.5 text-accent/95 whitespace-nowrap"
                    >
                      ~ {line.text}
                    </div>
                  );
                }
                return (
                  <div key={index} className="pl-3 text-neutral-400 whitespace-nowrap">
                    ✓ {line.text}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-between font-mono text-[10px] text-muted">
            <span>BASELINE: SAFE RECIPE</span>
            <span className="text-[#ef4444]">STATUS: OVERLOAD DETECTED</span>
          </div>
        </div>
      </div>
    </section>
  );
}
