import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crop,
  FileText,
  Ruler,
  Save,
  Sliders,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ActiveAnalysisBundle,
  CropBox,
  EdgeMethod,
  ExperimentRecord,
  MorphologyOp,
  ProcessParams,
  ThresholdMode,
  ToolPassport,
  WorkspaceTab,
} from '@/types/analysis';
import { ecdmApi } from '@/services/api';
import { getWearColor } from '@/utils/wearPhysics';

interface ImageAnalysisWorkspaceProps {
  bundle: ActiveAnalysisBundle;
  tools: ToolPassport[];
  experiments: ExperimentRecord[];
  onBundleChange: (next: ActiveAnalysisBundle) => void;
  onExperimentSaved: (saved: ExperimentRecord) => Promise<void>;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const ACCEPTED_TYPES = '.png,.jpg,.jpeg,.tif,.tiff,image/png,image/jpeg,image/tiff';

type ViewerMode = 'side-by-side' | 'overlay' | 'processing' | 'grid';

export const ImageAnalysisWorkspace: React.FC<ImageAnalysisWorkspaceProps> = ({
  bundle,
  tools,
  experiments,
  onBundleChange,
  onExperimentSaved,
  onNavigateTab,
}) => {
  const freshInputRef = useRef<HTMLInputElement | null>(null);
  const usedInputRef = useRef<HTMLInputElement | null>(null);

  const [viewerMode, setViewerMode] = useState<ViewerMode>('side-by-side');
  const [showAdvancedTools, setShowAdvancedTools] = useState<boolean>(false);
  const [showDipPanel, setShowDipPanel] = useState<boolean>(true);
  const [cannyThreshold, setCannyThreshold] = useState<number>(40);
  const [edgeMethod, setEdgeMethod] = useState<EdgeMethod>('canny');
  const [thresholdMode, setThresholdMode] = useState<ThresholdMode>('otsu');
  const [manualThreshold, setManualThreshold] = useState<number>(120);
  const [morphologyMode, setMorphologyMode] = useState<MorphologyOp>('open_close');
  const [morphIterations, setMorphIterations] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [enableCrop, setEnableCrop] = useState<boolean>(false);
  const [cropBox, setCropBox] = useState<CropBox>({ x: 0.1, y: 0.05, w: 0.8, h: 0.9 });

  const [calibrationActive, setCalibrationActive] = useState<boolean>(false);
  const [calPoints, setCalPoints] = useState<{ x: number; y: number }[]>([]);
  const [calKnownMm, setCalKnownMm] = useState<number>(0.5);
  const [calMeasuredPx, setCalMeasuredPx] = useState<number | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const found = tools.find((t) => t.tool_id === bundle.toolId);
    if (found && found.initial_diameter_mm !== bundle.knownDiameterMm) {
      onBundleChange({
        ...bundle,
        knownDiameterMm: found.initial_diameter_mm,
        freshImageSrc: bundle.freshImageSrc || found.fresh_image_data || null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle.toolId]);

  const readFileAsDataUrl = (file: File, target: 'fresh' | 'used') => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      onBundleChange({
        ...bundle,
        freshImageSrc: target === 'fresh' ? dataUrl : bundle.freshImageSrc,
        usedImageSrc: target === 'used' ? dataUrl : bundle.usedImageSrc,
      });
      setStatusMessage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleImageClickForCalibration = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!calibrationActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const imgEl = e.currentTarget;
    const natW = imgEl.naturalWidth || rect.width;
    const natH = imgEl.naturalHeight || rect.height;
    const x = ((e.clientX - rect.left) / rect.width) * natW;
    const y = ((e.clientY - rect.top) / rect.height) * natH;

    const next = calPoints.length >= 2 ? [{ x, y }] : [...calPoints, { x, y }];
    setCalPoints(next);
    if (next.length === 2) {
      const dist = Math.hypot(next[1].x - next[0].x, next[1].y - next[0].y);
      setCalMeasuredPx(Number(dist.toFixed(1)));
      setCalibrationActive(false);
    }
  };

  const runAnalysis = async () => {
    if (!bundle.usedImageSrc) {
      setStatusMessage({ type: 'err', text: 'Upload a used-tool image before running analysis.' });
      return;
    }
    setIsAnalyzing(true);
    setStatusMessage(null);
    try {
      const res = await ecdmApi.analyzeImages({
        usedImageSrc: bundle.usedImageSrc,
        freshImageSrc: bundle.freshImageSrc,
        toolId: bundle.toolId,
        knownDiameterMm: bundle.knownDiameterMm,
        referencePxLength: calMeasuredPx,
        referenceMmLength: calMeasuredPx ? calKnownMm : null,
        params: bundle.params,
        cannyLow: cannyThreshold,
        processing: {
          edgeMethod,
          thresholdMode,
          manualThreshold,
          morphologyMode,
          morphIterations,
          cannyLow: cannyThreshold,
        },
        cropBox: enableCrop ? cropBox : null,
      });

      onBundleChange({
        ...bundle,
        vision: res.vision,
        classification: res.classification,
        rul: res.rul,
      });
      setViewerMode((prev) => (prev === 'processing' ? 'processing' : 'overlay'));
      setStatusMessage({
        type: 'ok',
        text: `Analysis complete (${res.vision.calibration_mode} scale).`,
      });
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err?.message || 'Image analysis failed.' });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveExperiment = async () => {
    if (!bundle.vision || !bundle.classification || !bundle.rul) {
      setStatusMessage({ type: 'err', text: 'Run image analysis first before saving.' });
      return;
    }
    if (!bundle.experimentId.trim() || !bundle.toolId.trim()) {
      setStatusMessage({ type: 'err', text: 'Tool ID and Experiment ID are required.' });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);
    try {
      const record: ExperimentRecord = {
        experiment_id: bundle.experimentId.trim(),
        tool_id: bundle.toolId.trim(),
        experiment_date: bundle.experimentDate,
        fresh_image_data: bundle.freshImageSrc,
        used_image_data: bundle.usedImageSrc,
        overlay_image_data: bundle.vision.wear_overlay_b64,
        machining_duration_min: bundle.params.machiningTime,
        voltage_v: bundle.params.voltage,
        duty_cycle: bundle.params.dutyCycle,
        pulse_on_us: bundle.params.pulseOn,
        electrolyte_wt_pct: bundle.params.electrolyte,
        feed_rate_um_s: bundle.params.feedRate,
        calibration_scale_mm_per_px: bundle.vision.calibration_scale_mm_per_px,
        calibration_mode: bundle.vision.calibration_mode,
        initial_diameter_mm: bundle.vision.initial_diameter_mm,
        used_diameter_mm: bundle.vision.used_diameter_mm,
        diameter_reduction_mm: bundle.vision.diameter_reduction_mm,
        tip_recession_mm: bundle.vision.tip_recession_mm,
        corner_rounding_um: bundle.vision.corner_rounding_um,
        side_taper_deg: bundle.vision.side_taper_deg,
        wear_volume_mm3: bundle.vision.wear_volume_mm3,
        wear_percentage: bundle.vision.wear_percentage,
        roughness_ra_um: bundle.vision.roughness_ra,
        ai_classification: bundle.classification.ai_classification,
        classification_confidence: bundle.classification.classification_confidence,
        predicted_wear_mm: bundle.classification.predicted_wear_mm,
        rul_remaining_min: bundle.rul.estimated_remaining_min,
        rul_percentage: bundle.rul.rul_percentage,
        rul_method: bundle.rul.rul_method,
        maintenance_action: bundle.rul.maintenance_action,
        maintenance_priority: bundle.rul.maintenance_priority,
        maintenance_reason: bundle.rul.maintenance_reason,
        characteristics: bundle.vision.characteristics,
        notes: bundle.notes,
        is_sample: false,
      };
      await onExperimentSaved(record);
      setStatusMessage({
        type: 'ok',
        text: `Saved experiment "${record.experiment_id}" to database.`,
      });
    } catch (err: any) {
      setStatusMessage({ type: 'err', text: err?.message || 'Failed to save experiment.' });
    } finally {
      setIsSaving(false);
    }
  };

  const lastToolExp = experiments.find((e) => e.tool_id === bundle.toolId) || null;
  const updateParam = (key: keyof ProcessParams, val: number) => {
    onBundleChange({ ...bundle, params: { ...bundle.params, [key]: val } });
  };

  return (
    <section className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
          Tool Image Analysis
        </h1>
        <p className="text-sm text-neutral-400 mt-1">
          Compare fresh and used tool micrographs, measure wear, and classify electrode condition.
        </p>
      </div>

      {/* STEP 1: SETUP & UPLOAD */}
      <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-white">1. Experiment Setup &amp; Image Upload</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowDipPanel((v) => !v)}
              className="text-xs text-accent flex items-center gap-1 hover:underline"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Image Processing (Canny / Sobel / Erosion / Threshold)</span>
              {showDipPanel ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowAdvancedTools((v) => !v)}
              className="text-xs text-neutral-300 flex items-center gap-1 hover:text-white"
            >
              <span>Calibration &amp; Crop</span>
              {showAdvancedTools ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="text-neutral-400 block mb-1">Tool ID</label>
            <input
              list="tool-list"
              value={bundle.toolId}
              onChange={(e) => onBundleChange({ ...bundle, toolId: e.target.value })}
              className="w-full bg-black border border-white/15 px-3 py-2 font-mono text-white focus:outline-none focus:border-accent"
            />
            <datalist id="tool-list">
              {tools.map((t) => (
                <option key={t.tool_id} value={t.tool_id} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Experiment ID</label>
            <input
              type="text"
              value={bundle.experimentId}
              onChange={(e) => onBundleChange({ ...bundle, experimentId: e.target.value })}
              className="w-full bg-black border border-white/15 px-3 py-2 font-mono text-white focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Date</label>
            <input
              type="date"
              value={bundle.experimentDate}
              onChange={(e) => onBundleChange({ ...bundle, experimentDate: e.target.value })}
              className="w-full bg-black border border-white/15 px-3 py-2 font-mono text-white focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Initial Diameter (mm)</label>
            <input
              type="number"
              step="0.01"
              min="0.05"
              value={bundle.knownDiameterMm}
              onChange={(e) => onBundleChange({ ...bundle, knownDiameterMm: Number(e.target.value) || 0.5 })}
              className="w-full bg-black border border-white/15 px-3 py-2 font-mono text-white focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Side-by-side Upload Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            onClick={() => freshInputRef.current?.click()}
            className="border border-dashed border-white/15 hover:border-accent bg-black/40 p-3.5 cursor-pointer flex items-center justify-between gap-3"
          >
            <input
              ref={freshInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) readFileAsDataUrl(f, 'fresh');
                e.target.value = '';
              }}
            />
            <div className="flex items-center gap-3 min-w-0">
              {bundle.freshImageSrc ? (
                <img src={bundle.freshImageSrc} alt="Fresh" className="w-10 h-10 object-contain bg-black border border-white/10" />
              ) : (
                <div className="w-10 h-10 bg-white/[0.04] border border-white/10 flex items-center justify-center text-[#38bdf8]">
                  <Upload className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">Fresh Reference Image</div>
                <div className="text-xs text-neutral-400 truncate">
                  {bundle.freshImageSrc ? 'Loaded (click to replace)' : 'Optional — PNG, JPG, TIFF'}
                </div>
              </div>
            </div>
            {bundle.freshImageSrc && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBundleChange({ ...bundle, freshImageSrc: null });
                }}
                className="text-xs text-neutral-400 hover:text-red-400 px-2"
              >
                Clear
              </button>
            )}
          </div>

          <div
            onClick={() => usedInputRef.current?.click()}
            className="border border-dashed border-white/15 hover:border-accent bg-black/40 p-3.5 cursor-pointer flex items-center justify-between gap-3"
          >
            <input
              ref={usedInputRef}
              type="file"
              accept={ACCEPTED_TYPES}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) readFileAsDataUrl(f, 'used');
                e.target.value = '';
              }}
            />
            <div className="flex items-center gap-3 min-w-0">
              {bundle.usedImageSrc ? (
                <img src={bundle.usedImageSrc} alt="Used" className="w-10 h-10 object-contain bg-black border border-white/10" />
              ) : (
                <div className="w-10 h-10 bg-white/[0.04] border border-white/10 flex items-center justify-center text-accent">
                  <Camera className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">Used Tool Image (Required)</div>
                <div className="text-xs text-neutral-400 truncate">
                  {bundle.usedImageSrc ? 'Loaded (click to replace)' : 'Upload post-experiment scan'}
                </div>
              </div>
            </div>
            {bundle.usedImageSrc && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBundleChange({ ...bundle, usedImageSrc: null });
                }}
                className="text-xs text-neutral-400 hover:text-red-400 px-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Image Processing Pipeline Controls */}
        {showDipPanel && (
          <div className="p-4 bg-black/50 border border-white/[0.08] space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                Image Processing Pipeline (OpenCV / Canvas)
              </span>
              <span className="text-[11px] text-neutral-400">
                Outputs feed edge detection, contour segmentation &amp; 4-stage inspection
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1. Edge Detection Method */}
              <div className="space-y-2">
                <label className="text-neutral-300 font-medium block">Edge Detector</label>
                <div className="grid grid-cols-3 border border-white/15 bg-black p-0.5 text-[11px]">
                  {[
                    { id: 'canny', label: 'Canny' },
                    { id: 'sobel', label: 'Sobel' },
                    { id: 'combined', label: 'Combined' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEdgeMethod(opt.id as EdgeMethod)}
                      className={`py-1.5 transition-colors ${
                        edgeMethod === opt.id
                          ? 'bg-accent text-black font-semibold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-neutral-400 text-[11px]">Canny sensitivity</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="15"
                      max="80"
                      value={cannyThreshold}
                      onChange={(e) => setCannyThreshold(Number(e.target.value))}
                      className="w-24 accent-[#52a8ff]"
                    />
                    <span className="font-mono text-white w-6 text-right">{cannyThreshold}</span>
                  </div>
                </div>
              </div>

              {/* 2. Thresholding Mode */}
              <div className="space-y-2">
                <label className="text-neutral-300 font-medium block">Thresholding</label>
                <div className="grid grid-cols-3 border border-white/15 bg-black p-0.5 text-[11px]">
                  {[
                    { id: 'otsu', label: 'Otsu Auto' },
                    { id: 'manual', label: 'Manual' },
                    { id: 'adaptive', label: 'Adaptive' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setThresholdMode(opt.id as ThresholdMode)}
                      className={`py-1.5 transition-colors ${
                        thresholdMode === opt.id
                          ? 'bg-accent text-black font-semibold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {thresholdMode === 'manual' ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-neutral-400 text-[11px]">Binary cutoff</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="20"
                        max="235"
                        value={manualThreshold}
                        onChange={(e) => setManualThreshold(Number(e.target.value))}
                        className="w-24 accent-[#52a8ff]"
                      />
                      <span className="font-mono text-white w-7 text-right">{manualThreshold}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-neutral-500 pt-1">
                    {thresholdMode === 'otsu'
                      ? 'Automatic histogram threshold separation.'
                      : 'Local mean neighborhood thresholding.'}
                  </div>
                )}
              </div>

              {/* 3. Morphological Filter */}
              <div className="space-y-2">
                <label className="text-neutral-300 font-medium block">Morphology Filter</label>
                <div className="grid grid-cols-4 border border-white/15 bg-black p-0.5 text-[11px]">
                  {[
                    { id: 'open_close', label: 'Open+Close' },
                    { id: 'erosion', label: 'Erosion' },
                    { id: 'dilation', label: 'Dilation' },
                    { id: 'none', label: 'None' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMorphologyMode(opt.id as MorphologyOp)}
                      className={`py-1.5 px-1 transition-colors truncate ${
                        morphologyMode === opt.id
                          ? 'bg-accent text-black font-semibold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {morphologyMode !== 'none' ? (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-neutral-400 text-[11px]">Kernel iterations</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="4"
                        value={morphIterations}
                        onChange={(e) => setMorphIterations(Number(e.target.value))}
                        className="w-24 accent-[#52a8ff]"
                      />
                      <span className="font-mono text-white w-4 text-right">{morphIterations}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-neutral-500 pt-1">
                    Raw threshold mask without erosion or dilation.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Calibration / Crop Drawer */}
        {showAdvancedTools && (
          <div className="p-4 bg-black/50 border border-white/[0.08] space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setEnableCrop((v) => !v)}
                className={`px-3 py-1.5 border flex items-center gap-1.5 ${
                  enableCrop ? 'border-accent bg-accent/15 text-accent' : 'border-white/15 text-neutral-300'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>{enableCrop ? 'Crop Enabled' : 'Enable Crop'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCalibrationActive((v) => !v);
                  setCalPoints([]);
                  setViewerMode('side-by-side');
                }}
                className={`px-3 py-1.5 border flex items-center gap-1.5 ${
                  calibrationActive ? 'border-amber-400 bg-amber-500/15 text-amber-300' : 'border-white/15 text-neutral-300'
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>
                  {calibrationActive
                    ? `Click 2 points on image (${calPoints.length}/2)`
                    : calMeasuredPx
                      ? `Calibrated: ${calKnownMm} mm = ${calMeasuredPx} px`
                      : 'Calibrate by 2 Points'}
                </span>
              </button>

              {calMeasuredPx && (
                <div className="inline-flex items-center gap-2">
                  <span className="text-neutral-400">Known length (mm):</span>
                  <input
                    type="number"
                    step="0.05"
                    value={calKnownMm}
                    onChange={(e) => setCalKnownMm(Number(e.target.value) || 0.5)}
                    className="w-16 bg-black border border-white/15 px-2 py-1 text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCalMeasuredPx(null);
                      setCalPoints([]);
                    }}
                    className="text-neutral-400 hover:text-red-400"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>

            {enableCrop && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/[0.06] font-mono text-[11px]">
                <div>
                  <span className="text-neutral-400 block">Left ({Math.round(cropBox.x * 100)}%)</span>
                  <input type="range" min="0" max="0.5" step="0.05" value={cropBox.x} onChange={(e) => setCropBox({ ...cropBox, x: Number(e.target.value) })} className="w-full accent-[#52a8ff]" />
                </div>
                <div>
                  <span className="text-neutral-400 block">Top ({Math.round(cropBox.y * 100)}%)</span>
                  <input type="range" min="0" max="0.5" step="0.05" value={cropBox.y} onChange={(e) => setCropBox({ ...cropBox, y: Number(e.target.value) })} className="w-full accent-[#52a8ff]" />
                </div>
                <div>
                  <span className="text-neutral-400 block">Width ({Math.round(cropBox.w * 100)}%)</span>
                  <input type="range" min="0.2" max="1" step="0.05" value={cropBox.w} onChange={(e) => setCropBox({ ...cropBox, w: Number(e.target.value) })} className="w-full accent-[#52a8ff]" />
                </div>
                <div>
                  <span className="text-neutral-400 block">Height ({Math.round(cropBox.h * 100)}%)</span>
                  <input type="range" min="0.2" max="1" step="0.05" value={cropBox.h} onChange={(e) => setCropBox({ ...cropBox, h: Number(e.target.value) })} className="w-full accent-[#52a8ff]" />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {statusMessage ? (
            <div
              className={`text-xs flex items-center gap-2 ${
                statusMessage.type === 'ok' ? 'text-success' : 'text-red-400'
              }`}
            >
              {statusMessage.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{statusMessage.text}</span>
            </div>
          ) : (
            <span className="text-xs text-neutral-400">
              Upload at least a used tool image to start wear detection.
            </span>
          )}

          <button
            type="button"
            disabled={isAnalyzing || !bundle.usedImageSrc}
            onClick={runAnalysis}
            className={`btn-square text-xs py-2.5 px-5 font-medium ${
              isAnalyzing || !bundle.usedImageSrc ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Images'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* STEP 2: VISUAL INSPECTION & RESULTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Clean Image Viewer */}
        <div className="lg:col-span-7 tech-card p-5 bg-[#0a0a0a] border border-white/[0.1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex border border-white/15 bg-black p-0.5 text-xs">
              {[
                { id: 'side-by-side', label: 'Fresh vs Used' },
                { id: 'overlay', label: 'Wear Overlay' },
                { id: 'processing', label: 'Processing Stages' },
                { id: 'grid', label: 'All 4 Views' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewerMode(m.id as ViewerMode)}
                  className={`px-3 py-1 transition-colors ${
                    viewerMode === m.id ? 'bg-white text-black font-medium' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center border border-white/15 bg-black font-mono text-xs">
              <button type="button" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))} className="px-2 py-1 text-neutral-300 hover:bg-white/10">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-white">{zoom.toFixed(1)}x</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))} className="px-2 py-1 text-neutral-300 hover:bg-white/10">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {viewerMode === 'side-by-side' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#050505] border border-white/[0.08] p-3">
                <div className="text-xs text-[#38bdf8] font-medium mb-2">Fresh Reference</div>
                <div className="aspect-square overflow-auto flex items-center justify-center bg-black">
                  {bundle.freshImageSrc ? (
                    <img
                      src={bundle.freshImageSrc}
                      alt="Fresh reference"
                      onClick={handleImageClickForCalibration}
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                      className={`max-w-full max-h-full object-contain ${calibrationActive ? 'cursor-crosshair' : ''}`}
                    />
                  ) : (
                    <span className="text-xs text-neutral-500">No fresh reference</span>
                  )}
                </div>
              </div>
              <div className="bg-[#050505] border border-white/[0.08] p-3">
                <div className="text-xs text-white font-medium mb-2">Used Tool</div>
                <div className="aspect-square overflow-auto flex items-center justify-center bg-black">
                  {bundle.usedImageSrc ? (
                    <img
                      src={bundle.usedImageSrc}
                      alt="Used tool"
                      onClick={handleImageClickForCalibration}
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                      className={`max-w-full max-h-full object-contain ${calibrationActive ? 'cursor-crosshair ring-1 ring-amber-400' : ''}`}
                    />
                  ) : (
                    <span className="text-xs text-neutral-500">Upload used tool image</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {viewerMode === 'overlay' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#050505] border border-white/[0.08] p-3">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-red-400 font-medium">Wear Region Overlay</span>
                  <span className="font-mono text-[11px] text-neutral-400">Cyan=Fresh • Red=Loss</span>
                </div>
                <div className="aspect-square overflow-auto flex items-center justify-center bg-black">
                  {bundle.vision?.wear_overlay_b64 ? (
                    <img
                      src={bundle.vision.wear_overlay_b64}
                      alt="Wear overlay"
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-neutral-500">Click Analyze Images to generate</span>
                  )}
                </div>
              </div>
              <div className="bg-[#050505] border border-white/[0.08] p-3">
                <div className="text-xs text-accent font-medium mb-2">Detected Tool Boundaries</div>
                <div className="aspect-square overflow-auto flex items-center justify-center bg-black">
                  {bundle.vision?.edge_overlay_b64 ? (
                    <img
                      src={bundle.vision.edge_overlay_b64}
                      alt="Edge map"
                      style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-neutral-500">Click Analyze Images to generate</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {viewerMode === 'processing' && (
            <div className="space-y-3">
              {bundle.vision?.processing_summary && (
                <div className="px-3 py-1.5 bg-black/70 border border-white/[0.08] font-mono text-[11px] text-accent flex items-center justify-between gap-2">
                  <span>{bundle.vision.processing_summary}</span>
                  <span className="text-neutral-500">4-Stage DIP Output</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    label: '1. Threshold + Morphology Mask',
                    sub: `${thresholdMode.toUpperCase()} • ${morphologyMode.replace('_', '+').toUpperCase()}`,
                    src: bundle.vision?.threshold_b64,
                  },
                  {
                    label: '2. Canny Edge Map',
                    sub: `Low=${cannyThreshold}`,
                    src: bundle.vision?.canny_b64,
                  },
                  {
                    label: '3. Sobel Gradient Magnitude',
                    sub: '3×3 Gx/Gy Magnitude',
                    src: bundle.vision?.sobel_b64,
                  },
                  {
                    label: '4. Active Edge Boundaries',
                    sub: `${edgeMethod.toUpperCase()} Contour`,
                    src: bundle.vision?.edge_overlay_b64,
                  },
                ].map((stage) => (
                  <div key={stage.label} className="bg-[#050505] border border-white/[0.08] p-2.5">
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-white font-medium">{stage.label}</span>
                      <span className="font-mono text-[10px] text-neutral-400">{stage.sub}</span>
                    </div>
                    <div className="aspect-square bg-black flex items-center justify-center overflow-auto">
                      {stage.src ? (
                        <img
                          src={stage.src}
                          alt={stage.label}
                          style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] text-neutral-500">
                          Click Analyze Images to generate
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {viewerMode === 'grid' && (
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Fresh Reference', src: bundle.freshImageSrc },
                { label: 'Used Tool', src: bundle.usedImageSrc },
                { label: 'Edge Map', src: bundle.vision?.edge_overlay_b64 },
                { label: 'Wear Overlay', src: bundle.vision?.wear_overlay_b64 },
              ].map((panel) => (
                <div key={panel.label} className="bg-[#050505] border border-white/[0.08] p-2.5">
                  <div className="text-[11px] text-neutral-300 mb-1.5">{panel.label}</div>
                  <div className="aspect-square bg-black flex items-center justify-center overflow-hidden">
                    {panel.src ? (
                      <img src={panel.src} alt={panel.label} style={{ transform: `scale(${zoom})` }} className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-neutral-500">--</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 5 Cols: Clean Measurement Table + Classification */}
        <div className="lg:col-span-5 tech-card p-5 bg-[#0a0a0a] border border-white/[0.1] space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="font-display font-medium text-white text-base">
              Wear Results &amp; Classification
            </h2>
            {bundle.vision && (
              <span
                className={`px-2 py-0.5 font-mono text-[10px] uppercase border ${
                  bundle.vision.calibration_mode === 'calibrated'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                {bundle.vision.calibration_mode}
              </span>
            )}
          </div>

          {bundle.vision && bundle.classification && bundle.rul ? (
            <div className="space-y-4">
              {/* Primary Verdict */}
              <div className="p-3.5 bg-black/60 border border-white/[0.08] flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 block">Classification</span>
                  <span
                    className="text-lg font-semibold"
                    style={{ color: getWearColor(bundle.classification.ai_classification) }}
                  >
                    {bundle.classification.ai_classification}
                  </span>
                </div>
                <div className="text-right font-mono">
                  <span className="text-xs text-neutral-400 block">
                    {bundle.vision.effective_wear_mm !== undefined &&
                    bundle.vision.effective_wear_mm > bundle.vision.tip_recession_mm + 0.005
                      ? 'Effective Wear'
                      : 'Tip Recession'}
                  </span>
                  <span className="text-lg font-semibold text-white">
                    {(bundle.vision.effective_wear_mm ?? bundle.vision.tip_recession_mm).toFixed(3)} mm
                  </span>
                </div>
              </div>

              {/* Clean Measurement Table */}
              <div className="divide-y divide-white/[0.06] text-xs">
                {[
                  ['Initial / Used Diameter', `${bundle.vision.initial_diameter_mm.toFixed(3)} → ${bundle.vision.used_diameter_mm.toFixed(3)} mm`],
                  ['Diameter Reduction', `${bundle.vision.diameter_reduction_mm.toFixed(3)} mm`],
                  ['Corner Rounding', `${bundle.vision.corner_rounding_um.toFixed(1)} µm`],
                  ['Flank Taper / Roughness', `${bundle.vision.side_taper_deg}° / ${bundle.vision.roughness_ra} µm`],
                  ['Material Loss / Wear %', `${bundle.vision.visible_material_loss_pct.toFixed(1)}% / ${bundle.vision.wear_percentage.toFixed(1)}%`],
                  [
                    'Confidence',
                    bundle.classification.classification_confidence !== null
                      ? `${bundle.classification.classification_confidence}%`
                      : 'Rule-based baseline',
                  ],
                  [
                    'Previous Run',
                    lastToolExp
                      ? `${lastToolExp.experiment_id}: ${lastToolExp.tip_recession_mm.toFixed(3)} mm`
                      : 'First run for this tool',
                  ],
                ].map(([k, v]) => (
                  <div key={k} className="py-2 flex justify-between gap-2">
                    <span className="text-neutral-400">{k}</span>
                    <span className="font-mono text-white font-medium text-right">{v}</span>
                  </div>
                ))}
              </div>

              {/* Characteristics */}
              <div className="flex flex-wrap gap-1.5">
                {bundle.vision.characteristics.map((c) => (
                  <span key={c} className="px-2 py-0.5 text-[11px] bg-white/[0.04] border border-white/10 text-neutral-300">
                    {c}
                  </span>
                ))}
              </div>

              {/* Maintenance Advice */}
              <div className="p-3 bg-black/70 border border-accent/30 text-xs space-y-1">
                <div className="text-accent font-medium">
                  Recommendation ({bundle.rul.maintenance_priority} Priority)
                </div>
                <div className="text-white font-semibold">{bundle.rul.maintenance_action}</div>
                <p className="text-neutral-400 text-[11px] leading-snug">{bundle.rul.maintenance_reason}</p>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-neutral-500">
              Results will appear here after clicking &quot;Analyze Images&quot;.
            </div>
          )}
        </div>
      </div>

      {/* STEP 3: PARAMETERS & SAVE */}
      <div className="tech-card p-5 bg-[#0a0a0a] border border-white/[0.1] space-y-4">
        <span className="text-xs font-medium text-white block">
          3. Machining Parameters &amp; Save Experiment
        </span>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="text-neutral-400 block mb-1">Duration (min)</label>
            <input type="number" min="0" value={bundle.params.machiningTime} onChange={(e) => updateParam('machiningTime', Number(e.target.value) || 0)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Voltage (V)</label>
            <input type="number" min="10" max="120" value={bundle.params.voltage} onChange={(e) => updateParam('voltage', Number(e.target.value) || 55)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Duty Cycle (%)</label>
            <input type="number" min="10" max="95" value={Math.round(bundle.params.dutyCycle * 100)} onChange={(e) => updateParam('dutyCycle', (Number(e.target.value) || 50) / 100)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Pulse-On (µs)</label>
            <input type="number" min="5" max="200" value={bundle.params.pulseOn} onChange={(e) => updateParam('pulseOn', Number(e.target.value) || 50)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Electrolyte (%)</label>
            <input type="number" min="5" max="40" value={bundle.params.electrolyte} onChange={(e) => updateParam('electrolyte', Number(e.target.value) || 20)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
          <div>
            <label className="text-neutral-400 block mb-1">Feed (µm/s)</label>
            <input type="number" min="1" max="50" step="0.5" value={bundle.params.feedRate} onChange={(e) => updateParam('feedRate', Number(e.target.value) || 10)} className="w-full bg-black border border-white/15 px-2.5 py-2 font-mono text-white" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={bundle.notes}
            onChange={(e) => onBundleChange({ ...bundle, notes: e.target.value })}
            placeholder="Optional notes (workpiece material, hole quality, magnification)..."
            className="flex-1 bg-black border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-accent"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSaving || !bundle.vision}
              onClick={handleSaveExperiment}
              className={`btn-square py-2 px-4 text-xs font-medium ${
                isSaving || !bundle.vision ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Experiment'}</span>
            </button>
            <button type="button" onClick={() => onNavigateTab('rul')} className="btn-ghost py-2 px-3 text-xs">
              RUL &amp; Plan
            </button>
            <button type="button" onClick={() => onNavigateTab('reports')} className="btn-ghost py-2 px-3 text-xs">
              <FileText className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
