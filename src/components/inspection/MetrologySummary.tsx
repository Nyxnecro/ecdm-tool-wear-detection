import React from 'react';
import { ArrowUpRight, Crosshair } from 'lucide-react';
import { MetricState, WorkspaceTab } from '@/types/analysis';

interface MetrologySummaryProps {
  metrics: MetricState;
  trainedImagesCount: number;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const MetrologySummary: React.FC<MetrologySummaryProps> = ({
  metrics,
  trainedImagesCount,
  onNavigateTab,
}) => {
  const geometryMetrics = [
    {
      label: 'Corner Rounding (rc)',
      value: `${metrics.cornerRoundingUm}`,
      unit: 'µm',
      hint: 'Fresh edge ~14 µm; higher = blunter tip',
      valueClass: 'text-[#60a5fa]',
    },
    {
      label: 'Flank Taper Angle (θ)',
      value: `${metrics.sideTaperDeg}°`,
      unit: '',
      hint: 'Side-wall conicity from secondary sparks',
      valueClass: 'text-[#f59e0b]',
    },
    {
      label: 'Volume Removed (ΔV)',
      value: `${metrics.wearVolumeMm3}`,
      unit: 'mm³',
      hint: 'Estimated electrode material ablated',
      valueClass: 'text-red-400',
    },
    {
      label: 'Surface Roughness (Ra)',
      value: metrics.roughnessIndex.toFixed(2),
      unit: 'µm',
      hint: 'Micro-crater texture variance',
      valueClass: 'text-white',
    },
    {
      label: 'Shape Solidity',
      value: metrics.solidity.toFixed(3),
      unit: 'ratio',
      hint: '1.000 = intact cylindrical profile',
      valueClass: 'text-white',
    },
    {
      label: 'Spark Pit Density',
      value: `${metrics.pittingCount}`,
      unit: 'pits/mm²',
      hint: 'Surface discharge crater count',
      valueClass: 'text-accent',
    },
  ];

  return (
    <div className="tech-card p-5 sm:p-6 border border-white/[0.145] bg-[#0a0a0a] mt-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="step-badge">Step 03</span>
          <Crosshair className="w-4 h-4 text-accent flex-shrink-0" />
          <div>
            <h3 className="font-display font-medium text-white text-base sm:text-lg leading-tight">
              Measured Wear Results &amp; Maintenance Verdict
            </h3>
            <p className="text-xs text-neutral-400">
              Detected Wear Mode: <span className="text-white font-medium">{metrics.detectedWearMode}</span>
            </p>
          </div>
        </div>

        <span
          className="v-chip py-1 px-3 text-xs font-mono font-semibold rounded-none border w-fit"
          style={{
            backgroundColor: `${metrics.color}15`,
            color: metrics.color,
            borderColor: `${metrics.color}40`,
          }}
        >
          <span className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: metrics.color }} />
          STAGE: {metrics.stage.toUpperCase()}
        </span>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-black/60 border border-white/[0.08]">
        <div>
          <span className="font-mono text-[10.5px] text-neutral-400 uppercase block">
            Tip Recession / Linear Wear (ΔL)
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white">
              {metrics.wearMm.toFixed(3)}
            </span>
            <span className="font-mono text-xs text-neutral-400">mm (Limit: 0.250 mm)</span>
          </div>
        </div>

        <div>
          <span className="font-mono text-[10.5px] text-neutral-400 uppercase block">
            Remaining Useful Life (RUL)
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="font-mono text-2xl sm:text-3xl font-semibold" style={{ color: metrics.color }}>
              {metrics.rulPct.toFixed(1)}%
            </span>
            <span className="font-mono text-xs text-neutral-400">usable life left</span>
          </div>
        </div>

        <div>
          <span className="font-mono text-[10.5px] text-neutral-400 uppercase block">
            Electrode Profile Area Loss
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-white">
              {metrics.areaLossPct.toFixed(1)}%
            </span>
            <span className="font-mono text-xs text-neutral-400">vs. ideal CAD</span>
          </div>
        </div>
      </div>

      {/* Detailed Geometry Measurements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
        {geometryMetrics.map((m) => (
          <div key={m.label} className="p-3.5 bg-black/60 border border-white/[0.08]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-neutral-300 font-medium">{m.label}</span>
              <div className="flex items-baseline gap-1">
                <span className={`text-lg font-semibold ${m.valueClass}`}>{m.value}</span>
                {m.unit && <span className="text-[10px] text-neutral-400">{m.unit}</span>}
              </div>
            </div>
            <p className="text-[10.5px] text-neutral-400 font-sans mt-1">{m.hint}</p>
          </div>
        ))}
      </div>

      {/* Wear Severity Spectrum */}
      <div className="p-3.5 bg-black/70 border border-white/[0.08] font-mono text-xs">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10.5px] text-neutral-300 uppercase tracking-wider">
            Wear Severity Scale ({metrics.wearMm.toFixed(3)} mm measured)
          </span>
          <span className="text-[11px] font-semibold" style={{ color: metrics.color }}>
            {metrics.stage.toUpperCase()} REGIME
          </span>
        </div>

        <div className="relative w-full h-3 bg-white/5 border border-white/10 flex overflow-hidden">
          <div className="h-full bg-[#4ade80]/40 border-r border-black/40" style={{ width: '20%' }} title="Fresh (0 - 0.05mm)" />
          <div className="h-full bg-[#52a8ff]/40 border-r border-black/40" style={{ width: '40%' }} title="Normal (0.05 - 0.15mm)" />
          <div className="h-full bg-[#f59e0b]/40 border-r border-black/40" style={{ width: '25%' }} title="Accelerated (0.15 - 0.25mm)" />
          <div className="h-full bg-[#ef4444]/50" style={{ width: '15%' }} title="Critical (>0.25mm)" />
          <div
            className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_8px_#ffffff] z-10 transition-all duration-300"
            style={{
              left: `${Math.min(99, Math.max(1, (metrics.wearMm / 0.3) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
          />
        </div>

        <div className="flex justify-between text-[9.5px] text-neutral-400 mt-1.5">
          <span>0.00 mm (Fresh)</span>
          <span>0.05 mm</span>
          <span>0.15 mm (Normal)</span>
          <span>0.25 mm (Critical Limit)</span>
          <span>0.30+ mm</span>
        </div>
      </div>

      {/* Recommended Action */}
      <div
        className="p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
        style={{
          backgroundColor: `${metrics.color}12`,
          borderColor: `${metrics.color}35`,
          color: metrics.color,
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: metrics.color }} />
          <span className="font-semibold tracking-wide">
            RECOMMENDATION: {metrics.actionText}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('calibration')}
            className="px-3 py-1.5 text-[11px] uppercase tracking-wider font-mono border border-white/20 bg-black/60 text-white hover:border-white/40 transition-colors"
          >
            Calibrate ML ({trainedImagesCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('report')}
            className="btn-square text-xs py-1.5 px-3 uppercase tracking-wider font-mono bg-white text-black hover:bg-neutral-200"
          >
            <span>Open Lab Report</span>
            <ArrowUpRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};
