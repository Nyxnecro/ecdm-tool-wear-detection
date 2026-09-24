import React, { useState, useEffect, useRef } from 'react';
import { Activity, Play, Pause, Zap, AlertTriangle, ShieldCheck, Flame, Cpu, BarChart2 } from 'lucide-react';

interface EventSpan {
  id: string;
  name: string;
  category: 'Electrochemical' | 'Plasma' | 'Thermal' | 'Hydrodynamic' | 'Recovery';
  status: 'success' | 'warn' | 'error';
  offsetPct: number;
  widthPct: number;
  durationUs: number;
  energyUj: number;
  voltageV: number;
  currentA: number;
  wearImpact: string;
  physicsDescription: string;
}

interface PulseRegime {
  id: string;
  label: string;
  frequencyKhz: number;
  totalSpanUs: number;
  peakCurrentA: number;
  breakdownVoltageV: number;
  wearSeverity: 'Low' | 'Nominal' | 'Severe' | 'Critical';
  color: string;
  warningNote: string;
  spans: EventSpan[];
}

const REGIMES: PulseRegime[] = [
  {
    id: 'stable',
    label: 'Nominal Pulse (Controlled Wear)',
    frequencyKhz: 14.2,
    totalSpanUs: 185,
    peakCurrentA: 3.8,
    breakdownVoltageV: 52,
    wearSeverity: 'Nominal',
    color: '#62c073',
    warningNote: 'Balanced electrochemical dissolution and thermal spark removal. Stable tool life.',
    spans: [
      {
        id: 's1',
        name: '01. Gas Film Nucleation',
        category: 'Electrochemical',
        status: 'success',
        offsetPct: 0,
        widthPct: 16,
        durationUs: 25,
        energyUj: 12.5,
        voltageV: 52,
        currentA: 0.8,
        wearImpact: '0.0001 µm (Faradaic etch)',
        physicsDescription: 'Electrolysis generates microscopic hydrogen gas bubbles around micro-tool surface forming insulating vapor sheath.'
      },
      {
        id: 's2',
        name: '02. Vapor Dielectric Breakdown',
        category: 'Plasma',
        status: 'success',
        offsetPct: 15,
        widthPct: 10,
        durationUs: 15,
        energyUj: 28.0,
        voltageV: 48,
        currentA: 2.4,
        wearImpact: '0.0005 µm (Ion bombardment)',
        physicsDescription: 'Electric field in gas film exceeds dielectric strength (~3 MV/m), triggering avalanche ionization.'
      },
      {
        id: 's3',
        name: '03. Spark Plasma Channel',
        category: 'Plasma',
        status: 'success',
        offsetPct: 24,
        widthPct: 32,
        durationUs: 55,
        energyUj: 142.0,
        voltageV: 26,
        currentA: 3.8,
        wearImpact: '0.0028 µm (Thermal melting)',
        physicsDescription: 'Intense micro-plasma spark reaches ~8,500 K. Primary material removal mechanism for both glass and tool.'
      },
      {
        id: 's4',
        name: '04. Workpiece Crater Melting',
        category: 'Thermal',
        status: 'success',
        offsetPct: 38,
        widthPct: 22,
        durationUs: 38,
        energyUj: 86.4,
        voltageV: 24,
        currentA: 3.2,
        wearImpact: '0.0018 µm (Molten pool erosion)',
        physicsDescription: 'High thermal heat flux melts workpiece surface; localized tip corners of tool electrode also round off.'
      },
      {
        id: 's5',
        name: '05. Bubble Shockwave Collapse',
        category: 'Hydrodynamic',
        status: 'success',
        offsetPct: 58,
        widthPct: 16,
        durationUs: 28,
        energyUj: 18.0,
        voltageV: 18,
        currentA: 1.1,
        wearImpact: '0.0004 µm (Cavitation pitting)',
        physicsDescription: 'Gas bubble rapidly implodes due to surrounding cold electrolyte hydrostatic pressure, creating micro-jets.'
      },
      {
        id: 's6',
        name: '06. Electrolyte Debris Flushing',
        category: 'Hydrodynamic',
        status: 'success',
        offsetPct: 70,
        widthPct: 18,
        durationUs: 32,
        energyUj: 8.5,
        voltageV: 14,
        currentA: 0.4,
        wearImpact: '0.0001 µm (Mechanical abrasion)',
        physicsDescription: 'Hydrodynamic flow washes evacuated eroded micro-particles away from the machining inter-electrode gap.'
      },
      {
        id: 's7',
        name: '07. Dielectric Recovery Phase',
        category: 'Recovery',
        status: 'success',
        offsetPct: 84,
        widthPct: 16,
        durationUs: 28,
        energyUj: 2.1,
        voltageV: 10,
        currentA: 0.1,
        wearImpact: '0.0000 µm (Safe interval)',
        physicsDescription: 'De-ionization of inter-electrode gap occurs before the next voltage pulse is applied to avoid continuous arcing.'
      }
    ]
  },
  {
    id: 'arcing',
    label: 'Secondary Arcing Regime (Severe Wear Alert!)',
    frequencyKhz: 9.8,
    totalSpanUs: 275,
    peakCurrentA: 6.8,
    breakdownVoltageV: 68,
    wearSeverity: 'Critical',
    color: '#ef4444',
    warningNote: 'Continuous plasma arcing detected. Spark duration is 2.5x nominal, causing accelerated electrode cratering!',
    spans: [
      {
        id: 's1',
        name: '01. Gas Film Nucleation',
        category: 'Electrochemical',
        status: 'warn',
        offsetPct: 0,
        widthPct: 12,
        durationUs: 22,
        energyUj: 24.0,
        voltageV: 68,
        currentA: 1.6,
        wearImpact: '0.0004 µm',
        physicsDescription: 'Rapid boiling creates unstable, uneven gas film thickness.'
      },
      {
        id: 's2',
        name: '02. Vapor Dielectric Breakdown',
        category: 'Plasma',
        status: 'warn',
        offsetPct: 10,
        widthPct: 12,
        durationUs: 20,
        energyUj: 65.0,
        voltageV: 62,
        currentA: 4.8,
        wearImpact: '0.0018 µm',
        physicsDescription: 'High voltage triggers premature concentrated electric breakdown.'
      },
      {
        id: 's3',
        name: '03. Continuous Plasma Arc',
        category: 'Plasma',
        status: 'error',
        offsetPct: 18,
        widthPct: 55,
        durationUs: 135,
        energyUj: 485.0,
        voltageV: 38,
        currentA: 6.8,
        wearImpact: '0.0185 µm (Severe crater vaporization!)',
        physicsDescription: 'Plasma fails to extinguish. Prolonged stationary arc causes rapid tip melting and Tungsten Carbide fracture.'
      },
      {
        id: 's4',
        name: '04. Severe Thermal Overheat',
        category: 'Thermal',
        status: 'error',
        offsetPct: 40,
        widthPct: 35,
        durationUs: 88,
        energyUj: 240.0,
        voltageV: 32,
        currentA: 5.4,
        wearImpact: '0.0084 µm (Micro-cracking)',
        physicsDescription: 'Tool tip temperature exceeds melting point; heat-affected zone propagates up the electrode pin shaft.'
      },
      {
        id: 's5',
        name: '05. Bubble Entrapment',
        category: 'Hydrodynamic',
        status: 'error',
        offsetPct: 70,
        widthPct: 18,
        durationUs: 45,
        energyUj: 32.0,
        voltageV: 20,
        currentA: 1.8,
        wearImpact: '0.0012 µm',
        physicsDescription: 'Excess heat traps boiling vapor bubbles, preventing fresh dielectric cooling.'
      },
      {
        id: 's6',
        name: '06. Clogged Debris Gap',
        category: 'Hydrodynamic',
        status: 'warn',
        offsetPct: 82,
        widthPct: 18,
        durationUs: 42,
        energyUj: 14.0,
        voltageV: 15,
        currentA: 0.9,
        wearImpact: '0.0006 µm',
        physicsDescription: 'Heavy eroded particulates bridge the micro-gap, causing high risk of short circuit.'
      }
    ]
  },
  {
    id: 'polishing',
    label: 'Low-Energy Micro-Finishing (Minimal Wear)',
    frequencyKhz: 22.5,
    totalSpanUs: 110,
    peakCurrentA: 2.1,
    breakdownVoltageV: 38,
    wearSeverity: 'Low',
    color: '#52a8ff',
    warningNote: 'Ultra-short pulse finishing regime. Surface roughness Ra < 0.8 µm with sub-micron tool erosion.',
    spans: [
      {
        id: 's1',
        name: '01. Gas Sheath Formation',
        category: 'Electrochemical',
        status: 'success',
        offsetPct: 0,
        widthPct: 20,
        durationUs: 18,
        energyUj: 5.2,
        voltageV: 38,
        currentA: 0.4,
        wearImpact: '0.00005 µm',
        physicsDescription: 'Uniform ultra-thin nanometric gas film.'
      },
      {
        id: 's2',
        name: '02. Gentle Micro-Breakdown',
        category: 'Plasma',
        status: 'success',
        offsetPct: 18,
        widthPct: 14,
        durationUs: 12,
        energyUj: 12.0,
        voltageV: 32,
        currentA: 1.5,
        wearImpact: '0.00015 µm',
        physicsDescription: 'Micro-energy breakdown with negligible acoustic shock.'
      },
      {
        id: 's3',
        name: '03. Controlled Micro-Spark',
        category: 'Plasma',
        status: 'success',
        offsetPct: 28,
        widthPct: 24,
        durationUs: 22,
        energyUj: 38.0,
        voltageV: 20,
        currentA: 2.1,
        wearImpact: '0.00045 µm',
        physicsDescription: 'Precise plasma pulse removes nanolayers without deep thermal craters.'
      },
      {
        id: 's4',
        name: '04. Rapid Dielectric Quench',
        category: 'Recovery',
        status: 'success',
        offsetPct: 52,
        widthPct: 30,
        durationUs: 35,
        energyUj: 4.1,
        voltageV: 12,
        currentA: 0.2,
        wearImpact: '0.00002 µm',
        physicsDescription: 'Fast electrolyte re-flooding preserves pristine electrode sharpness.'
      }
    ]
  }
];

