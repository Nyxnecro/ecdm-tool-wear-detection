import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, RefreshCw, Wrench } from 'lucide-react';
import {
  ActiveAnalysisBundle,
  MaintenancePlanItem,
  ProcessParams,
  RulPredictionResult,
  ToolPassport,
} from '@/types/analysis';
import { ecdmApi } from '@/services/api';
import { getWearColor } from '@/utils/wearPhysics';

interface RulAndMaintenanceTabProps {
  bundle: ActiveAnalysisBundle;
  tools: ToolPassport[];
  maintenanceItems: MaintenancePlanItem[];
  onBundleChange: (next: ActiveAnalysisBundle) => void;
  onInspectToolPassport: (toolId: string) => void;
}

export const RulAndMaintenanceTab: React.FC<RulAndMaintenanceTabProps> = ({
  bundle,
  tools,
  maintenanceItems,
  onBundleChange,
  onInspectToolPassport,
}) => {
  const [selectedToolId, setSelectedToolId] = useState<string>(bundle.toolId);
  const [currentWearMm, setCurrentWearMm] = useState<number>(
    bundle.rul?.current_wear_mm ?? bundle.vision?.effective_wear_mm ?? bundle.vision?.tip_recession_mm ?? 0
  );
  const [wearLimitMm, setWearLimitMm] = useState<number>(0.25);
  const [params, setParams] = useState<ProcessParams>(bundle.params);
  const [initialDiameterMm, setInitialDiameterMm] = useState<number>(bundle.knownDiameterMm);
  const [rulResult, setRulResult] = useState<RulPredictionResult | null>(bundle.rul);
  const [isComputing, setIsComputing] = useState<boolean>(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  useEffect(() => {
    const syncedWear =
      bundle.rul?.current_wear_mm ?? bundle.vision?.effective_wear_mm ?? bundle.vision?.tip_recession_mm;
    if (syncedWear !== undefined) {
      setCurrentWearMm(syncedWear);
    }
    setParams(bundle.params);
    setSelectedToolId(bundle.toolId);
    setInitialDiameterMm(bundle.knownDiameterMm);
    if (bundle.rul) setRulResult(bundle.rul);
  }, [bundle]);

  const computeRul = async () => {
    setIsComputing(true);
    try {
      const res = await ecdmApi.predictRul({
        toolId: selectedToolId,
        currentWearMm,
        params,
        wearLimitMm,
      });
      setRulResult(res);
      onBundleChange({
        ...bundle,
        toolId: selectedToolId,
        params,
        knownDiameterMm: initialDiameterMm,
        rul: res,
      });
    } finally {
      setIsComputing(false);
    }
  };

  useEffect(() => {
    if (!rulResult) {
      void computeRul();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPlan = maintenanceItems.filter(
    (item) => priorityFilter === 'All' || item.priority === priorityFilter
  );

  const priorityBadgeClass = (p: string) => {
    switch (p) {
      case 'Critical':
        return 'border-red-500/45 bg-red-500/15 text-red-400';
      case 'High':
        return 'border-amber-500/45 bg-amber-500/15 text-amber-300';
      case 'Medium':
        return 'border-accent/45 bg-accent/15 text-accent';
      default:
        return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400';
    }
  };

  return (
    <section className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Header */}
      <div>
        <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
          REMAINING USEFUL LIFE &amp; MAINTENANCE DECISIONS
        </div>
        <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
          RUL Prediction &amp; Predictive Maintenance Planner
        </h1>
      </div>

      {/* MODULE D: DEDICATED RUL PREDICTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs (5 cols) */}
        <div className="lg:col-span-5 tech-card p-5 bg-[#0a0a0a] border border-white/[0.145] space-y-4 font-mono text-xs">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
            <Clock className="w-4 h-4 text-accent" />
            <div>
              <h2 className="font-display font-medium text-white text-base">RUL Prediction Inputs</h2>
              <p className="text-[11px] font-sans text-neutral-400">
                Uses tool experimental history when &ge;3 runs exist, otherwise baseline rate model
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Tool ID</label>
              <input
                list="rul-tools-list"
                value={selectedToolId}
                onChange={(e) => setSelectedToolId(e.target.value)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
              <datalist id="rul-tools-list">
                {tools.map((t) => (
                  <option key={t.tool_id} value={t.tool_id} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Measured Wear (mm)</label>
              <input
                type="number"
                step="0.005"
                min="0"
                max="0.6"
                value={currentWearMm}
                onChange={(e) => setCurrentWearMm(Number(e.target.value) || 0)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Wear Limit (mm)</label>
              <input
                type="number"
                step="0.01"
                min="0.05"
                max="1.0"
                value={wearLimitMm}
                onChange={(e) => setWearLimitMm(Number(e.target.value) || 0.25)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Machining Time (min)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={params.machiningTime}
                onChange={(e) => setParams({ ...params, machiningTime: Number(e.target.value) || 0 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Initial Diameter (mm)</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={initialDiameterMm}
                onChange={(e) => setInitialDiameterMm(Number(e.target.value) || 0.5)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Voltage (V)</label>
              <input
                type="number"
                min="10"
                max="120"
                value={params.voltage}
                onChange={(e) => setParams({ ...params, voltage: Number(e.target.value) || 55 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Duty Cycle (%)</label>
              <input
                type="number"
                min="10"
                max="95"
                value={Math.round(params.dutyCycle * 100)}
                onChange={(e) => setParams({ ...params, dutyCycle: (Number(e.target.value) || 50) / 100 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Pulse-On (µs)</label>
              <input
                type="number"
                min="5"
                max="200"
                value={params.pulseOn}
                onChange={(e) => setParams({ ...params, pulseOn: Number(e.target.value) || 50 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Electrolyte (wt%)</label>
              <input
                type="number"
                min="5"
                max="40"
                value={params.electrolyte}
                onChange={(e) => setParams({ ...params, electrolyte: Number(e.target.value) || 20 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div className="col-span-2">
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Feed Rate (µm/s)</label>
              <input
                type="number"
                min="1"
                max="50"
                step="0.5"
                value={params.feedRate}
                onChange={(e) => setParams({ ...params, feedRate: Number(e.target.value) || 10 })}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isComputing}
            onClick={computeRul}
            className="w-full btn-square py-2.5 px-4 uppercase tracking-wider justify-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isComputing ? 'animate-spin' : ''}`} />
            <span>{isComputing ? 'Calculating RUL...' : 'Estimate Remaining Useful Life'}</span>
          </button>
        </div>

        {/* Outputs & Curve (7 cols) */}
        <div className="lg:col-span-7 tech-card p-5 bg-[#0a0a0a] border border-white/[0.145] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h2 className="font-display font-medium text-white text-base sm:text-lg">
                RUL Forecast &amp; Wear Progression
              </h2>
              <p className="text-[11px] text-neutral-400">
                Method:{' '}
                <span className="text-white font-mono">
                  {rulResult?.rul_method === 'experimental-regression'
                    ? 'Experimental History Regression'
                    : 'Indicative Baseline Estimator'}
                </span>
              </p>
            </div>
            {rulResult && (
              <span
                className={`px-2.5 py-1 font-mono text-[10px] uppercase border ${
                  rulResult.is_indicative
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                }`}
              >
                {rulResult.is_indicative ? 'INDICATIVE ESTIMATE' : 'HISTORY-FITTED ESTIMATE'}
              </span>
            )}
          </div>

          {rulResult && (
            <>
              {rulResult.is_indicative && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-200 font-mono text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
                  <span>{rulResult.disclaimer}</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                <div className="p-3.5 bg-black/60 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Remaining Time</span>
                  <span className="text-xl font-semibold text-white mt-1 block">
                    {rulResult.estimated_remaining_min} min
                  </span>
                </div>
                <div className="p-3.5 bg-black/60 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Remaining Life %</span>
                  <span
                    className="text-xl font-semibold mt-1 block"
                    style={{ color: getWearColor(rulResult.wear_category) }}
                  >
                    {rulResult.rul_percentage}%
                  </span>
                </div>
                <div className="p-3.5 bg-black/60 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Cycles Left</span>
                  <span className="text-xl font-semibold text-accent mt-1 block">
                    {rulResult.estimated_remaining_cycles}
                  </span>
                </div>
                <div className="p-3.5 bg-black/60 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Wear Rate</span>
                  <span className="text-sm font-semibold text-white mt-1.5 block">
                    {rulResult.wear_rate_mm_per_min} mm/min
                  </span>
                </div>
              </div>

              {/* Expected Wear Progression Chart */}
              <div className="bg-[#050507] p-4 border border-white/[0.1]">
                <div className="flex justify-between items-center font-mono text-[11px] text-neutral-400 mb-2">
                  <span className="text-white font-medium">Expected Wear Trajectory</span>
                  <span className="text-red-400">Limit: {rulResult.wear_limit_mm.toFixed(3)} mm</span>
                </div>
                <div className="w-full overflow-x-auto">
                  <svg viewBox="0 0 560 210" className="w-full h-52 min-w-[440px] select-none">
                    <line x1="48" y1="175" x2="530" y2="175" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                    <line x1="48" y1="20" x2="48" y2="175" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                    {(() => {
                      const dotWear = rulResult.current_wear_mm;
                      const maxT = rulResult.wear_progression[rulResult.wear_progression.length - 1]?.time_min || 60;
                      const maxCurveW = rulResult.wear_progression.reduce((m, pt) => Math.max(m, pt.wear_mm), dotWear);
                      const maxW = Math.max(rulResult.wear_limit_mm * 1.35, maxCurveW * 1.1, 0.3);
                      const yLimit = 175 - (rulResult.wear_limit_mm / maxW) * 145;
                      const poly = rulResult.wear_progression
                        .map((pt) => {
                          const x = 48 + (pt.time_min / maxT) * 482;
                          const y = 175 - (pt.wear_mm / maxW) * 145;
                          return `${x},${y}`;
                        })
                        .join(' ');
                      const curX = Math.min(530, Math.max(48, 48 + (params.machiningTime / maxT) * 482));
                      const curY = 175 - (Math.min(maxW, dotWear) / maxW) * 145;

                      return (
                        <>
                          <line x1="48" y1={yLimit} x2="530" y2={yLimit} stroke="#ef4444" strokeDasharray="5,4" strokeWidth="1.2" />
                          <text x="533" y={yLimit + 3} fill="#ef4444" fontSize="8.5" fontFamily="monospace">Limit</text>
                          <polyline fill="none" stroke="#52a8ff" strokeWidth="2.2" points={poly} />
                          <circle cx={curX} cy={curY} r="5.5" fill={getWearColor(rulResult.wear_category)} stroke="#fff" strokeWidth="1.5">
                            <title>{`Current: ${dotWear.toFixed(3)} mm @ ${params.machiningTime} min`}</title>
                          </circle>
                          <text x="8" y="178" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">0.00</text>
                          <text x="8" y="26" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">{maxW.toFixed(2)}</text>
                          <text x="48" y="194" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">0 min</text>
                          <text x="488" y="194" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">{maxT.toFixed(0)} min</text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* Action Banner */}
              <div className="p-4 bg-black/70 border border-white/[0.12] font-mono text-xs space-y-1">
                <div className="text-[10px] text-neutral-400 uppercase">
                  Recommended Action ({rulResult.maintenance_priority} Priority)
                </div>
                <div className="text-sm font-semibold text-white">{rulResult.maintenance_action}</div>
                <p className="text-xs text-neutral-300 font-sans">{rulResult.maintenance_reason}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODULE G: PREDICTIVE MAINTENANCE PLANNER */}
      <div className="tech-card p-6 bg-[#0a0a0a] border border-white/[0.145] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-4 h-4 text-accent" />
            <div>
              <h2 className="font-display font-medium text-white text-lg">
                Predictive Maintenance Planner
              </h2>
              <p className="text-xs text-neutral-400">
                Prioritized maintenance queue across all tracked tools based on latest measured wear and RUL
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {['All', 'Critical', 'High', 'Medium', 'Low'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setPriorityFilter(lvl)}
                className={`px-2.5 py-1 border ${
                  priorityFilter === lvl
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-black border-white/15 text-neutral-400 hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {filteredPlan.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs text-neutral-500">
            No maintenance items match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.1] text-neutral-400 text-[10px] uppercase">
                  <th className="py-2.5 pr-3">Tool ID</th>
                  <th className="py-2.5 pr-3">Condition</th>
                  <th className="py-2.5 pr-3">Measured Wear</th>
                  <th className="py-2.5 pr-3">Est. Remaining Life</th>
                  <th className="py-2.5 pr-3">Priority</th>
                  <th className="py-2.5 pr-3">Recommendation &amp; Reason</th>
                  <th className="py-2.5 text-right">Passport</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlan.map((item) => (
                  <tr key={item.tool_id} className="border-b border-white/[0.06] align-top hover:bg-white/[0.02]">
                    <td className="py-3 pr-3 text-white font-semibold whitespace-nowrap">
                      {item.tool_id}
                      <div className="text-[10px] text-neutral-400 font-normal">{item.material}</div>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="font-semibold" style={{ color: getWearColor(item.condition) }}>
                        {item.condition}
                      </span>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap text-white">
                      {item.measured_wear_mm.toFixed(3)} mm
                      <div className="text-[10px] text-neutral-400">{item.wear_percentage.toFixed(1)}% of limit</div>
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap text-neutral-200">
                      {item.rul_remaining_min !== null && item.rul_remaining_min !== undefined
                        ? `${item.rul_remaining_min} min (${item.rul_percentage}%)`
                        : '--'}
                      {item.is_indicative_rul && (
                        <div className="text-[9.5px] text-amber-300">Indicative estimate</div>
                      )}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 text-[10px] uppercase border ${priorityBadgeClass(item.priority)}`}>
                        {item.condition === 'Critical Wear' && (item.wear_percentage >= 130 || item.measured_wear_mm >= 0.325)
                          ? 'Damaged / Replace Now'
                          : item.priority}
                      </span>
                    </td>
                    <td className="py-3 pr-4 max-w-sm">
                      {item.condition === 'Critical Wear' && (item.wear_percentage >= 130 || item.measured_wear_mm >= 0.325) && (
                        <div className="text-[11px] font-mono text-[#ef4444] mb-0.5">
                          Damaged / Almost Unusable — Replace Now
                        </div>
                      )}
                      <div className="text-white font-semibold">{item.recommendation}</div>
                      <p className="text-[11px] font-sans text-neutral-400 mt-0.5 leading-snug">{item.reason}</p>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectToolPassport(item.tool_id)}
                        className="px-2.5 py-1 text-[10px] uppercase border border-white/15 hover:border-accent text-accent"
                      >
                        View Passport
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
