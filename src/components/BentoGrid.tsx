import React from 'react';
import { ShieldCheck, Layers, FileCode } from 'lucide-react';

interface RegressionRow {
  endpoint: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  dotColor: string;
  change: string;
  changeColor: string;
}

const WEAR_ROWS: RegressionRow[] = [
  {
    endpoint: 'pin-01/fresh-cylinder',
    status: 'PASS',
    dotColor: 'bg-[#62c073]',
    change: '+0.004 mm',
    changeColor: 'text-[#62c073]',
  },
  {
    endpoint: 'pin-02/micro-chamfer',
    status: 'PASS',
    dotColor: 'bg-[#62c073]',
    change: '+0.038 mm',
    changeColor: 'text-[#62c073]',
  },
  {
    endpoint: 'pin-03/steady-roughness',
    status: 'PASS',
    dotColor: 'bg-[#62c073]',
    change: '+0.082 mm',
    changeColor: 'text-[#62c073]',
  },
  {
    endpoint: 'pin-04/spark-pitting',
    status: 'WARN',
    dotColor: 'bg-[#f59e0b]',
    change: '+0.194 mm',
    changeColor: 'text-[#f59e0b]',
  },
  {
    endpoint: 'pin-05/tip-fracture',
    status: 'FAIL',
    dotColor: 'bg-[#ef4444]',
    change: '+0.284 mm',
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
    type: 'GasFilmInstabilityArcing',
    count: '1,247',
    percentage: '48%',
    barColor: 'bg-[#ef4444]',
  },
  {
    type: 'SecondarySparkOverheating',
    count: '892',
    percentage: '34%',
    barColor: 'bg-[#f59e0b]',
  },
  {
    type: 'TipElectrodeThermalFatigue',
    count: '456',
    percentage: '18%',
    barColor: 'bg-accent',
  },
  {
    type: 'DebrisBridgingShortCircuit',
    count: '123',
    percentage: '5%',
    barColor: 'bg-[#62c073]',
  },
];

const DIFF_LINES = [
  { type: 'unchanged', text: 'process_name: ecdm_micro_hole_drilling' },
  { type: 'added', text: 'voltage_applied: 78.0 V  # EXCEEDS 60V CEILING' },
  { type: 'added', text: 'duty_cycle: 0.75  # ABNORMAL HEAT ENTRAPMENT' },
  { type: 'unchanged', text: 'electrolyte: NaOH_20wt_percent' },
  { type: 'modified', text: 'z_feed_rate: 18.5 um/s  # CRITICAL TOOL FORCE' },
  { type: 'modified', text: 'pulse_on_time: 85 us  # SEVERE PITTING' },
  { type: 'unchanged', text: 'tool_material: tungsten_carbide_wc' },
  { type: 'added', text: 'alarm_flag: wear_rate_tripled_critical' },
];

export default function BentoGrid() {
  return (
    <section id="models" className="py-20 px-6 sm:px-14 max-w-7xl mx-auto w-full">
      {/* Section label */}
      <div className="font-mono text-xs text-neutral-400 uppercase tracking-widest mb-2.5">
        FAILURE PREVENTION &amp; ANOMALY DETECTION
      </div>

      {/* Section headline */}
      <h2 className="headline-fluid text-white mb-3 max-w-3xl">
        Stop machining before tool or workpiece damage happens
      </h2>
      <p className="text-neutral-400 text-xs sm:text-sm max-w-2xl font-mono mb-12 leading-relaxed">
        Detect abnormal spark arcing, electrode tip wear, and bad parameter settings before they damage the workpiece.
      </p>

      {/* 3-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* CARD 1: Tool Wear Stage Transition Matrix */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                Tool Wear Stages
              </h3>
            </div>
            <p className="text-sm text-neutral-400 font-mono mb-6">
              Track tip loss across tool life stages
            </p>

            <div className="space-y-1">
              {WEAR_ROWS.map((row, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between py-2.5 border-b border-white/[0.06] last:border-0"
                >
                  <span className="font-mono text-xs text-white/80 truncate max-w-[130px]">
                    {row.endpoint}
                  </span>

                  <span className="v-chip py-0.5 px-2 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full mr-1 ${row.dotColor}`} />
                    {row.status}
                  </span>

                  <span className={`font-mono text-xs ${row.changeColor} font-medium`}>
                    {row.change}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-between font-mono text-[10px] text-muted">
            <span>MODEL: XGBOOST REGRESSOR</span>
            <span className="text-success">TOLERANCE: ±0.018mm</span>
          </div>
        </div>

        {/* CARD 2: Failure Mode Clustering */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                Discharge Anomaly Clusters
              </h3>
            </div>
            <p className="text-sm text-muted font-mono mb-6">
              Auto-grouped by high-frequency spark signature
            </p>

            <div className="space-y-4">
              {FAILURE_ROWS.map((row, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-1.5 font-mono text-xs">
                    <span className="text-muted truncate max-w-[200px]">{row.type}</span>
                    <span className="text-white font-medium">{row.count}</span>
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
            <span>TOTAL ANALYZED: 2,718 PULSES</span>
            <span className="text-accent">CONFIDENCE: 98.4%</span>
          </div>
        </div>

        {/* CARD 3: Recipe Drift & Code-Diff View */}
        <div className="tech-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileCode className="w-4 h-4 text-accent" />
              <h3 className="font-display text-lg font-medium text-white">
                Recipe Replay &amp; Drift
              </h3>
            </div>
            <p className="text-sm text-muted font-mono mb-6">
              Compare baseline vs. damaging generator settings
            </p>

            <div className="bg-black/60 rounded-lg p-3.5 font-mono text-[11px] leading-5 border border-white/[0.06] overflow-x-auto">
              {DIFF_LINES.map((line, index) => {
                if (line.type === 'added') {
                  return (
                    <div
                      key={index}
                      className="border-l-2 border-[#ef4444] pl-2.5 text-[#ef4444]/90 whitespace-nowrap"
                    >
                      + {line.text}
                    </div>
                  );
                }
                if (line.type === 'modified') {
                  return (
                    <div
                      key={index}
                      className="border-l-2 border-accent pl-2.5 text-accent/90 whitespace-nowrap"
                    >
                      ~ {line.text}
                    </div>
                  );
                }
                return (
                  <div key={index} className="pl-3.5 text-white/40 whitespace-nowrap">
                    {line.text}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/[0.06] flex justify-between font-mono text-[10px] text-muted">
            <span>BASELINE: RECIPE_V2.YAML</span>
            <span className="text-[#ef4444]">SEVERITY: DRIFT DETECTED</span>
          </div>
        </div>

      </div>
    </section>
  );
}
