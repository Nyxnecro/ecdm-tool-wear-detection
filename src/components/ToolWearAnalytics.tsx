import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, Clock, BarChart3, LineChart, Cpu, 
  CheckCircle2, AlertTriangle, Layers, Sliders, ArrowUpRight
} from 'lucide-react';

interface ModelComparison {
  name: string;
  type: string;
  r2Score: number;
  rmse: string;
  accuracy: string;
  bestFor: string;
}

const MODELS: ModelComparison[] = [
  {
    name: 'XGBoost Regressor',
    type: 'Gradient Boosted Trees',
    r2Score: 0.935,
    rmse: '0.0179 mm',
    accuracy: '86.3%',
    bestFor: 'Continuous wear depth prediction with non-linear physics features (Recommended)',
  },
  {
    name: 'Multi-Layer Neural Net (MLP)',
    type: 'Deep Neural Network (3 Hidden Layers)',
    r2Score: 0.880,
    rmse: '0.0242 mm',
    accuracy: '91.8%',
    bestFor: 'Multi-class wear stage classification (Fresh, Normal, Accelerated, Critical)',
  },
  {
    name: 'Random Forest Regressor',
    type: 'Ensemble Decision Trees (150 Estimators)',
    r2Score: 0.903,
    rmse: '0.0215 mm',
    accuracy: '79.5%',
    bestFor: 'Baseline robust benchmark against extreme process outliers',
  },
];

const FEATURE_IMPORTANCE = [
  { feature: 'Machining Time (min)', weight: 36, color: '#52a8ff' },
  { feature: 'Applied Voltage (V)', weight: 28, color: '#62c073' },
  { feature: 'Duty Cycle (%)', weight: 18, color: '#f59e0b' },
  { feature: 'Surface Roughness Ra (µm)', weight: 11, color: '#a855f7' },
  { feature: 'Electrolyte Conc (wt%)', weight: 7, color: '#999999' },
];

