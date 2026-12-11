import React, { useMemo, useState } from 'react';
import { BarChart3, Cpu, Download, RefreshCw, RotateCcw } from 'lucide-react';
import {
  BackendModelStatus,
  ExperimentRecord,
  WearCategory,
} from '@/types/analysis';
import { ecdmApi } from '@/services/api';
import { getWearColor } from '@/utils/wearPhysics';

interface AnalyticsTabProps {
  experiments: ExperimentRecord[];
  backendConnected: boolean;
  modelStatus: BackendModelStatus | null;
  onModelStatusChange: (status: BackendModelStatus) => void;
}

type ChartKey =
  | 'wear-vs-time'
  | 'wear-pct-vs-time'
  | 'voltage-vs-wear'
  | 'exp-comparison'
  | 'condition-dist'
  | 'actual-vs-predicted';

const CHART_TABS: { id: ChartKey; label: string }[] = [
  { id: 'wear-vs-time', label: '1. Wear vs Time' },
  { id: 'wear-pct-vs-time', label: '2. Wear % vs Duration' },
  { id: 'voltage-vs-wear', label: '3. Voltage vs Wear' },
  { id: 'exp-comparison', label: '4. Experiment Comparison' },
  { id: 'condition-dist', label: '5. Condition Distribution' },
  { id: 'actual-vs-predicted', label: '6. Actual vs Predicted' },
];

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  experiments,
  backendConnected,
  modelStatus,
  onModelStatusChange,
}) => {
  const [activeChart, setActiveChart] = useState<ChartKey>('wear-vs-time');
  const [hoveredTip, setHoveredTip] = useState<string | null>(null);
  const [mlMessage, setMlMessage] = useState<string | null>(null);
  const [isTraining, setIsTraining] = useState(false);

  const sortedByTime = useMemo(
    () => [...experiments].sort((a, b) => a.machining_duration_min - b.machining_duration_min),
    [experiments]
  );

  const sortedByVoltage = useMemo(
    () => [...experiments].sort((a, b) => a.voltage_v - b.voltage_v),
    [experiments]
  );

  const predictedPairs = useMemo(
    () => experiments.filter((e) => e.predicted_wear_mm !== null && e.predicted_wear_mm !== undefined),
    [experiments]
  );

  const distCounts = useMemo(() => {
    const counts: Record<WearCategory, number> = {
      Fresh: 0,
      'Normal Wear': 0,
      'Moderate Wear': 0,
      'Critical Wear': 0,
    };
    for (const e of experiments) {
      if (e.ai_classification in counts) counts[e.ai_classification]++;
    }
    return counts;
  }, [experiments]);

  const exportCsv = () => {
    const header = [
      'experiment_id',
      'tool_id',
      'experiment_date',
      'machining_duration_min',
      'voltage_v',
      'duty_cycle',
      'tip_recession_mm',
      'wear_percentage',
      'predicted_wear_mm',
      'ai_classification',
      'is_sample',
    ].join(',');
    const rows = experiments.map((e) =>
      [
        e.experiment_id,
        e.tool_id,
        e.experiment_date,
        e.machining_duration_min,
        e.voltage_v,
        e.duty_cycle,
        e.tip_recession_mm,
        e.wear_percentage,
        e.predicted_wear_mm ?? '',
        `"${e.ai_classification}"`,
        e.is_sample,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ECDM_Wear_Analytics_Data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTrainPrototype = async () => {
    setIsTraining(true);
    setMlMessage(null);
    try {
      const st = await ecdmApi.trainPrototypeCsv();
      onModelStatusChange(st);
      setMlMessage('Trained prototype XGBoost & Random Forest models on ecdm_filtered.csv (80/20 holdout).');
    } catch (err: any) {
      setMlMessage(err?.message || 'Prototype training failed.');
    } finally {
      setIsTraining(false);
    }
  };

  const handleTrainExperiments = async () => {
    setIsTraining(true);
    setMlMessage(null);
    try {
      const st = await ecdmApi.trainOnExperiments();
      onModelStatusChange(st);
      setMlMessage('Trained models on real saved experimental records.');
    } catch (err: any) {
      setMlMessage(err?.message || 'Real experiment training failed.');
    } finally {
      setIsTraining(false);
    }
  };

  const handleResetMl = async () => {
    try {
      const st = await ecdmApi.resetModel();
      onModelStatusChange(st);
      setMlMessage('Model reset to untrained baseline.');
    } catch {
      setMlMessage('Unable to reset backend model.');
    }
  };

  return (
    <section className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            EXPERIMENTAL DATA &amp; ML BENCHMARK ANALYTICS
          </div>
          <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Interactive Tool Wear Analytics
          </h1>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={experiments.length === 0}
          className="btn-ghost text-xs py-2 px-3.5 font-mono uppercase tracking-wider w-fit"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Analytics CSV</span>
        </button>
      </div>

      {/* Data Origin Banner */}
      <div className="px-4 py-2 bg-[#09090b] border border-white/[0.1] font-mono text-[11px] text-neutral-300 flex flex-wrap justify-between gap-2">
        <span>
          Dataset Scope:{' '}
          <b className="text-white">
            Saved Experiments ({experiments.length} records)
          </b>
        </span>
        {hoveredTip && <span className="text-accent">{hoveredTip}</span>}
      </div>

      {/* Interactive Chart Card */}
      <div className="tech-card bg-[#0a0a0a] border border-white/[0.145]">
        <div className="flex flex-wrap items-center gap-1.5 p-4 border-b border-white/[0.08] bg-[#0c0c0e]">
          {CHART_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveChart(t.id);
                setHoveredTip(null);
              }}
              className={`px-3 py-1.5 font-mono text-[11px] border transition-colors ${
                activeChart === t.id
                  ? 'bg-white text-black border-white font-semibold'
                  : 'bg-black/50 border-white/10 text-neutral-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {experiments.length === 0 ? (
            <div className="py-16 text-center font-mono text-xs text-neutral-500">
              No experiment records available. Save analyzed experiments in the Analyze tab to populate charts.
            </div>
          ) : (
            <>
              {/* 1. Wear vs Time + Trend */}
              {activeChart === 'wear-vs-time' && (
                <div>
                  <div className="flex justify-between items-center mb-3 font-mono text-xs">
                    <span className="text-white font-semibold">
                      Effective Tool Wear (mm) vs. Machining Time (min) &amp; Progression Trend
                    </span>
                    <span className="text-red-400 text-[11px]">Dashed Red = 0.250 mm Limit</span>
                  </div>
                  <svg viewBox="0 0 640 260" className="w-full h-64 select-none">
                    <line x1="56" y1="215" x2="600" y2="215" stroke="rgba(255,255,255,0.25)" />
                    <line x1="56" y1="20" x2="56" y2="215" stroke="rgba(255,255,255,0.25)" />
                    {(() => {
                      const getW = (e: ExperimentRecord) =>
                        Math.max(e.tip_recession_mm, e.effective_wear_mm ?? (e.wear_percentage / 100) * 0.25);
                      const maxT = Math.max(60, ...sortedByTime.map((e) => e.machining_duration_min));
                      const maxW = Math.max(0.32, ...sortedByTime.map((e) => getW(e) * 1.15));
                      const yLim = 215 - (0.25 / maxW) * 185;
                      const poly = [
                        '56,215',
                        ...sortedByTime.map(
                          (e) => `${56 + (e.machining_duration_min / maxT) * 544},${215 - (getW(e) / maxW) * 185}`
                        ),
                      ].join(' ');
                      return (
                        <>
                          <line x1="56" y1={yLim} x2="600" y2={yLim} stroke="#ef4444" strokeDasharray="5,4" />
                          <text x="604" y={yLim + 3} fill="#ef4444" fontSize="9" fontFamily="monospace">0.25</text>
                          <polyline fill="none" stroke="#52a8ff" strokeWidth="2.2" points={poly} />
                          {sortedByTime.map((e) => {
                            const wMm = getW(e);
                            const x = 56 + (e.machining_duration_min / maxT) * 544;
                            const y = 215 - (wMm / maxW) * 185;
                            return (
                              <circle
                                key={e.experiment_id}
                                cx={x}
                                cy={y}
                                r="5.5"
                                fill={getWearColor(e.ai_classification)}
                                stroke="#fff"
                                strokeWidth="1.5"
                                onMouseEnter={() =>
                                  setHoveredTip(
                                    `${e.experiment_id} (${e.tool_id}): ${wMm.toFixed(3)} mm (${e.wear_percentage.toFixed(0)}%) @ ${e.machining_duration_min} min`
                                  )
                                }
                              />
                            );
                          })}
                          <text x="12" y="218" fill="#9ca3af" fontSize="9" fontFamily="monospace">0.00</text>
                          <text x="12" y="28" fill="#9ca3af" fontSize="9" fontFamily="monospace">{maxW.toFixed(2)}</text>
                          <text x="8" y="120" fill="#9ca3af" fontSize="9" fontFamily="monospace" transform="rotate(-90 16,120)">Wear (mm)</text>
                          <text x="275" y="244" fill="#9ca3af" fontSize="9" fontFamily="monospace">Machining Time (min)</text>
                          <text x="56" y="232" fill="#9ca3af" fontSize="9" fontFamily="monospace">0</text>
                          <text x="582" y="232" fill="#9ca3af" fontSize="9" fontFamily="monospace">{maxT.toFixed(0)}</text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}

              {/* 2. Wear Percentage vs Duration */}
              {activeChart === 'wear-pct-vs-time' && (
                <div>
                  <div className="flex justify-between items-center mb-3 font-mono text-xs">
                    <span className="text-white font-semibold">Wear Percentage (%) vs. Machining Duration (min)</span>
                    <span className="text-red-400 text-[11px]">100% = Critical Threshold</span>
                  </div>
                  <svg viewBox="0 0 640 260" className="w-full h-64 select-none">
                    <line x1="56" y1="215" x2="600" y2="215" stroke="rgba(255,255,255,0.25)" />
                    <line x1="56" y1="20" x2="56" y2="215" stroke="rgba(255,255,255,0.25)" />
                    {(() => {
                      const maxT = Math.max(60, ...sortedByTime.map((e) => e.machining_duration_min));
                      const maxP = Math.max(120, ...sortedByTime.map((e) => e.wear_percentage * 1.1));
                      const y100 = 215 - (100 / maxP) * 185;
                      const poly = sortedByTime
                        .map((e) => `${56 + (e.machining_duration_min / maxT) * 544},${215 - (e.wear_percentage / maxP) * 185}`)
                        .join(' ');
                      return (
                        <>
                          <line x1="56" y1={y100} x2="600" y2={y100} stroke="#ef4444" strokeDasharray="5,4" />
                          <text x="604" y={y100 + 3} fill="#ef4444" fontSize="9" fontFamily="monospace">100%</text>
                          <polyline fill="none" stroke="#f59e0b" strokeWidth="2.2" points={poly} />
                          {sortedByTime.map((e) => {
                            const x = 56 + (e.machining_duration_min / maxT) * 544;
                            const y = 215 - (e.wear_percentage / maxP) * 185;
                            return (
                              <circle
                                key={e.experiment_id}
                                cx={x}
                                cy={y}
                                r="5.5"
                                fill={getWearColor(e.ai_classification)}
                                stroke="#fff"
                                strokeWidth="1.5"
                                onMouseEnter={() =>
                                  setHoveredTip(`${e.experiment_id}: ${e.wear_percentage.toFixed(1)}% @ ${e.machining_duration_min} min`)
                                }
                              />
                            );
                          })}
                          <text x="16" y="218" fill="#9ca3af" fontSize="9" fontFamily="monospace">0%</text>
                          <text x="12" y="28" fill="#9ca3af" fontSize="9" fontFamily="monospace">{maxP.toFixed(0)}%</text>
                          <text x="275" y="244" fill="#9ca3af" fontSize="9" fontFamily="monospace">Machining Duration (min)</text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}

              {/* 3. Voltage vs Wear */}
              {activeChart === 'voltage-vs-wear' && (
                <div>
                  <div className="flex justify-between items-center mb-3 font-mono text-xs">
                    <span className="text-white font-semibold">Applied Voltage (V) vs. Measured Tool Wear (mm)</span>
                    <span className="text-neutral-400 text-[11px]">Higher voltage increases thermal ablation</span>
                  </div>
                  <svg viewBox="0 0 640 260" className="w-full h-64 select-none">
                    <line x1="56" y1="215" x2="600" y2="215" stroke="rgba(255,255,255,0.25)" />
                    <line x1="56" y1="20" x2="56" y2="215" stroke="rgba(255,255,255,0.25)" />
                    {(() => {
                      const getW = (e: ExperimentRecord) =>
                        Math.max(e.tip_recession_mm, e.effective_wear_mm ?? (e.wear_percentage / 100) * 0.25);
                      const minV = 30;
                      const maxV = Math.max(85, ...sortedByVoltage.map((e) => e.voltage_v + 5));
                      const maxW = Math.max(0.32, ...sortedByVoltage.map((e) => getW(e) * 1.15));
                      return (
                        <>
                          {sortedByVoltage.map((e) => {
                            const wMm = getW(e);
                            const x = 56 + ((e.voltage_v - minV) / Math.max(1, maxV - minV)) * 544;
                            const y = 215 - (wMm / maxW) * 185;
                            return (
                              <circle
                                key={e.experiment_id}
                                cx={x}
                                cy={y}
                                r="6.5"
                                fill={getWearColor(e.ai_classification)}
                                stroke="#fff"
                                strokeWidth="1.5"
                                onMouseEnter={() =>
                                  setHoveredTip(`${e.experiment_id}: ${wMm.toFixed(3)} mm @ ${e.voltage_v} V`)
                                }
                              />
                            );
                          })}
                          <text x="56" y="232" fill="#9ca3af" fontSize="9" fontFamily="monospace">{minV} V</text>
                          <text x="580" y="232" fill="#9ca3af" fontSize="9" fontFamily="monospace">{maxV} V</text>
                          <text x="12" y="218" fill="#9ca3af" fontSize="9" fontFamily="monospace">0.00</text>
                          <text x="12" y="28" fill="#9ca3af" fontSize="9" fontFamily="monospace">{maxW.toFixed(2)}</text>
                          <text x="285" y="244" fill="#9ca3af" fontSize="9" fontFamily="monospace">Discharge Voltage (V)</text>
                        </>
                      );
                    })()}
                  </svg>
                </div>
              )}

              {/* 4. Experiment Comparison Bars */}
              {activeChart === 'exp-comparison' && (
                <div className="space-y-3 font-mono text-xs">
                  <div className="text-white font-semibold mb-2">
                    Experiment-to-Experiment Effective Wear Comparison (mm)
                  </div>
                  {experiments.slice(0, 10).map((e) => {
                    const wMm = Math.max(e.tip_recession_mm, e.effective_wear_mm ?? (e.wear_percentage / 100) * 0.25);
                    const pct = Math.min(100, (wMm / 0.35) * 100);
                    return (
                      <div key={e.experiment_id}>
                        <div className="flex justify-between mb-1 text-[11px]">
                          <span className="text-neutral-200">
                            {e.experiment_id} ({e.tool_id}) • {e.voltage_v}V / {e.machining_duration_min}m
                          </span>
                          <span className="text-white font-semibold">{wMm.toFixed(3)} mm ({e.wear_percentage.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full h-3 bg-white/[0.06]">
                          <div
                            className="h-full"
                            style={{ width: `${pct}%`, backgroundColor: getWearColor(e.ai_classification) }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 5. Condition Distribution */}
              {activeChart === 'condition-dist' && (
                <div className="space-y-4 font-mono text-xs max-w-2xl">
                  <div className="text-white font-semibold">Tool Condition Distribution Across Stored Records</div>
                  {(['Fresh', 'Normal Wear', 'Moderate Wear', 'Critical Wear'] as WearCategory[]).map((cat) => {
                    const cnt = distCounts[cat];
                    const pct = experiments.length > 0 ? (cnt / experiments.length) * 100 : 0;
                    return (
                      <div key={cat}>
                        <div className="flex justify-between mb-1">
                          <span style={{ color: getWearColor(cat) }} className="font-semibold">{cat}</span>
                          <span className="text-white">{cnt} tools ({pct.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full h-3 bg-white/[0.06]">
                          <div className="h-full" style={{ width: `${pct}%`, backgroundColor: getWearColor(cat) }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 6. Actual vs Predicted Wear */}
              {activeChart === 'actual-vs-predicted' && (
                <div>
                  {predictedPairs.length === 0 ? (
                    <div className="py-12 text-center font-mono text-xs text-neutral-400">
                      No records with both actual and ML-predicted wear exist yet. Train a model below and analyze new tool images to compare actual vs. predicted wear.
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-between items-center mb-3 font-mono text-xs">
                        <span className="text-white font-semibold">Actual Measured Wear vs. Model Predicted Wear (mm)</span>
                        <span className="text-neutral-400 text-[11px]">Dashed = Ideal y = x line</span>
                      </div>
                      <svg viewBox="0 0 640 260" className="w-full h-64 select-none">
                        <line x1="56" y1="215" x2="600" y2="215" stroke="rgba(255,255,255,0.25)" />
                        <line x1="56" y1="20" x2="56" y2="215" stroke="rgba(255,255,255,0.25)" />
                        <line x1="56" y1="215" x2="600" y2="30" stroke="rgba(255,255,255,0.25)" strokeDasharray="4,4" />
                        {(() => {
                          const maxVal = Math.max(
                            0.32,
                            ...predictedPairs.map((e) => Math.max(e.tip_recession_mm, e.predicted_wear_mm || 0) * 1.15)
                          );
                          return predictedPairs.map((e) => {
                            const x = 56 + (e.tip_recession_mm / maxVal) * 544;
                            const y = 215 - ((e.predicted_wear_mm || 0) / maxVal) * 185;
                            return (
                              <circle
                                key={e.experiment_id}
                                cx={x}
                                cy={y}
                                r="5.5"
                                fill={getWearColor(e.ai_classification)}
                                stroke="#fff"
                                strokeWidth="1.5"
                                onMouseEnter={() =>
                                  setHoveredTip(
                                    `${e.experiment_id}: Actual ${e.tip_recession_mm.toFixed(3)} mm vs Pred ${(e.predicted_wear_mm || 0).toFixed(3)} mm`
                                  )
                                }
                              />
                            );
                          });
                        })()}
                        <text x="275" y="244" fill="#9ca3af" fontSize="9" fontFamily="monospace">Actual Measured Wear (mm)</text>
                      </svg>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Honest AI / ML Calibration & Benchmarks Panel */}
      <div className="tech-card p-6 bg-[#0a0a0a] border border-white/[0.145] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-accent" />
            <div>
              <h2 className="font-display font-medium text-white text-lg">
                ML Model Status &amp; Validation (XGBoost + Random Forest)
              </h2>
              <p className="text-xs text-neutral-400">
                {modelStatus?.validation_note ||
                  'Connect FastAPI backend to evaluate XGBoost & Random Forest on tabular prototype data or saved experiments.'}
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 font-mono text-[10px] uppercase border border-accent/35 bg-accent/10 text-accent">
            MODE: {modelStatus?.training_mode?.toUpperCase() || 'BROWSER BASELINE'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/[0.1] text-neutral-400 text-[10px] uppercase">
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Regression R²</th>
                <th className="py-2 pr-4">Regression RMSE</th>
                <th className="py-2">Classification Accuracy</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-white/[0.06]">
                <td className="py-2.5 pr-4 text-white font-semibold">XGBoost</td>
                <td className="py-2.5 pr-4 text-white">{modelStatus?.metrics.xgb_r2 ?? '--'}</td>
                <td className="py-2.5 pr-4 text-white">
                  {modelStatus?.metrics.xgb_rmse != null ? `${modelStatus.metrics.xgb_rmse} mm` : '--'}
                </td>
                <td className="py-2.5 text-accent">
                  {modelStatus?.metrics.xgb_accuracy != null ? `${modelStatus.metrics.xgb_accuracy}%` : '--'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-white font-semibold">Random Forest</td>
                <td className="py-2.5 pr-4 text-white">{modelStatus?.metrics.rf_r2 ?? '--'}</td>
                <td className="py-2.5 pr-4 text-white">
                  {modelStatus?.metrics.rf_rmse != null ? `${modelStatus.metrics.rf_rmse} mm` : '--'}
                </td>
                <td className="py-2.5 text-success">
                  {modelStatus?.metrics.rf_accuracy != null ? `${modelStatus.metrics.rf_accuracy}%` : '--'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            disabled={!backendConnected || isTraining}
            onClick={handleTrainPrototype}
            className={`btn-square text-xs py-2 px-3.5 font-mono uppercase ${
              !backendConnected || isTraining ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTraining ? 'animate-spin' : ''}`} />
            <span>Train Prototype on Reference CSV</span>
          </button>

          <button
            type="button"
            disabled={!backendConnected || isTraining}
            onClick={handleTrainExperiments}
            className={`btn-ghost text-xs py-2 px-3.5 font-mono uppercase ${
              !backendConnected || isTraining ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Train on Real Experiments (&ge;5)</span>
          </button>

          <button
            type="button"
            disabled={!backendConnected || isTraining}
            onClick={handleResetMl}
            className={`btn-ghost text-xs py-2 px-3 font-mono uppercase ${
              !backendConnected || isTraining ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {mlMessage && <p className="font-mono text-xs text-accent">{mlMessage}</p>}
      </div>
    </section>
  );
};
