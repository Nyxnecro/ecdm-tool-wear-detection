import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Database,
  Edit3,
  Eye,
  FileText,
  Layers,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import {
  ExperimentRecord,
  ToolPassport,
  WearCategory,
  WorkspaceTab,
} from '@/types/analysis';
import { getWearColor } from '@/utils/wearPhysics';

interface ExperimentsAndToolsTabProps {
  experiments: ExperimentRecord[];
  tools: ToolPassport[];
  initialToolId?: string | null;
  onSaveTool: (tool: Partial<ToolPassport> & { tool_id: string }) => Promise<void>;
  onUpdateExperiment: (id: string, updates: Partial<ExperimentRecord>) => Promise<void>;
  onDeleteExperiment: (id: string) => Promise<void>;
  onLoadExperiment: (exp: ExperimentRecord, targetTab: WorkspaceTab) => void;
}

const CATEGORIES: ('All' | WearCategory)[] = ['All', 'Fresh', 'Normal Wear', 'Moderate Wear', 'Critical Wear'];

export const ExperimentsAndToolsTab: React.FC<ExperimentsAndToolsTabProps> = ({
  experiments,
  tools,
  initialToolId,
  onSaveTool,
  onUpdateExperiment,
  onDeleteExperiment,
  onLoadExperiment,
}) => {
  const [subTab, setSubTab] = useState<'experiments' | 'passports'>(initialToolId ? 'passports' : 'experiments');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | WearCategory>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  // Edit & Delete confirmation modals
  const [editingExp, setEditingExp] = useState<ExperimentRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Tool Passport state
  const [selectedToolId, setSelectedToolId] = useState<string>(
    initialToolId || tools[0]?.tool_id || ''
  );
  const [showNewToolForm, setShowNewToolForm] = useState(false);
  const [newTool, setNewTool] = useState({
    tool_id: '',
    material: 'Tungsten Carbide (WC-Co)',
    initial_diameter_mm: 0.5,
    initial_length_mm: 25.0,
    wear_limit_mm: 0.25,
    notes: '',
  });

  const filteredExperiments = useMemo(() => {
    return experiments.filter((e) => {
      if (categoryFilter !== 'All' && e.ai_classification !== categoryFilter) return false;
      if (dateFrom && e.experiment_date < dateFrom) return false;
      if (dateTo && e.experiment_date > dateTo) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          e.experiment_id.toLowerCase().includes(q) ||
          e.tool_id.toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [experiments, categoryFilter, dateFrom, dateTo, search]);

  const compareList = useMemo(
    () => experiments.filter((e) => compareIds.includes(e.experiment_id)),
    [experiments, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const activeTool = useMemo(
    () => tools.find((t) => t.tool_id === selectedToolId) || tools[0] || null,
    [tools, selectedToolId]
  );

  const activeToolHistory = useMemo(() => {
    if (!activeTool) return [];
    return experiments
      .filter((e) => e.tool_id === activeTool.tool_id)
      .sort((a, b) => a.experiment_date.localeCompare(b.experiment_date));
  }, [activeTool, experiments]);

  const handleCreateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTool.tool_id.trim()) return;
    await onSaveTool({ ...newTool, tool_id: newTool.tool_id.trim(), is_sample: false });
    setSelectedToolId(newTool.tool_id.trim());
    setShowNewToolForm(false);
    setNewTool({
      tool_id: '',
      material: 'Tungsten Carbide (WC-Co)',
      initial_diameter_mm: 0.5,
      initial_length_mm: 25.0,
      wear_limit_mm: 0.25,
      notes: '',
    });
  };

  return (
    <section className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Header & Sub-Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            PERSISTENT RECORD MANAGEMENT &amp; LIFECYCLE TRACKING
          </div>
          <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Experiment Database &amp; Digital Tool Passports
          </h1>
        </div>

        <div className="inline-flex border border-white/[0.15] bg-[#09090b] p-1 gap-1 w-fit">
          <button
            type="button"
            onClick={() => setSubTab('experiments')}
            className={`px-3.5 py-2 font-mono text-xs uppercase tracking-wider flex items-center gap-2 ${
              subTab === 'experiments' ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Experiment Database ({experiments.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('passports')}
            className={`px-3.5 py-2 font-mono text-xs uppercase tracking-wider flex items-center gap-2 ${
              subTab === 'passports' ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Digital Tool Passports ({tools.length})</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: EXPERIMENT DATABASE                                       */}
      {/* ================================================================= */}
      {subTab === 'experiments' && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="tech-card p-4 bg-[#0a0a0a] border border-white/[0.12] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 font-mono text-xs items-end">
            <div className="lg:col-span-2">
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">
                Search Experiment ID / Tool ID
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="EXP-..., DEMO-..., TOOL-..."
                  className="w-full bg-black border border-white/15 pl-8 pr-3 py-2 text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Wear Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'All' | WearCategory)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Compare Action Bar */}
          {compareIds.length > 0 && (
            <div className="px-4 py-2.5 bg-accent/10 border border-accent/35 font-mono text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-accent">
                {compareIds.length} experiment(s) selected for side-by-side comparison (max 4)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={compareIds.length < 2}
                  onClick={() => setShowCompare((v) => !v)}
                  className={`px-3 py-1 border border-accent bg-accent text-black font-semibold text-[11px] uppercase ${
                    compareIds.length < 2 ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {showCompare ? 'Hide Comparison' : 'Compare Selected'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCompareIds([]);
                    setShowCompare(false);
                  }}
                  className="px-2.5 py-1 border border-white/20 text-neutral-300 text-[11px] uppercase"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison Matrix */}
          {showCompare && compareList.length >= 2 && (
            <div className="tech-card p-5 bg-[#0a0a0a] border border-accent/40 overflow-x-auto">
              <h3 className="font-display font-medium text-white text-base mb-3">
                Side-by-Side Experiment Comparison
              </h3>
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.12] text-neutral-400 text-[10px] uppercase">
                    <th className="py-2 pr-4">Parameter / Metric</th>
                    {compareList.map((e) => (
                      <th key={e.experiment_id} className="py-2 pr-4 text-white">
                        {e.experiment_id} ({e.tool_id})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['Date', (e: ExperimentRecord) => e.experiment_date],
                    ['Duration (min)', (e: ExperimentRecord) => `${e.machining_duration_min} min`],
                    ['Voltage / Duty', (e: ExperimentRecord) => `${e.voltage_v} V / ${Math.round(e.duty_cycle * 100)}%`],
                    ['Pulse-On / Electrolyte', (e: ExperimentRecord) => `${e.pulse_on_us} µs / ${e.electrolyte_wt_pct}%`],
                    ['Feed Rate', (e: ExperimentRecord) => `${e.feed_rate_um_s} µm/s`],
                    ['Initial -> Used Dia', (e: ExperimentRecord) => `${e.initial_diameter_mm.toFixed(3)} -> ${e.used_diameter_mm.toFixed(3)} mm`],
                    ['Tip Recession', (e: ExperimentRecord) => `${e.tip_recession_mm.toFixed(3)} mm`],
                    ['Wear %', (e: ExperimentRecord) => `${e.wear_percentage.toFixed(1)}%`],
                    ['AI Classification', (e: ExperimentRecord) => e.ai_classification],
                    ['RUL Estimate', (e: ExperimentRecord) => (e.rul_remaining_min != null ? `${e.rul_remaining_min} min (${e.rul_percentage}%)` : '--')],
                    ['Maintenance Action', (e: ExperimentRecord) => e.maintenance_action],
                  ].map(([label, fn]) => (
                    <tr key={String(label)} className="border-b border-white/[0.06]">
                      <td className="py-2 pr-4 text-neutral-400">{String(label)}</td>
                      {compareList.map((e) => (
                        <td key={e.experiment_id} className="py-2 pr-4 text-white">
                          {(fn as (x: ExperimentRecord) => string)(e)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Experiments Table */}
          <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.145] overflow-x-auto">
            {filteredExperiments.length === 0 ? (
              <div className="py-12 text-center font-mono text-xs text-neutral-500">
                No experiments match your filters.
              </div>
            ) : (
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.1] text-neutral-400 text-[10px] uppercase">
                    <th className="py-2.5 pr-2">Cmp</th>
                    <th className="py-2.5 pr-3">Experiment ID</th>
                    <th className="py-2.5 pr-3">Tool ID</th>
                    <th className="py-2.5 pr-3">Date</th>
                    <th className="py-2.5 pr-3">Process Params</th>
                    <th className="py-2.5 pr-3">Measured Wear</th>
                    <th className="py-2.5 pr-3">Classification</th>
                    <th className="py-2.5 pr-3">RUL</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExperiments.map((exp) => {
                    const checked = compareIds.includes(exp.experiment_id);
                    const color = getWearColor(exp.ai_classification);
                    return (
                      <tr key={exp.experiment_id} className="border-b border-white/[0.06] hover:bg-white/[0.02]">
                        <td className="py-3 pr-2">
                          <button
                            type="button"
                            onClick={() => toggleCompare(exp.experiment_id)}
                            className="text-neutral-400 hover:text-accent"
                            title="Select for comparison"
                          >
                            {checked ? <CheckSquare className="w-4 h-4 text-accent" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-3 pr-3 text-white font-semibold whitespace-nowrap">
                          {exp.experiment_id}
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedToolId(exp.tool_id);
                              setSubTab('passports');
                            }}
                            className="text-accent hover:underline"
                          >
                            {exp.tool_id}
                          </button>
                        </td>
                        <td className="py-3 pr-3 text-neutral-400 whitespace-nowrap">{exp.experiment_date}</td>
                        <td className="py-3 pr-3 text-neutral-300 whitespace-nowrap">
                          {exp.voltage_v}V • {Math.round(exp.duty_cycle * 100)}% • {exp.machining_duration_min}m
                        </td>
                        <td className="py-3 pr-3 text-white whitespace-nowrap">
                          {exp.tip_recession_mm.toFixed(3)} mm ({exp.wear_percentage.toFixed(0)}%)
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap font-semibold" style={{ color }}>
                          {exp.ai_classification}
                        </td>
                        <td className="py-3 pr-3 text-neutral-300 whitespace-nowrap">
                          {exp.rul_remaining_min != null ? `${exp.rul_remaining_min}m (${exp.rul_percentage}%)` : '--'}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => onLoadExperiment(exp, 'inspection')}
                            className="p-1.5 border border-white/15 hover:border-accent text-neutral-300 hover:text-accent"
                            title="Load into Image Analysis"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadExperiment(exp, 'reports')}
                            className="p-1.5 border border-white/15 hover:border-accent text-neutral-300 hover:text-accent"
                            title="Generate Report"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingExp({ ...exp })}
                            className="p-1.5 border border-white/15 hover:border-white text-neutral-300 hover:text-white"
                            title="Edit Record"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(exp.experiment_id)}
                            className="p-1.5 border border-white/15 hover:border-red-500 text-neutral-300 hover:text-red-400"
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: DIGITAL TOOL PASSPORT                                     */}
      {/* ================================================================= */}
      {subTab === 'passports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Tool List & Create Tool (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="tech-card p-4 bg-[#0a0a0a] border border-white/[0.145] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-medium text-white text-base">Registered Electrodes</h2>
                <button
                  type="button"
                  onClick={() => setShowNewToolForm((v) => !v)}
                  className="px-2.5 py-1 font-mono text-[10px] uppercase border border-accent/40 bg-accent/15 text-accent flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Tool</span>
                </button>
              </div>

              {showNewToolForm && (
                <form onSubmit={handleCreateTool} className="p-3 bg-black/70 border border-accent/30 space-y-2.5 font-mono text-xs">
                  <input
                    required
                    placeholder="Tool ID (e.g. TOOL-WC-03)"
                    value={newTool.tool_id}
                    onChange={(e) => setNewTool({ ...newTool, tool_id: e.target.value })}
                    className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                  />
                  <input
                    placeholder="Electrode Material"
                    value={newTool.material}
                    onChange={(e) => setNewTool({ ...newTool, material: e.target.value })}
                    className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Dia (mm)"
                      value={newTool.initial_diameter_mm}
                      onChange={(e) => setNewTool({ ...newTool, initial_diameter_mm: Number(e.target.value) })}
                      className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Wear limit (mm)"
                      value={newTool.wear_limit_mm}
                      onChange={(e) => setNewTool({ ...newTool, wear_limit_mm: Number(e.target.value) })}
                      className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <button type="submit" className="w-full btn-square py-1.5 text-[11px] uppercase justify-center">
                    Create Tool Passport
                  </button>
                </form>
              )}

              <div className="space-y-2">
                {tools.map((t) => {
                  const isActive = activeTool?.tool_id === t.tool_id;
                  const cond = t.latest_experiment?.ai_classification;
                  return (
                    <button
                      key={t.tool_id}
                      type="button"
                      onClick={() => setSelectedToolId(t.tool_id)}
                      className={`w-full text-left p-3 border transition-colors font-mono text-xs ${
                        isActive
                          ? 'border-accent bg-accent/10'
                          : 'border-white/[0.08] bg-black/50 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-white font-semibold">
                          {t.tool_id}
                        </span>
                        <span className="text-[10px] text-neutral-400">{t.total_experiments} runs</span>
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[10.5px]">
                        <span className="text-neutral-400 truncate">{t.material}</span>
                        {cond && (
                          <span style={{ color: getWearColor(cond) }} className="font-semibold">
                            {cond}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Complete Tool Lifecycle Passport (8 cols) */}
          <div className="lg:col-span-8 tech-card p-6 bg-[#0a0a0a] border border-white/[0.145] space-y-6">
            {activeTool ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div>
                    <div className="font-mono text-[10.5px] text-accent uppercase tracking-widest">
                      DIGITAL TOOL PASSPORT
                    </div>
                    <h2 className="font-display text-2xl font-medium text-white mt-0.5">
                      {activeTool.tool_id}
                    </h2>
                    <p className="font-mono text-xs text-neutral-400 mt-1">
                      {activeTool.material} • Initial Ø {activeTool.initial_diameter_mm.toFixed(3)} mm • Limit{' '}
                      {activeTool.wear_limit_mm.toFixed(3)} mm
                    </p>
                  </div>
                  {activeTool.latest_experiment && (
                    <span
                      className="px-3 py-1 font-mono text-xs font-semibold border"
                      style={{
                        color: getWearColor(activeTool.latest_experiment.ai_classification),
                        borderColor: `${getWearColor(activeTool.latest_experiment.ai_classification)}50`,
                        backgroundColor: `${getWearColor(activeTool.latest_experiment.ai_classification)}15`,
                      }}
                    >
                      CURRENT: {activeTool.latest_experiment.ai_classification.toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                  <div className="p-3 bg-black/60 border border-white/[0.08]">
                    <span className="text-[10px] text-neutral-400 uppercase block">Total Experiments</span>
                    <span className="text-lg font-semibold text-white mt-1 block">
                      {activeToolHistory.length}
                    </span>
                  </div>
                  <div className="p-3 bg-black/60 border border-white/[0.08]">
                    <span className="text-[10px] text-neutral-400 uppercase block">Latest Wear</span>
                    <span className="text-lg font-semibold text-white mt-1 block">
                      {activeTool.latest_experiment
                        ? `${activeTool.latest_experiment.tip_recession_mm.toFixed(3)} mm`
                        : '--'}
                    </span>
                  </div>
                  <div className="p-3 bg-black/60 border border-white/[0.08]">
                    <span className="text-[10px] text-neutral-400 uppercase block">Latest RUL</span>
                    <span className="text-lg font-semibold text-accent mt-1 block">
                      {activeTool.latest_experiment?.rul_remaining_min != null
                        ? `${activeTool.latest_experiment.rul_remaining_min} min`
                        : '--'}
                    </span>
                  </div>
                  <div className="p-3 bg-black/60 border border-white/[0.08]">
                    <span className="text-[10px] text-neutral-400 uppercase block">Maintenance</span>
                    <span className="text-xs font-semibold text-white mt-1.5 block">
                      {activeTool.latest_experiment?.maintenance_action || 'No runs yet'}
                    </span>
                  </div>
                </div>

                {/* Complete Lifecycle History */}
                <div>
                  <h3 className="font-mono text-xs text-white uppercase tracking-wider mb-3">
                    Complete Wear &amp; Maintenance History ({activeToolHistory.length} runs)
                  </h3>
                  {activeToolHistory.length === 0 ? (
                    <div className="p-6 text-center font-mono text-xs text-neutral-500 border border-white/[0.06] bg-black/40">
                      No experiments logged yet for this Tool ID. Run an image analysis and save it to populate this passport.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeToolHistory.map((h) => (
                        <div key={h.experiment_id} className="p-4 bg-black/60 border border-white/[0.08] space-y-2 font-mono text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-white font-semibold">
                              {h.experiment_id} <span className="text-neutral-400 font-normal">({h.experiment_date})</span>
                            </span>
                            <span style={{ color: getWearColor(h.ai_classification) }} className="font-semibold">
                              {h.ai_classification} • {h.tip_recession_mm.toFixed(3)} mm
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            {h.machining_duration_min} min @ {h.voltage_v}V, {Math.round(h.duty_cycle * 100)}% duty • Ø{' '}
                            {h.used_diameter_mm.toFixed(3)} mm • RUL:{' '}
                            {h.rul_remaining_min != null ? `${h.rul_remaining_min} min (${h.rul_percentage}%)` : '--'}
                          </div>
                          <div className="text-[11px] text-neutral-300">
                            Maintenance: <span className="text-white">{h.maintenance_action}</span>
                          </div>
                          {(h.used_image_data || h.overlay_image_data) && (
                            <div className="flex gap-3 pt-2">
                              {h.used_image_data && (
                                <img
                                  src={h.used_image_data}
                                  alt={`${h.experiment_id} used`}
                                  className="w-20 h-20 object-contain bg-black border border-white/15"
                                />
                              )}
                              {h.overlay_image_data && (
                                <img
                                  src={h.overlay_image_data}
                                  alt={`${h.experiment_id} overlay`}
                                  className="w-20 h-20 object-contain bg-black border border-white/15"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="py-12 text-center font-mono text-xs text-neutral-500">
                Select or create a Tool ID to inspect its Digital Tool Passport.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingExp && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="tech-card max-w-lg w-full p-6 bg-[#0c0c0e] border border-white/20 space-y-4 font-mono text-xs">
            <h3 className="font-display text-lg text-white">Edit Experiment: {editingExp.experiment_id}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-400 block mb-1">Date</label>
                <input
                  type="date"
                  value={editingExp.experiment_date}
                  onChange={(e) => setEditingExp({ ...editingExp, experiment_date: e.target.value })}
                  className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 block mb-1">Duration (min)</label>
                <input
                  type="number"
                  value={editingExp.machining_duration_min}
                  onChange={(e) => setEditingExp({ ...editingExp, machining_duration_min: Number(e.target.value) })}
                  className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 block mb-1">Voltage (V)</label>
                <input
                  type="number"
                  value={editingExp.voltage_v}
                  onChange={(e) => setEditingExp({ ...editingExp, voltage_v: Number(e.target.value) })}
                  className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 block mb-1">Measured Wear (mm)</label>
                <input
                  type="number"
                  step="0.005"
                  value={editingExp.tip_recession_mm}
                  onChange={(e) => setEditingExp({ ...editingExp, tip_recession_mm: Number(e.target.value) })}
                  className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                />
              </div>
              <div className="col-span-2">
                <label className="text-[10px] text-neutral-400 block mb-1">Classification</label>
                <select
                  value={editingExp.ai_classification}
                  onChange={(e) => setEditingExp({ ...editingExp, ai_classification: e.target.value as WearCategory })}
                  className="w-full bg-black border border-white/15 px-2.5 py-1.5 text-white"
                >
                  <option value="Fresh">Fresh</option>
                  <option value="Normal Wear">Normal Wear</option>
                  <option value="Moderate Wear">Moderate Wear</option>
                  <option value="Critical Wear">Critical Wear</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-[10px] text-neutral-400 block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={editingExp.notes}
                  onChange={(e) => setEditingExp({ ...editingExp, notes: e.target.value })}
                  className="w-full bg-black border border-white/15 p-2 text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingExp(null)}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateExperiment(editingExp.experiment_id, editingExp);
                  setEditingExp(null);
                }}
                className="btn-square px-4 py-1.5 text-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="tech-card max-w-md w-full p-6 bg-[#0c0c0e] border border-red-500/40 space-y-4 font-mono text-xs">
            <h3 className="font-display text-lg text-white">Confirm Delete Experiment</h3>
            <p className="text-neutral-300 font-sans text-sm">
              Are you sure you want to permanently delete experiment <b>{deleteTargetId}</b>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteExperiment(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-500 text-white font-semibold text-xs uppercase"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
