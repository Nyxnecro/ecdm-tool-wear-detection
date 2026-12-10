import React from 'react';
import { Camera, Sliders } from 'lucide-react';
import { MetricState, MorphologyMode, ProcessedImages } from '@/types/analysis';

interface DipViewportProps {
  images: ProcessedImages;
  metrics: MetricState;
  morphologyMode: MorphologyMode;
  cannyThreshold: number;
  onMorphologyChange: (mode: MorphologyMode) => void;
  onThresholdChange: (threshold: number) => void;
}

const MORPHOLOGY_OPTIONS: { id: MorphologyMode; label: string; activeClass: string }[] = [
  { id: 'standard', label: 'Standard Edge', activeClass: 'bg-accent/15 border-accent text-accent' },
  { id: 'dilation', label: 'Dilate (+2px)', activeClass: 'bg-success/15 border-success text-success' },
  { id: 'erosion', label: 'Erode (-2px)', activeClass: 'bg-red-500/15 border-red-500 text-red-400' },
  { id: 'binary', label: 'Binary Mask', activeClass: 'bg-white/20 border-white text-white' },
];

export const DipViewport: React.FC<DipViewportProps> = ({
  images,
  metrics,
  morphologyMode,
  cannyThreshold,
  onMorphologyChange,
  onThresholdChange,
}) => {
  return (
    <div className="tech-card p-5 sm:p-6 border border-white/[0.145] bg-[#0a0a0a] h-full flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <span className="step-badge">Step 02</span>
          <Camera className="w-4 h-4 text-accent" />
          <div>
            <h3 className="font-display font-medium text-white text-base sm:text-lg leading-tight">
              Visual Edge &amp; Surface Inspection
            </h3>
            <p className="text-[11px] text-neutral-400">
              Four-stage image processing comparing raw scan, edges, surface craters, and CAD baseline
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MORPHOLOGY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onMorphologyChange(opt.id)}
              className={`px-2.5 py-1 font-mono text-[11px] border transition-all ${
                morphologyMode === opt.id
                  ? opt.activeClass
                  : 'bg-black/40 border-white/[0.12] text-muted hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sensitivity Control */}
      <div className="mb-5 px-3.5 py-2.5 bg-black/40 border border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2 text-muted text-[11px]">
          <Sliders className="w-3.5 h-3.5 text-accent" />
          <span>EDGE DETECTION SENSITIVITY:</span>
          <span className="text-white font-semibold">{cannyThreshold}</span>
        </div>
        <div className="w-full sm:w-1/2 flex items-center gap-2.5">
          <span className="text-[10px] text-muted">High Detail (15)</span>
          <input
            type="range"
            min="15"
            max="80"
            value={cannyThreshold}
            onChange={(e) => onThresholdChange(Number(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded appearance-none cursor-pointer accent-[#52a8ff]"
          />
          <span className="text-[10px] text-muted">Clean Edges (80)</span>
        </div>
      </div>

      {/* 2x2 Clear Viewport Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
        {/* Panel 1 */}
        <div className="bg-black/80 border border-white/[0.08] p-3 flex flex-col">
          <div className="flex justify-between items-center font-mono text-[11px] text-neutral-300 mb-2">
            <span className="font-semibold">1. Original Micrograph</span>
            <span className="text-neutral-400 text-[10px]">Input Frame</span>
          </div>
          <div className="w-full aspect-square bg-[#050505] border border-white/5 flex items-center justify-center overflow-hidden">
            <img src={images.original} alt="Original electrode scan" className="w-full h-full object-contain" />
          </div>
          <p className="text-[11px] text-neutral-400 mt-2">
            Unprocessed optical or SEM view of the micro-electrode tip.
          </p>
        </div>

        {/* Panel 2 */}
        <div className="bg-black/80 border border-white/[0.08] p-3 flex flex-col">
          <div className="flex justify-between items-center font-mono text-[11px] text-neutral-300 mb-2">
            <span className="font-semibold truncate">2. Edge Profile ({morphologyMode})</span>
            <span className="text-accent text-[10px]">{metrics.edgeDensity}% Edge</span>
          </div>
          <div className="w-full aspect-square bg-[#050505] border border-white/5 flex items-center justify-center overflow-hidden">
            <img src={images.edge} alt="Edge detection and morphology" className="w-full h-full object-contain" />
          </div>
          <p className="text-[11px] text-neutral-400 mt-2">
            Highlights boundary wear, rounded corners, and surface cracks.
          </p>
        </div>

        {/* Panel 3 */}
        <div className="bg-black/80 border border-white/[0.08] p-3 flex flex-col">
          <div className="flex justify-between items-center font-mono text-[11px] text-neutral-300 mb-2">
            <span className="font-semibold">3. Roughness Heatmap</span>
            <span className="text-[#f59e0b] text-[10px]">Ra: {metrics.roughnessIndex} µm</span>
          </div>
          <div className="w-full aspect-square bg-[#050505] border border-white/5 flex items-center justify-center overflow-hidden">
            <img src={images.heatmap} alt="Surface roughness heatmap" className="w-full h-full object-contain" />
          </div>
          <p className="text-[11px] text-neutral-400 mt-2">
            Warm colors mark intense spark pitting and rough crater zones.
          </p>
        </div>

        {/* Panel 4 */}
        <div className="bg-black/80 border border-white/[0.08] p-3 flex flex-col">
          <div className="flex justify-between items-center font-mono text-[11px] text-neutral-300 mb-2">
            <span className="font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: metrics.color }} />
              <span>4. CAD vs. Worn Overlay</span>
            </span>
            <span className="text-red-400 text-[10px]">ΔL: {metrics.wearMm.toFixed(3)} mm</span>
          </div>
          <div className="w-full aspect-square bg-[#050505] border border-white/5 flex items-center justify-center overflow-hidden relative">
            <img src={images.contour} alt="CAD reference vs worn contour" className="w-full h-full object-contain" />
          </div>
          <div className="flex justify-between items-center font-mono text-[10px] text-neutral-400 mt-2">
            <span className="text-[#38bdf8]">Cyan = Ideal CAD</span>
            <span className="text-red-400">Red = Eroded Loss</span>
            <span style={{ color: metrics.color }}>Line = Worn Edge</span>
          </div>
        </div>
      </div>
    </div>
  );
};