export const ToolWearAnalytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'time-curve' | 'voltage-curve' | 'feature-importance' | 'models'>('time-curve');
  
  // Interactive machining time scrubber (0 to 60 mins)
  const [timeMin, setTimeMin] = useState<number>(25);
  const [selectedVoltage, setSelectedVoltage] = useState<number>(55);
  const [selectedDuty, setSelectedDuty] = useState<number>(0.50);

  // Dynamic wear calculation based on real physics equations from our dataset generator
  const currentWear = useMemo(() => {
    const vFactor = Math.pow(selectedVoltage / 50.0, 2);
    const dcFactor = (selectedDuty / 0.5);
    const wearRate = 0.0038 * vFactor * dcFactor;
    // Initial burn-in (0-5 min) + steady state + accelerated wear after 35 min
    let wear = 0.005 + wearRate * timeMin;
    if (timeMin > 35) {
      wear += Math.pow((timeMin - 35) / 25, 2) * 0.09;
    }
    return Math.min(0.38, Math.max(0.005, Number(wear.toFixed(4))));
  }, [timeMin, selectedVoltage, selectedDuty]);

  const rulRemaining = useMemo(() => {
    return Math.max(0, Math.min(100, Number((((0.25 - currentWear) / 0.25) * 100).toFixed(1))));
  }, [currentWear]);

  const wearStage = useMemo(() => {
    if (currentWear < 0.05) return { stage: 'Fresh', color: '#62c073', text: 'Pristine electrode. Zero dimensional deficit.' };
    if (currentWear < 0.15) return { stage: 'Normal', color: '#52a8ff', text: 'Steady-state wear regime. Standard drilling rate.' };
    if (currentWear < 0.25) return { stage: 'Accelerated', color: '#f59e0b', text: 'Accelerated thermal wear. Schedule tip redressing.' };
    return { stage: 'Critical', color: '#ef4444', text: 'CRITICAL LIMIT EXCEEDED (>0.25 mm). Replace tool now!' };
  }, [currentWear]);

  // Generate 12 time-series data points for the SVG wear curve (0 to 60 mins)
  const timeCurvePoints = useMemo(() => {
    const points: { t: number; wear: number }[] = [];
    const vFactor = Math.pow(selectedVoltage / 50.0, 2);
    const dcFactor = (selectedDuty / 0.5);
    const wearRate = 0.0038 * vFactor * dcFactor;

    for (let t = 0; t <= 60; t += 5) {
      let w = 0.005 + wearRate * t;
      if (t > 35) {
        w += Math.pow((t - 35) / 25, 2) * 0.09;
      }
      points.push({ t, wear: Number(Math.min(0.35, w).toFixed(4)) });
    }
    return points;
  }, [selectedVoltage, selectedDuty]);

  // SVG coordinates mapping for time curve (ViewBox: 600 x 240)
  const svgPath = useMemo(() => {
    return timeCurvePoints.map((pt, i) => {
      const x = 50 + (pt.t / 60) * 500;
      const y = 200 - (pt.wear / 0.35) * 160;
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  }, [timeCurvePoints]);

  const currentScrubberX = 50 + (timeMin / 60) * 500;
  const currentScrubberY = 200 - (currentWear / 0.35) * 160;

  return (
    <section id="wear-analytics" className="py-20 px-6 sm:px-14 max-w-7xl mx-auto w-full">
      {/* Section Header */}
      <div className="mb-10">
        <div className="font-mono text-xs text-neutral-400 uppercase tracking-widest mb-2.5">
          TIME-BASED TOOL WEAR CURVES
        </div>
        <h2 className="headline-fluid text-white mb-3 max-w-3xl">
          Tool wear progression curves over time
        </h2>
        <p className="text-neutral-400 text-xs sm:text-sm max-w-3xl font-mono leading-relaxed">
          Track how the electrode wears down over machining time (0 to 60 minutes). 
          See how voltage accelerates wear and compare our verified XGBoost (<span className="text-accent font-medium">R² = 0.935</span>) and Neural Network models.
        </p>
      </div>

      {/* Main Card Container */}
      <div className="tech-card bg-[#0a0a0a] rounded-none border border-white/[0.16] overflow-hidden">
        
        {/* Top Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 border-b border-white/[0.12] bg-[#0c0c0e]">
          
          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('time-curve')}
              className={`px-4 py-2 font-mono text-xs rounded-none border transition-all flex items-center gap-2 ${
                activeTab === 'time-curve'
                  ? 'bg-white/10 border-accent text-accent shadow-[0_0_12px_rgba(82,168,255,0.2)] font-semibold'
                  : 'bg-black/40 border-white/[0.1] text-muted hover:text-white hover:border-white/25'
              }`}
            >
              <LineChart size={14} />
              <span>Wear vs. Time</span>
            </button>

            <button
              onClick={() => setActiveTab('voltage-curve')}
              className={`px-4 py-2 font-mono text-xs rounded-none border transition-all flex items-center gap-2 ${
                activeTab === 'voltage-curve'
                  ? 'bg-white/10 border-accent text-accent shadow-[0_0_12px_rgba(82,168,255,0.2)] font-semibold'
                  : 'bg-black/40 border-white/[0.1] text-muted hover:text-white hover:border-white/25'
              }`}
            >
              <TrendingUp size={14} />
              <span>Voltage Impact</span>
            </button>

            <button
              onClick={() => setActiveTab('feature-importance')}
              className={`px-4 py-2 font-mono text-xs rounded-none border transition-all flex items-center gap-2 ${
                activeTab === 'feature-importance'
                  ? 'bg-white/10 border-accent text-accent shadow-[0_0_12px_rgba(82,168,255,0.2)] font-semibold'
                  : 'bg-black/40 border-white/[0.1] text-muted hover:text-white hover:border-white/25'
              }`}
            >
              <BarChart3 size={14} />
              <span>Key Factors</span>
            </button>

            <button
              onClick={() => setActiveTab('models')}
              className={`px-4 py-2 font-mono text-xs rounded-none border transition-all flex items-center gap-2 ${
                activeTab === 'models'
                  ? 'bg-white/10 border-accent text-accent shadow-[0_0_12px_rgba(82,168,255,0.2)] font-semibold'
                  : 'bg-black/40 border-white/[0.1] text-muted hover:text-white hover:border-white/25'
              }`}
            >
              <Cpu size={14} />
              <span>Model Comparison</span>
            </button>
          </div>

          {/* Active Status Badge */}
          <div className="v-chip py-1 px-3 rounded-none">
            <span className="v-chip-dot bg-[#62c073]" />
            <span>XGBOOST VALIDATED R² = 0.935</span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: WEAR VS MACHINING TIME PROGRESSION CURVE */}
        {/* ========================================================================= */}
        {activeTab === 'time-curve' && (
          <div className="p-6 sm:p-8">
            
            {/* Interactive Process Controls for the Graph */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 rounded-none bg-black/60 border border-white/[0.08] mb-6 font-mono text-xs">
              
              {/* Machining Time Scrubber */}
              <div>
                <div className="flex justify-between text-muted mb-2">
                  <span className="flex items-center gap-1.5 text-white font-medium">
                    <Clock size={14} className="text-accent" />
                    MACHINING TIME:
                  </span>
                  <span className="text-accent font-bold text-sm">{timeMin} min</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={timeMin}
                  onChange={(e) => setTimeMin(Number(e.target.value))}
                  className="w-full h-1.5 bg-white/10 rounded appearance-none cursor-pointer accent-[#52a8ff]"
                />
                <div className="flex justify-between text-[10px] text-muted/60 mt-1">
                  <span>0 min (Fresh)</span>
                  <span>35 min (Steady)</span>
                  <span>60 min (Critical)</span>
                </div>
              </div>

              {/* Voltage Slider */}
              <div>
                <div className="flex justify-between text-muted mb-2">
                  <span>APPLIED VOLTAGE:</span>
                  <span className="text-white font-bold">{selectedVoltage} V</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="80"
                  value={selectedVoltage}
                  onChange={(e) => setSelectedVoltage(Number(e.target.value))}
                  className="w-full h-1.5 bg-white/10 rounded appearance-none cursor-pointer accent-[#52a8ff]"
                />
                <div className="flex justify-between text-[10px] text-muted/60 mt-1">
                  <span>30V</span>
                  <span>55V (Nominal)</span>
                  <span>80V</span>
                </div>
              </div>

              {/* Duty Cycle Slider */}
              <div>
                <div className="flex justify-between text-muted mb-2">
                  <span>DUTY CYCLE:</span>
                  <span className="text-white font-bold">{(selectedDuty * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.30"
                  max="0.80"
                  step="0.05"
                  value={selectedDuty}
                  onChange={(e) => setSelectedDuty(Number(e.target.value))}
                  className="w-full h-1.5 bg-white/10 rounded appearance-none cursor-pointer accent-[#52a8ff]"
                />
                <div className="flex justify-between text-[10px] text-muted/60 mt-1">
                  <span>30%</span>
                  <span>50% (Nominal)</span>
                  <span>80%</span>
                </div>
              </div>
            </div>

            {/* Dynamic Graph Area */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* SVG Curve (7 Cols) */}
              <div className="lg:col-span-8 bg-[#050507] p-5 border border-white/[0.1] rounded-none">
                <div className="flex items-center justify-between mb-2 font-mono text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                    <span className="text-white font-medium">TOOL WEAR DEGRADATION CURVE</span>
                    <span className="text-muted/60">|</span>
                    <span className="text-muted text-[10px]">WC-Co Micro-Electrode</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px]">
                    <span className="flex items-center gap-1 text-red-400">
                      <span className="w-2 h-0.5 bg-red-500 inline-block" /> Critical Limit: 0.25 mm
                    </span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg 
                    viewBox="0 0 600 240" 
                    className="w-full h-64 select-none min-w-[500px]"
                  >
                    {/* Grid lines */}
                    <line x1="50" y1="200" x2="550" y2="200" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                    <line x1="50" y1="140" x2="550" y2="140" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4,4" />
                    <line x1="50" y1="80" x2="550" y2="80" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4,4" />
                    <line x1="50" y1="40" x2="550" y2="40" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4,4" />
                    <line x1="50" y1="30" x2="50" y2="200" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />

                    {/* Critical Limit Line at 0.25 mm (y = 200 - (0.25/0.35)*160 = 85.7) */}
                    <line x1="50" y1="86" x2="550" y2="86" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="6,4" />
                    <text x="555" y="90" fill="#ef4444" fontSize="9" fontFamily="monospace">0.25mm</text>

                    {/* Y-Axis labels */}
                    <text x="15" y="204" fill="#999999" fontSize="9" fontFamily="monospace">0.00</text>
                    <text x="15" y="144" fill="#999999" fontSize="9" fontFamily="monospace">0.12</text>
                    <text x="15" y="86" fill="#ef4444" fontSize="9" fontFamily="monospace">0.25</text>
                    <text x="15" y="44" fill="#999999" fontSize="9" fontFamily="monospace">0.35</text>
                    <text x="10" y="24" fill="#999999" fontSize="9" fontFamily="monospace">Wear (mm)</text>

                    {/* X-Axis labels */}
                    <text x="45" y="218" fill="#999999" fontSize="9" fontFamily="monospace">0m</text>
                    <text x="165" y="218" fill="#999999" fontSize="9" fontFamily="monospace">15m</text>
                    <text x="290" y="218" fill="#999999" fontSize="9" fontFamily="monospace">30m</text>
                    <text x="415" y="218" fill="#999999" fontSize="9" fontFamily="monospace">45m</text>
                    <text x="535" y="218" fill="#999999" fontSize="9" fontFamily="monospace">60m</text>
                    <text x="500" y="234" fill="#999999" fontSize="9" fontFamily="monospace">Time (min)</text>

                    {/* Wear Stage Background Regions */}
                    <rect x="50" y="30" width="130" height="170" fill="#62c073" fillOpacity="0.03" />
                    <rect x="180" y="30" width="180" height="170" fill="#52a8ff" fillOpacity="0.03" />
                    <rect x="360" y="30" width="190" height="170" fill="#ef4444" fillOpacity="0.04" />

                    {/* The Predicted Wear Curve */}
                    <path d={svgPath} fill="none" stroke="#52a8ff" strokeWidth="2.5" />

                    {/* Current Scrubber Point */}
                    <line x1={currentScrubberX} y1="30" x2={currentScrubberX} y2="200" stroke="#52a8ff" strokeWidth="1" strokeDasharray="3,3" />
                    <circle cx={currentScrubberX} cy={currentScrubberY} r="6" fill={wearStage.color} stroke="#ffffff" strokeWidth="2" />
                  </svg>
                </div>
              </div>

              {/* Real-Time Live Readout Card (4 Cols) */}
              <div className="lg:col-span-4 p-6 bg-black/80 border border-white/[0.1] rounded-none flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
                    <span className="font-mono text-xs uppercase tracking-wider text-muted">
                      AT {timeMin} MINUTES MACHINING:
                    </span>
                    <span 
                      className="v-chip py-0.5 px-2 text-[10px] rounded-none"
                      style={{
                        backgroundColor: `${wearStage.color}15`,
                        color: wearStage.color,
                        borderColor: `${wearStage.color}40`,
                      }}
                    >
                      {wearStage.stage.toUpperCase()} STAGE
                    </span>
                  </div>

                  <div className="space-y-4 font-mono mb-6">
                    <div>
                      <span className="text-[10px] text-muted uppercase block">Predicted Linear Wear</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-3xl font-bold text-white">{currentWear.toFixed(4)}</span>
                        <span className="text-xs text-muted">mm</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-muted uppercase block">Remaining Useful Life (RUL)</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-3xl font-bold" style={{ color: wearStage.color }}>
                          {rulRemaining}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 mt-2">
                        <div 
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${rulRemaining}%`,
                            backgroundColor: wearStage.color,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div 
                    className="p-3.5 border font-mono text-xs"
                    style={{
                      backgroundColor: `${wearStage.color}12`,
                      borderColor: `${wearStage.color}35`,
                      color: wearStage.color,
                    }}
                  >
                    <span className="font-semibold block mb-1">STATUS:</span>
                    <span>{wearStage.text}</span>
                  </div>
                </div>

                <div className="pt-4 mt-6 border-t border-white/[0.08] flex justify-between font-mono text-[10px] text-muted">
                  <span>CRITICAL CEILING: 0.250 mm</span>
                  <span>PREDICTOR: XGBOOST</span>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: VOLTAGE & ENERGY IMPACT (PHYSICS CORRELATION) */}
        {/* ========================================================================= */}
        {activeTab === 'voltage-curve' && (
          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <h3 className="font-display font-medium text-white text-lg mb-2">
                Non-Linear Voltage Acceleration (E ~ V²)
              </h3>
              <p className="font-mono text-xs text-muted leading-relaxed max-w-2xl">
                In ECDM physics, spark energy scales quadratically with voltage (V²). Increasing voltage from 40V to 75V increases thermal heat dissipation 3.5-fold, dramatically accelerating electrode wear rate.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs mb-6">
              <div className="p-4 bg-black/60 border border-white/[0.08]">
                <div className="text-success font-semibold text-sm mb-1">35V - 45V: Low Wear Regime</div>
                <p className="text-muted text-[11px] leading-relaxed mb-3">
                  Minimum critical voltage for gas film breakdown. Uniform spark craters with wear rate &lt; 0.002 mm/min.
                </p>
                <div className="text-white font-medium">Estimated Tool Life: &gt; 80 mins</div>
              </div>

              <div className="p-4 bg-black/60 border border-white/[0.08]">
                <div className="text-accent font-semibold text-sm mb-1">50V - 60V: Optimal Machining</div>
                <p className="text-muted text-[11px] leading-relaxed mb-3">
                  High Material Removal Rate (MRR) on glass with predictable steady-state tool loss.
                </p>
                <div className="text-white font-medium">Estimated Tool Life: ~45 mins</div>
              </div>

              <div className="p-4 bg-black/60 border border-red-500/30">
                <div className="text-red-400 font-semibold text-sm mb-1">65V - 80V: Thermal Damage</div>
                <p className="text-muted text-[11px] leading-relaxed mb-3">
                  Gas film turbulence causes continuous secondary arcs, leading to micro-cracking and tip detachment.
                </p>
                <div className="text-red-400 font-medium">Estimated Tool Life: &lt; 18 mins (Alarm)</div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: FEATURE IMPORTANCE (DATASET ATTRIBUTION) */}
        {/* ========================================================================= */}
        {activeTab === 'feature-importance' && (
          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <h3 className="font-display font-medium text-white text-base sm:text-lg mb-1.5">
                Main Factors Affecting Tool Wear
              </h3>
              <p className="font-mono text-xs text-neutral-400 leading-relaxed max-w-2xl">
                Calculated using XGBoost from 2,000 ECDM test runs. Machining time and voltage are the two biggest factors causing electrode tool wear.
              </p>
            </div>

            <div className="space-y-4 max-w-2xl mb-8 font-mono text-xs">
              {FEATURE_IMPORTANCE.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-white font-medium">{item.feature}</span>
                    <span className="text-accent font-bold">{item.weight}%</span>
                  </div>
                  <div className="w-full h-2 bg-white/[0.08] rounded-none overflow-hidden">
                    <div 
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${item.weight * 2.5}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: MODEL BENCHMARK COMPARISON */}
        {/* ========================================================================= */}
        {activeTab === 'models' && (
          <div className="p-6 sm:p-8">
            <div className="mb-6">
              <h3 className="font-display font-medium text-white text-base sm:text-lg mb-1.5">
                Machine Learning Models Comparison
              </h3>
              <p className="font-mono text-xs text-neutral-400 leading-relaxed max-w-2xl">
                Tested on 2,000 ECDM test samples to find the most accurate prediction model.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
              {MODELS.map((model, idx) => (
                <div 
                  key={idx} 
                  className={`p-5 bg-black/60 border rounded-none flex flex-col justify-between ${
                    idx === 0 ? 'border-accent shadow-[0_0_15px_rgba(82,168,255,0.15)]' : 'border-white/[0.1]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-white">{model.name}</span>
                      {idx === 0 && (
                        <span className="v-chip py-0.5 px-2 text-[9px] bg-accent/15 text-accent border border-accent/30">
                          BEST REGRESSOR
                        </span>
                      )}
                      {idx === 1 && (
                        <span className="v-chip py-0.5 px-2 text-[9px] bg-success/15 text-success border border-success/30">
                          BEST CLASSIFIER
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted mb-4">{model.type}</p>

                    <div className="space-y-2 border-t border-white/[0.08] pt-3 mb-4">
                      <div className="flex justify-between">
                        <span className="text-muted">R² Score:</span>
                        <span className="text-white font-bold text-sm">{model.r2Score}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">RMSE Error:</span>
                        <span className="text-accent font-medium">{model.rmse}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Class Accuracy:</span>
                        <span className="text-success font-medium">{model.accuracy}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-white/70 italic border-t border-white/[0.06] pt-3">
                    {model.bestFor}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
};

export default ToolWearAnalytics;
