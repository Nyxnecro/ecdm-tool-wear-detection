import React, { useMemo } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { ProcessParams } from '@/types/analysis';
import { predictProcessWear } from '@/utils/wearPhysics';

interface ParameterSimulatorProps {
  params: ProcessParams;
  onChange: (next: ProcessParams) => void;
  onReset: () => void;
}

export const DEFAULT_PROCESS_PARAMS: ProcessParams = {
  voltage: 55,
  dutyCycle: 0.5,
  pulseOn: 50,
  electrolyte: 20,
  feedRate: 10,
  machiningTime: 25,
};

interface SliderConfig {
  key: keyof ProcessParams;
  label: string;
  safeHint: string;
  min: number;
  max: number;
  step: number;
  formatValue: (val: number) => string;
}

const SLIDER_CONFIGS: SliderConfig[] = [
  {
    key: 'voltage',
    label: 'Applied Voltage',
    safeHint: 'Optimal: 45–60 V',
    min: 30,
    max: 80,
    step: 1,
    formatValue: (v) => `${v} V`,
  },
  {
    key: 'dutyCycle',
    label: 'Duty Cycle',
    safeHint: 'Optimal: 40–60%',
    min: 0.3,
    max: 0.8,
    step: 0.05,
    formatValue: (v) => `${Math.round(v * 100)}%`,
  },
  {
    key: 'pulseOn',
    label: 'Pulse-On Time',
    safeHint: 'Optimal: 20–70 µs',
    min: 10,
    max: 100,
    step: 5,
    formatValue: (v) => `${v} µs`,
  },
  {
    key: 'electrolyte',
    label: 'Electrolyte (NaOH)',
    safeHint: 'Optimal: 15–25 wt%',
    min: 10,
    max: 30,
    step: 1,
    formatValue: (v) => `${v} wt%`,
  },
  {
    key: 'feedRate',
    label: 'Z-Axis Feed Rate',
    safeHint: 'Optimal: 5–15 µm/s',
    min: 5,
    max: 20,
    step: 0.5,
    formatValue: (v) => `${v} µm/s`,
  },
  {
    key: 'machiningTime',
    label: 'Machining Duration',
    safeHint: 'Window: 1–60 min',
    min: 1,
    max: 60,
    step: 1,
    formatValue: (v) => `${v} min`,
  },
];

export const ParameterSimulator: React.FC<ParameterSimulatorProps> = ({
  params,
  onChange,
  onReset,
}) => {
  const forecast = useMemo(
    () => predictProcessWear(params.machiningTime, params.voltage, params.dutyCycle),
    [params.machiningTime, params.voltage, params.dutyCycle]
  );

  return (
    <div className="tech-card p-5 border border-white/[0.145] bg-[#0a0a0a] h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5 mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-accent" />
            <div>
              <h3 className="font-display font-medium text-white text-base leading-tight">
                Machining Parameters
              </h3>
              <p className="text-[11px] text-neutral-400">
                Adjust settings to simulate wear &amp; populate report
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="px-2 py-1 font-mono text-[10px] uppercase border border-white/15 bg-black/40 text-neutral-300 hover:text-white hover:border-white/30 transition-colors flex items-center gap-1"
            title="Reset parameters to nominal defaults"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="space-y-3 font-mono text-xs">
          {SLIDER_CONFIGS.map((cfg) => {
            const value = params[cfg.key];
            return (
              <div key={cfg.key} className="p-3 bg-black/45 border border-white/[0.06]">
                <div className="flex justify-between items-baseline mb-1.5">
                  <span className="text-neutral-200 text-[11px] font-medium">{cfg.label}</span>
                  <span className="text-white font-semibold">{cfg.formatValue(value)}</span>
                </div>
                <input
                  type="range"
                  min={cfg.min}
                  max={cfg.max}
                  step={cfg.step}
                  value={value}
                  onChange={(e) => onChange({ ...params, [cfg.key]: Number(e.target.value) })}
                  className="w-full h-1.5 bg-white/10 rounded appearance-none cursor-pointer accent-[#52a8ff]"
                />
                <div className="flex justify-between text-[9.5px] text-neutral-400 mt-1">
                  <span>{cfg.safeHint}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Physics Forecast from Parameters */}
      <div className="mt-4 p-3.5 bg-black/70 border border-white/[0.1] font-mono text-xs space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
            Estimated Wear (From Settings)
          </span>
          <span className="text-[10px] font-semibold uppercase" style={{ color: forecast.color }}>
            {forecast.stage}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-base font-semibold text-white">
            {forecast.predictedWearMm.toFixed(3)} mm
          </span>
          <span className="text-xs" style={{ color: forecast.color }}>
            {forecast.rulPct}% RUL
          </span>
        </div>
        <p className="text-[10.5px] text-neutral-400 leading-relaxed">{forecast.summaryText}</p>
      </div>
    </div>
  );
};