export default function EventStream() {
  const [selectedRegimeId, setSelectedRegimeId] = useState<string>('stable');
  const [selectedSpanIndex, setSelectedSpanIndex] = useState<number>(2); // Default to spark plasma channel
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [pulseCounter, setPulseCounter] = useState<number>(4820);
  const [activeTab, setActiveTab] = useState<'waterfall' | 'energy'>('waterfall');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeRegime = REGIMES.find((r) => r.id === selectedRegimeId) || REGIMES[0];
  const activeSpan = activeRegime.spans[selectedSpanIndex] || activeRegime.spans[0];

  // Live Pulse Streaming Simulation Counter
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setPulseCounter((prev) => prev + 1);
    }, 1200);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Draw Live Oscilloscope Waveform on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Dark grid background
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;

    // Grid lines
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Highlight selected span range
    const spanStart = (activeSpan.offsetPct / 100) * width;
    const spanWidth = (activeSpan.widthPct / 100) * width;
    ctx.fillStyle = 'rgba(82, 168, 255, 0.12)';
    ctx.fillRect(spanStart, 0, spanWidth, height);
    ctx.strokeStyle = 'rgba(82, 168, 255, 0.4)';
    ctx.strokeRect(spanStart, 0, spanWidth, height);

    // Waveform 1: Voltage V(t) in Yellow/Cyan
    ctx.beginPath();
    ctx.strokeStyle = '#52a8ff';
    ctx.lineWidth = 2;

    const vBase = height * 0.4;
    const vMax = activeRegime.breakdownVoltageV * 1.5;

    ctx.moveTo(0, vBase);
    ctx.lineTo(spanStart, vBase - (vMax * 0.4));
    ctx.lineTo(spanStart + spanWidth * 0.2, vBase + (vMax * 0.1)); // drop upon spark breakdown
    ctx.lineTo(spanStart + spanWidth, vBase + (vMax * 0.05)); // spark plateau
    ctx.lineTo(width, vBase);
    ctx.stroke();

    // Waveform 2: Current I(t) in Green/Orange
    ctx.beginPath();
    ctx.strokeStyle = activeRegime.wearSeverity === 'Critical' ? '#ef4444' : '#62c073';
    ctx.lineWidth = 2;
    const iBase = height * 0.75;
    const iPeak = activeRegime.peakCurrentA * 8;

    ctx.moveTo(0, iBase);
    ctx.lineTo(spanStart, iBase);
    ctx.lineTo(spanStart + spanWidth * 0.25, iBase - iPeak); // sharp current spike
    ctx.lineTo(spanStart + spanWidth * 0.8, iBase - (iPeak * 0.7));
    ctx.lineTo(spanStart + spanWidth, iBase);
    ctx.lineTo(width, iBase);
    ctx.stroke();

    // Labels
    ctx.font = '10px "Geist Mono", monospace';
    ctx.fillStyle = '#52a8ff';
    ctx.fillText(`VOLTAGE: ${activeRegime.breakdownVoltageV}V PK`, 12, 20);
    ctx.fillStyle = activeRegime.wearSeverity === 'Critical' ? '#ef4444' : '#62c073';
    ctx.fillText(`CURRENT: ${activeRegime.peakCurrentA}A PK`, 12, 36);

  }, [activeRegime, activeSpan]);

  return (
    <section id="event-stream" className="py-24 px-6 sm:px-14 max-w-7xl mx-auto w-full">
      {/* Section Header */}
      <div className="mb-10">
        <div className="font-mono text-xs text-muted uppercase tracking-widest mb-3">
          DISCHARGE PULSE OBSERVABILITY &amp; METROLOGY
        </div>
        <h2 className="headline-fluid text-white mb-4">
          Sub-microsecond spark discharge waveform waterfall
        </h2>
        <p className="text-muted text-sm sm:text-base max-w-3xl font-mono leading-relaxed">
          In Electrochemical Discharge Machining, tool wear happens inside recurring micro-sparks (10 to 100 microseconds). 
          This waterfall tracks the physical transitions from gas film nucleation to plasma breakdown and cavitation, flagging prolonged spark regimes that melt tool tips.
        </p>
      </div>

      {/* Main Interactive Card */}
      <div className="tech-card bg-[#0a0a0a] rounded-none border border-white/[0.16] overflow-hidden">
        
        {/* Top Control Bar: Regime Switcher & Live Stream Status */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 border-b border-white/[0.12] bg-[#0c0c0e]">
          
          {/* Regime Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted mr-1 hidden md:inline">TEST REGIME:</span>
            {REGIMES.map((regime) => {
              const isSelected = regime.id === selectedRegimeId;
              return (
                <button
                  key={regime.id}
                  onClick={() => {
                    setSelectedRegimeId(regime.id);
                    setSelectedSpanIndex(0);
                  }}
                  className={`px-3 py-1.5 font-mono text-xs rounded-none border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-white/10 border-white text-white shadow-[0_0_10px_rgba(255,255,255,0.15)] font-semibold'
                      : 'bg-black/40 border-white/[0.1] text-muted hover:text-white hover:border-white/25'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: regime.color }} />
                  <span>{regime.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Telemetry Stream Counter & Play/Pause */}
          <div className="flex items-center gap-3 font-mono text-xs">
            <div className="v-chip py-1 px-3 rounded-none">
              <span className="v-chip-dot bg-accent animate-pulse" />
              <span>CYCLE #{pulseCounter}</span>
            </div>

            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="btn-ghost py-1 px-3 text-xs flex items-center gap-1.5 rounded-none border-white/20"
            >
              {isPlaying ? <Pause size={12} className="text-accent" /> : <Play size={12} className="text-success" />}
              <span>{isPlaying ? 'PAUSE' : 'STREAM'}</span>
            </button>
          </div>
        </div>

        {/* Warning Banner based on active regime */}
        <div 
          className="px-6 py-2.5 border-b font-mono text-xs flex items-center gap-2.5"
          style={{
            backgroundColor: `${activeRegime.color}10`,
            borderColor: `${activeRegime.color}30`,
            color: activeRegime.color,
          }}
        >
          <Flame className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">{activeRegime.warningNote}</span>
        </div>

        {/* Oscilloscope Waveform Visualizer */}
        <div className="border-b border-white/[0.1] bg-[#050507] p-5">
          <div className="flex justify-between items-center mb-2 font-mono text-xs text-muted">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" />
              <span className="uppercase text-white/90">Real-Time High-Frequency Spark Oscilloscope</span>
              <span className="text-white/40">|</span>
              <span>2.5 MHz ADC Sampling</span>
            </div>
            <div className="text-[11px] text-accent">
              SELECTED: {activeSpan.name} ({activeSpan.durationUs} µs)
            </div>
          </div>
          <canvas
            ref={canvasRef}
            width={900}
            height={130}
            className="w-full h-32 rounded-none border border-white/[0.08]"
          />
        </div>

        {/* Main Split Grid: Left Waterfall Table & Right Diagnostic Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px]">
          
          {/* LEFT 7 COLS: Interactive Waterfall Table */}
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/[0.12] overflow-x-auto">
            {/* Header */}
            <div className="grid grid-cols-[2.2fr_3fr_1.2fr] px-6 py-3 border-b border-white/[0.1] text-xs font-mono text-muted uppercase tracking-wider min-w-[500px] bg-black/40">
              <div>DISCHARGE PHASE</div>
              <div>PULSE TIMELINE (OFFSET &amp; SPAN)</div>
              <div className="text-right">DURATION / ENERGY</div>
            </div>

            {/* Rows */}
            <div className="divide-y divide-white/[0.06] min-w-[500px]">
              {activeRegime.spans.map((span, idx) => {
                const isSelected = idx === selectedSpanIndex;
                return (
                  <div
                    key={span.id}
                    onClick={() => setSelectedSpanIndex(idx)}
                    className={`grid grid-cols-[2.2fr_3fr_1.2fr] px-6 py-3.5 items-center cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? 'bg-white/[0.08] text-white font-medium shadow-[inset_3px_0_0_#52a8ff]'
                        : 'hover:bg-white/[0.03] text-muted hover:text-white/80'
                    }`}
                  >
                    {/* Name column */}
                    <div className="font-mono text-xs flex items-center gap-2 truncate pr-2">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        span.status === 'error' ? 'bg-red-500' : span.status === 'warn' ? 'bg-[#f59e0b]' : 'bg-[#62c073]'
                      }`} />
                      <span className={`truncate ${isSelected ? 'text-accent font-semibold' : ''}`}>
                        {span.name}
                      </span>
                    </div>

                    {/* Timeline bar column */}
                    <div className="pr-6">
                      <div className="relative w-full h-2.5 bg-white/[0.06] rounded-none overflow-hidden">
                        <div
                          className={`absolute top-0 h-full rounded-none transition-all duration-300 ${
                            isSelected 
                              ? 'bg-accent shadow-[0_0_10px_rgba(82,168,255,0.7)]' 
                              : span.status === 'error' ? 'bg-red-500/80' : 'bg-white/20'
                          }`}
                          style={{
                            left: `${span.offsetPct}%`,
                            width: `${span.widthPct}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Duration & Energy */}
                    <div className="font-mono text-xs text-right">
                      <span className="text-white/90">{span.durationUs} µs</span>
                      <span className="text-[10px] text-muted block">{span.energyUj} µJ</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT 5 COLS: Detailed Sub-Span Physics & Wear Inspector */}
          <div className="lg:col-span-5 p-6 flex flex-col justify-between bg-black/60">
            <div>
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-accent" />
                  <span className="font-mono text-xs uppercase tracking-wider text-white font-medium">
                    Phase Diagnostics
                  </span>
                </div>
                <span className="v-chip py-0.5 px-2 text-[10px] rounded-none">
                  {activeSpan.category}
                </span>
              </div>

              {/* Active Span Title */}
              <h4 className="font-display font-medium text-white text-base mb-2">
                {activeSpan.name}
              </h4>

              {/* Physics Description */}
              <p className="font-mono text-xs text-[#d1d5db] leading-relaxed mb-6 bg-white/[0.03] p-3.5 border border-white/[0.06]">
                {activeSpan.physicsDescription}
              </p>

              {/* Quantitative Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 font-mono text-xs mb-6">
                <div className="p-3 bg-black/80 border border-white/[0.08]">
                  <span className="text-[10px] text-muted uppercase block">Phase Duration</span>
                  <span className="text-lg text-white font-semibold">{activeSpan.durationUs} µs</span>
                </div>

                <div className="p-3 bg-black/80 border border-white/[0.08]">
                  <span className="text-[10px] text-muted uppercase block">Discharge Energy</span>
                  <span className="text-lg text-accent font-semibold">{activeSpan.energyUj} µJ</span>
                </div>

                <div className="p-3 bg-black/80 border border-white/[0.08]">
                  <span className="text-[10px] text-muted uppercase block">Operating Voltage</span>
                  <span className="text-lg text-white font-semibold">{activeSpan.voltageV} V</span>
                </div>

                <div className="p-3 bg-black/80 border border-white/[0.08]">
                  <span className="text-[10px] text-muted uppercase block">Peak Pulse Current</span>
                  <span className="text-lg text-white font-semibold">{activeSpan.currentA} A</span>
                </div>
              </div>

              {/* Tool Wear Impact Box */}
              <div className="p-3.5 border border-white/[0.1] bg-black/90 font-mono text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-muted uppercase">Electrode Wear Impact:</span>
                  <span className="text-xs font-semibold" style={{ color: activeRegime.color }}>
                    {activeSpan.wearImpact}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/10 mt-2">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (activeSpan.energyUj / 250) * 100)}%`,
                      backgroundColor: activeRegime.color
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Footer Summary note */}
            <div className="pt-4 mt-6 border-t border-white/[0.08] flex justify-between font-mono text-[10px] text-muted">
              <span>FREQUENCY: {activeRegime.frequencyKhz} kHz</span>
              <span>TOTAL SPAN: {activeRegime.totalSpanUs} µs</span>
            </div>
          </div>

        </div>

        {/* Global Bottom Status Bar */}
        <div className="px-6 py-3 border-t border-white/[0.12] bg-[#050507] flex flex-wrap items-center justify-between font-mono text-[11px] text-muted">
          <div className="flex items-center gap-4">
            <span>SELECTED SPAN: <span className="text-accent font-medium">{activeSpan.name}</span></span>
            <span className="hidden sm:inline text-white/30">|</span>
            <span className="hidden sm:inline">ELECTROLYTE GAP: 25 µm</span>
          </div>
          <div className="text-white/80">
            TOTAL DISCHARGE ENERGY: <span className="text-accent font-semibold">{activeRegime.spans.reduce((a, b) => a + b.energyUj, 0).toFixed(1)} µJ</span>
          </div>
        </div>

      </div>
    </section>
  );
}
