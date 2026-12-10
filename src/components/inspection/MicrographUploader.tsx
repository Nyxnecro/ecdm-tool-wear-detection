import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, Sparkles, X } from 'lucide-react';

interface SampleSpecimen {
  label: string;
  badgeColor: string;
  src: string;
  fileName: string;
}

const SAMPLE_SPECIMENS: SampleSpecimen[] = [
  {
    label: 'Fresh Tool',
    badgeColor: '#4ade80',
    src: './images/fresh_tool_electrode.png',
    fileName: 'fresh_tool_electrode.png',
  },
  {
    label: 'Normal Wear',
    badgeColor: '#52a8ff',
    src: './images/normal_wear_electrode.png',
    fileName: 'normal_wear_electrode.png',
  },
  {
    label: 'Critical Wear',
    badgeColor: '#ef4444',
    src: './images/critical_wear_electrode.png',
    fileName: 'critical_wear_electrode.png',
  },
];

interface MicrographUploaderProps {
  imageSrc: string | null;
  fileName: string;
  fileResolution: string;
  isProcessing: boolean;
  onFilesSelected: (files: File[]) => void;
  onSampleSelect: (src: string, fileName: string) => void;
  onClear: () => void;
}

export const MicrographUploader: React.FC<MicrographUploaderProps> = ({
  imageSrc,
  fileName,
  fileResolution,
  isProcessing,
  onFilesSelected,
  onSampleSelect,
  onClear,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFilesSelected(Array.from(files));
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      onFilesSelected(Array.from(files));
    }
  };

  return (
    <div className="tech-card p-5 mb-6 border border-white/[0.145] bg-[#09090b]">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="step-badge">Step 01</span>
          <h3 className="font-display font-medium text-white text-sm sm:text-base">
            Load Electrode Microscope Image
          </h3>
        </div>
        <span className="font-mono text-[11px] text-neutral-400 hidden sm:inline">
          Upload your own scan or test with a sample scan
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Drag & Drop Upload Box (7 cols) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`lg:col-span-7 border border-dashed px-5 py-4 cursor-pointer transition-all duration-200 flex items-center gap-4 ${
            isDragging
              ? 'border-accent bg-accent/10 shadow-[0_0_20px_rgba(82,168,255,0.2)]'
              : 'border-white/[0.15] bg-black/50 hover:border-white/30 hover:bg-black/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="w-11 h-11 flex-shrink-0 bg-white/[0.04] border border-white/10 flex items-center justify-center text-accent">
            <Upload className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display font-medium text-white text-sm sm:text-base truncate">
              Drop Micrograph Here or Click to Browse
            </p>
            <p className="text-xs text-neutral-400 mt-0.5 truncate">
              Supports single or batch optical / SEM electrode images (PNG, JPG, TIFF, BMP)
            </p>
          </div>
          <span className="hidden sm:inline-flex px-3 py-1.5 text-[10px] border border-accent/35 bg-accent/10 text-accent font-mono uppercase flex-shrink-0">
            Select File(s)
          </span>
        </div>

        {/* Right: Quick Samples + Loaded File Info (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-black/60 border border-white/[0.08]">
            <span className="font-mono text-[10px] text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-accent" />
              <span>Try Sample:</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SAMPLE_SPECIMENS.map((sample) => {
                const isActive = fileName === sample.fileName;
                return (
                  <button
                    key={sample.fileName}
                    type="button"
                    onClick={() => onSampleSelect(sample.src, sample.fileName)}
                    className={`px-2.5 py-1 font-mono text-[10.5px] border transition-all flex items-center gap-1.5 ${
                      isActive
                        ? 'border-accent bg-accent/15 text-white'
                        : 'border-white/[0.12] bg-black/50 text-neutral-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: sample.badgeColor }}
                    />
                    <span>{sample.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="px-3 py-2.5 bg-black/80 border border-white/[0.12] flex items-center justify-between font-mono text-xs">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <ImageIcon
                className={`w-3.5 h-3.5 flex-shrink-0 ${imageSrc ? 'text-accent' : 'text-neutral-500'}`}
              />
              <span
                className={`text-xs truncate ${
                  imageSrc ? 'text-white font-medium' : 'text-neutral-400 italic'
                }`}
              >
                {isProcessing ? 'Analyzing image...' : imageSrc ? fileName : 'No image loaded yet'}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="px-2 py-0.5 text-[10px] border border-white/[0.08] bg-[#141416] text-neutral-300">
                {fileResolution}
              </span>
              {imageSrc && (
                <button
                  type="button"
                  onClick={onClear}
                  className="p-1 text-neutral-400 hover:text-red-400 border border-white/10 hover:border-red-500/40 transition-colors"
                  title="Clear active micrograph"
                  aria-label="Clear active micrograph"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
