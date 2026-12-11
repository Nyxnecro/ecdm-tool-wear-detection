import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import {
  AnalyticsSummary,
  ExperimentRecord,
  MaintenancePlanItem,
  WearCategory,
  WorkspaceTab,
} from '@/types/analysis';
import { getWearColor } from '@/utils/wearPhysics';

interface DashboardTabProps {
  summary: AnalyticsSummary;
  experiments: ExperimentRecord[];
  maintenanceItems: MaintenancePlanItem[];
  hasUnsavedSession?: boolean;
  onSaveActiveSession?: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onLoadExperiment: (exp: ExperimentRecord) => void;
}

const CATEGORIES: WearCategory[] = ['Fresh', 'Normal Wear', 'Moderate Wear', 'Critical Wear'];

function getEffectiveWear(e: ExperimentRecord): number {
  return Math.max(e.tip_recession_mm, e.effective_wear_mm ?? (e.wear_percentage / 100) * 0.25);
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  summary,
  experiments,
  maintenanceItems,
  hasUnsavedSession = false,
  onSaveActiveSession,
  onNavigateTab,
  onLoadExperiment,
}) => {
  const progressionSeries = useMemo(() => {
    return [...experiments]
      .sort((a, b) => a.machining_duration_min - b.machining_duration_min)
      .slice(0, 20);
  }, [experiments]);

  const maxWearChart = useMemo(() => {
    const maxVal = progressionSeries.reduce((m, e) => Math.max(m, getEffectiveWear(e)), 0.25);
    return Math.max(0.3, Number((maxVal * 1.15).toFixed(2)));
  }, [progressionSeries]);

  const maxTimeChart = useMemo(() => {
    const maxT = progressionSeries.reduce((m, e) => Math.max(m, e.machining_duration_min), 45);
    return Math.max(30, Math.ceil(maxT / 10) * 10);
  }, [progressionSeries]);

  return (
    <section className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Clean Page Title + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Tool Wear Overview
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Post-experiment ECDM wear assessment, RUL estimation, and maintenance status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasUnsavedSession && onSaveActiveSession && (
            <button
              type="button"
              onClick={onSaveActiveSession}
              className="px-3.5 py-2.5 border border-accent/40 bg-accent/15 text-accent text-xs font-mono hover:bg-accent/25 transition-colors"
            >
              Save Active Analysis to DB
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('inspection')}
            className="btn-square text-xs py-2.5 px-4 font-medium"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>New Image Analysis</span>
          </button>
        </div>
      </div>

      {/* 4 Clean Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
          <span className="text-xs text-neutral-400 block">Experiments &amp; Tools</span>
          <div className="font-mono text-2xl font-semibold text-white mt-1.5">
            {summary.total_experiments}{' '}
            <span className="text-sm font-normal text-neutral-400">runs</span>
          </div>
          <span className="text-xs text-neutral-400 mt-1 block">
            Across {summary.total_tools} electrode passport{summary.total_tools === 1 ? '' : 's'}
          </span>
        </div>

        <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
          <span className="text-xs text-neutral-400 block">Average Measured Wear</span>
          <div className="font-mono text-2xl font-semibold text-white mt-1.5">
            {summary.total_experiments > 0 ? `${summary.average_wear_mm.toFixed(3)} mm` : '--'}
          </div>
          <span className="text-xs text-neutral-400 mt-1 block">
            Critical threshold: 0.250 mm
          </span>
        </div>

        <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
          <span className="text-xs text-neutral-400 block">Tool Health Summary</span>
          <div className="flex items-center gap-3 mt-2 font-mono text-sm">
            <span className="text-[#4ade80] font-semibold">{summary.normal_count} Fresh</span>
            <span className="text-[#f59e0b] font-semibold">{summary.inspection_count} Inspect</span>
            <span className="text-[#ef4444] font-semibold">{summary.critical_count} Critical</span>
          </div>
          <span className="text-xs text-neutral-400 mt-1.5 block">
            Fresh/Normal • Moderate • Critical
          </span>
        </div>

        <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
          <span className="text-xs text-neutral-400 block">Avg. Remaining Life</span>
          <div className="font-mono text-2xl font-semibold text-accent mt-1.5">
            {summary.average_rul_pct !== null ? `${summary.average_rul_pct}%` : '--'}
          </div>
          <span className="text-xs text-neutral-400 mt-1 block">
            {summary.average_rul_pct !== null ? 'Indicative baseline RUL' : 'No RUL records yet'}
          </span>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Wear Progression + Condition Distribution */}
        <div className="lg:col-span-7 space-y-6">
          <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-medium text-white text-base">
                  Tool Wear Progression
                </h2>
                <p className="text-xs text-neutral-400">
                  Measured tip recession (mm) vs. machining time (min)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('analytics')}
                className="text-xs text-accent hover:underline flex items-center gap-1"
              >
                <span>More Charts</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {progressionSeries.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500">
                No experiments saved yet. Upload fresh and used tool images in Analyze to record your first run.
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 560 210" className="w-full h-52 min-w-[420px] select-none">
                  <line x1="48" y1="175" x2="530" y2="175" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                  <line x1="48" y1="20" x2="48" y2="175" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                  {(() => {
                    const yLim = 175 - (0.25 / maxWearChart) * 145;
                    return (
                      <>
                        <line x1="48" y1={yLim} x2="530" y2={yLim} stroke="#ef4444" strokeDasharray="5,4" strokeWidth="1.2" />
                        <text x="534" y={yLim + 3} fill="#ef4444" fontSize="8.5" fontFamily="monospace">
                          0.25
                        </text>
                      </>
                    );
                  })()}
                  <text x="8" y="178" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">0.00</text>
                  <text x="8" y="28" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">{maxWearChart.toFixed(2)}</text>
                  <text x="48" y="194" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">0 min</text>
                  <text x="492" y="194" fill="#9ca3af" fontSize="8.5" fontFamily="monospace">{maxTimeChart} min</text>

                  {progressionSeries.length >= 1 && (
                    <polyline
                      fill="none"
                      stroke="#52a8ff"
                      strokeWidth="2"
                      points={[
                        '48,175',
                        ...progressionSeries.map((pt) => {
                          const x = 48 + (pt.machining_duration_min / maxTimeChart) * 482;
                          const y = 175 - (getEffectiveWear(pt) / maxWearChart) * 145;
                          return `${x},${y}`;
                        }),
                      ].join(' ')}
                    />
                  )}
                  {progressionSeries.map((pt) => {
                    const wearMm = getEffectiveWear(pt);
                    const x = 48 + (pt.machining_duration_min / maxTimeChart) * 482;
                    const y = 175 - (wearMm / maxWearChart) * 145;
                    return (
                      <circle
                        key={pt.experiment_id}
                        cx={x}
                        cy={y}
                        r="5"
                        fill={getWearColor(pt.ai_classification)}
                        stroke="#000"
                        strokeWidth="1.5"
                      >
                        <title>{`${pt.experiment_id}: ${wearMm.toFixed(3)} mm (${pt.wear_percentage.toFixed(0)}%) @ ${pt.machining_duration_min} min`}</title>
                      </circle>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>

          {/* Condition Distribution Bars */}
          <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
            <h2 className="font-display font-medium text-white text-base mb-4">
              Condition Distribution
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              {CATEGORIES.map((cat) => {
                const count = summary.distribution[cat] || 0;
                const pct = summary.total_experiments > 0 ? (count / summary.total_experiments) * 100 : 0;
                const color = getWearColor(cat);
                return (
                  <div key={cat} className="p-3 bg-black/50 border border-white/[0.06]">
                    <span className="text-[11px] font-medium block" style={{ color }}>
                      {cat}
                    </span>
                    <div className="text-lg font-semibold text-white mt-1">
                      {count} <span className="text-[11px] text-neutral-400 font-normal">({pct.toFixed(0)}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Maintenance Alerts + Recent Experiments */}
        <div className="lg:col-span-5 space-y-6">
          <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-accent" />
                <h2 className="font-display font-medium text-white text-base">
                  Maintenance Alerts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('rul')}
                className="text-xs text-accent hover:underline"
              >
                Full Planner →
              </button>
            </div>

            {maintenanceItems.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4 text-center">No tools recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {maintenanceItems.slice(0, 3).map((item) => {
                  const color = getWearColor(item.condition);
                  const isSeverelyDamaged =
                    item.condition === 'Critical Wear' &&
                    (item.wear_percentage >= 130 || item.measured_wear_mm >= 0.325);
                  return (
                    <div
                      key={item.tool_id}
                      className="p-3 bg-black/50 border border-white/[0.08] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-semibold text-white flex items-center gap-1.5">
                          {item.priority === 'Critical' ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-[#ef4444]" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" style={{ color }} />
                          )}
                          {item.tool_id}
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold" style={{ color }}>
                          {isSeverelyDamaged ? 'Damaged • Replace Now' : item.priority}
                        </span>
                      </div>
                      {isSeverelyDamaged && (
                        <div className="text-[11px] font-mono text-[#ef4444]">
                          Tool heavily damaged / almost unusable ({item.wear_percentage.toFixed(0)}% wear)
                        </div>
                      )}
                      <div className="text-xs text-neutral-200 font-medium">{item.recommendation}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-medium text-white text-base">
                Recent Experiments
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('database')}
                className="text-xs text-accent hover:underline"
              >
                View All →
              </button>
            </div>

            {experiments.length === 0 ? (
              <p className="text-xs text-neutral-500 py-4 text-center">No experiments stored yet.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {experiments.slice(0, 5).map((exp) => (
                  <div key={exp.experiment_id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono font-medium text-white truncate">
                        {exp.experiment_id}{' '}
                        <span className="text-neutral-400 font-normal">• {exp.tool_id}</span>
                      </div>
                      <div className="text-[11px] text-neutral-400">
                        {getEffectiveWear(exp).toFixed(3)} mm ({exp.wear_percentage.toFixed(0)}%) • {exp.ai_classification}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadExperiment(exp)}
                      className="px-2.5 py-1 text-[11px] font-mono border border-white/15 hover:border-accent text-accent flex-shrink-0"
                    >
                      Open
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
