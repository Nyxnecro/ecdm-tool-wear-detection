import React, { useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FolderUp,
  RefreshCw,
  RotateCcw,
  Server,
  Terminal,
  Zap,
} from 'lucide-react';
import { BackendStatus, metrologyApi } from '@/services/api';

interface ModelCalibrationTabProps {
  imageSrc: string | null;
  fileName: string;
  trainedImagesCount: number;
  dynamicR2: string;
  dynamicRmse: string;
  dynamicAccuracy: string;
  autoTrainOnUpload: boolean;
  isTraining: boolean;
  trainingStepText: string;
  trainingProgress: number;
  trainingNotice: string | null;
  backendStatus: BackendStatus;
  onToggleAutoTrain: (checked: boolean) => void;
  onTrainActive: () => void;
  onBatchTrainFiles: (files: File[]) => void;
  onQuickSimTrain: (count: number) => void;
  onResetUntrained: () => void;
  onBackendStatusUpdate: (status: BackendStatus) => void;
}

export const ModelCalibrationTab: React.FC<ModelCalibrationTabProps> = ({
  imageSrc,
  fileName,
  trainedImagesCount,
  dynamicR2,
  dynamicRmse,
  dynamicAccuracy,
  autoTrainOnUpload,
  isTraining,
  trainingStepText,
  trainingProgress,
  trainingNotice,
  backendStatus,
  onToggleAutoTrain,
  onTrainActive,
  onBatchTrainFiles,
  onQuickSimTrain,
  onResetUntrained,
  onBackendStatusUpdate,
}) => {
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const [backendUrl, setBackendUrl] = useState<string>(metrologyApi.getBaseUrl());
  const [isCheckingBackend, setIsCheckingBackend] = useState(false);

  const handleBatchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onBatchTrainFiles(Array.from(files));
    }
    e.target.value = '';
  };

  const handleConnectBackend = async () => {
    setIsCheckingBackend(true);
    metrologyApi.setBaseUrl(backendUrl);
    const status = await metrologyApi.checkHealth();
    onBackendStatusUpdate(status);
    setIsCheckingBackend(false);
  };

  return (
    <section className="py-8 px-6 sm:px-10 max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            SUPERVISED LEARNING &amp; ENGINE CONFIG
          </div>
          <h2 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Model Calibration &amp; Backend Service
          </h2>
        </div>

        <span
          className={`v-chip py-1 px-3 text-xs font-mono font-medium rounded-none border w-fit ${
            trainedImagesCount === 0
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
              : 'border-success/40 bg-success/10 text-success'
          }`}
        >
          {trainedImagesCount === 0
            ? 'STATUS: RAW UNTRAINED MODEL'
            : `STATUS: TRAINED (${trainedImagesCount} SAMPLES)`}
        </span>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Model Training & Telemetry (7 cols) */}
        <div className="lg:col-span-7 tech-card p-6 border border-white/[0.145] bg-[#0a0a0a] space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="step-badge">Step 01</span>
              <Activity className="w-4 h-4 text-accent" />
              <div>
                <h3 className="font-display font-medium text-white text-lg">
                  XGBoost Model Calibration
                </h3>
                <p className="text-xs text-neutral-400">
                  {trainedImagesCount === 0
                    ? 'Uncalibrated baseline (0 images). Upload micrographs or run a batch demo to fit the model.'
                    : `Model calibrated on ${trainedImagesCount} laboratory electrode specimens.`}
                </p>
              </div>
            </div>
          </div>

          {/* 4 Telemetry Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
            <div className="p-3.5 bg-black/60 border border-white/[0.08]">
              <span className="text-[10px] text-neutral-400 uppercase block">Trained Images</span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-xl font-semibold text-white">{trainedImagesCount}</span>
                <span className={`text-[10px] ${trainedImagesCount > 0 ? 'text-success' : 'text-amber-400'}`}>
                  {trainedImagesCount === 0 ? 'Untrained' : 'Ingested'}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-black/60 border border-white/[0.08]">
              <span className="text-[10px] text-neutral-400 uppercase block">Model Fit (R²)</span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className={`text-xl font-semibold ${trainedImagesCount > 0 ? 'text-accent' : 'text-neutral-400'}`}>
                  {dynamicR2}
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-black/60 border border-white/[0.08]">
              <span className="text-[10px] text-neutral-400 uppercase block">Wear Error (RMSE)</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className={`text-xl font-semibold ${trainedImagesCount > 0 ? 'text-white' : 'text-neutral-400'}`}>
                  {dynamicRmse}
                </span>
                {trainedImagesCount > 0 && <span className="text-[10px] text-neutral-400">mm</span>}
              </div>
            </div>

            <div className="p-3.5 bg-black/60 border border-white/[0.08]">
              <span className="text-[10px] text-neutral-400 uppercase block">Stage Accuracy</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className={`text-xl font-semibold ${trainedImagesCount > 0 ? 'text-success' : 'text-neutral-400'}`}>
                  {trainedImagesCount === 0 ? '--' : `${dynamicAccuracy}%`}
                </span>
              </div>
            </div>
          </div>

          {/* Training Actions */}
          <div className="p-4 bg-black/50 border border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-mono text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoTrainOnUpload}
                  onChange={(e) => onToggleAutoTrain(e.target.checked)}
                  className="accent-[#52a8ff]"
                />
                <span>Auto-train when new micrograph is uploaded</span>
              </label>

              {trainedImagesCount > 0 && (
                <button
                  type="button"
                  onClick={onResetUntrained}
                  className="px-2.5 py-1 font-mono text-[11px] uppercase border border-white/20 bg-black/40 hover:bg-white/10 text-neutral-300 hover:text-white transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Untrained</span>
                </button>
              )}
            </div>

            <input
              ref={batchInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleBatchChange}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={isTraining || !imageSrc}
                onClick={onTrainActive}
                className={`btn-square text-xs py-2.5 px-3 uppercase font-mono justify-center ${
                  isTraining || !imageSrc ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <RefreshCw size={12} className={isTraining ? 'animate-spin' : ''} />
                <span>Train Active Scan</span>
              </button>

              <button
                type="button"
                disabled={isTraining}
                onClick={() => batchInputRef.current?.click()}
                className="px-3 py-2.5 font-mono text-xs uppercase border border-accent/40 bg-accent/15 hover:bg-accent/25 text-accent transition-all flex items-center justify-center gap-1.5"
              >
                <FolderUp size={13} />
                <span>Ingest Batch</span>
              </button>

              <button
                type="button"
                disabled={isTraining}
                onClick={() => onQuickSimTrain(5)}
                className="px-3 py-2.5 font-mono text-xs uppercase border border-white/20 bg-black/40 hover:bg-white/10 text-neutral-200 transition-all flex items-center justify-center gap-1.5"
              >
                <Zap size={13} className="text-amber-400" />
                <span>Quick Sim (+5)</span>
              </button>
            </div>

            <div className="font-mono text-[11px] text-neutral-400">
              Active Specimen:{' '}
              <span className="text-white">{imageSrc ? fileName : 'None (Load one in Inspection & DIP)'}</span>
            </div>
          </div>

          {/* Notices & Progress */}
          {trainedImagesCount === 0 && !isTraining && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/25 text-amber-300 font-mono text-xs">
              Raw Untrained Model: Upload micrographs in the Inspection tab or use Ingest Batch / Quick Sim (+5) to calibrate wear prediction accuracy.
            </div>
          )}

          {isTraining && (
            <div className="p-3 bg-accent/10 border border-accent/25 font-mono text-xs">
              <div className="flex justify-between items-center mb-1.5 text-accent text-[11px]">
                <span>{trainingStepText}</span>
                <span>{trainingProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${trainingProgress}%` }}
                />
              </div>
            </div>
          )}

          {trainingNotice && (
            <div className="p-3 bg-success/10 border border-success/30 text-success font-mono text-xs flex items-center gap-2">
              <CheckCircle2 size={14} className="flex-shrink-0" />
              <span>{trainingNotice}</span>
            </div>
          )}
        </div>

        {/* Right: Decoupled Python Backend Config (5 cols) */}
        <div className="lg:col-span-5 tech-card p-6 border border-white/[0.145] bg-[#0a0a0a] space-y-5 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2">
              <span className="step-badge">Step 02</span>
              <Server className="w-4 h-4 text-accent" />
              <h3 className="font-display font-medium text-white text-base">
                Python Backend Connection
              </h3>
            </div>
            <span
              className={`text-[10px] px-2 py-0.5 border ${
                backendStatus.connected
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              {backendStatus.connected ? '● FASTAPI ONLINE' : '○ STANDALONE MODE'}
            </span>
          </div>

          <div>
            <label className="text-[11px] text-neutral-400 uppercase block mb-1.5">
              FastAPI Endpoint URL
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                placeholder="http://localhost:8000"
                className="flex-1 bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-accent"
              />
              <button
                type="button"
                disabled={isCheckingBackend}
                onClick={handleConnectBackend}
                className="px-3 py-2 bg-accent/20 border border-accent/40 text-accent hover:bg-accent/30 text-xs uppercase transition-colors"
              >
                {isCheckingBackend ? 'Pinging...' : 'Connect'}
              </button>
            </div>
          </div>

          <div className="p-3.5 bg-black/60 border border-white/[0.08] space-y-2">
            <span className="text-white font-medium block">Launch Local Python Backend</span>
            <div className="flex items-center gap-2 text-accent bg-black p-2 border border-white/10 text-[11px]">
              <Terminal size={13} />
              <code>cd backend ; .\run.bat</code>
            </div>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Runs an isolated FastAPI server with OpenCV &amp; Scikit-Learn. When offline, the frontend automatically operates in Standalone HTML5 Canvas mode with zero interruption.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
