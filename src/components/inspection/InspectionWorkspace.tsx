import React from 'react';
import { MetricState, MorphologyMode, ProcessParams, ProcessedImages, WorkspaceTab } from '@/types/analysis';
import { MicrographUploader } from '@/components/inspection/MicrographUploader';
import { DipViewport } from '@/components/inspection/DipViewport';
import { ParameterSimulator } from '@/components/inspection/ParameterSimulator';
import { MetrologySummary } from '@/components/inspection/MetrologySummary';

interface InspectionWorkspaceProps {
  imageSrc: string | null;
  fileName: string;
  fileResolution: string;
  isProcessing: boolean;
  images: ProcessedImages;
  metrics: MetricState;
  morphologyMode: MorphologyMode;
  cannyThreshold: number;
  params: ProcessParams;
  trainedImagesCount: number;
  onFilesSelected: (files: File[]) => void;
  onSampleSelect: (src: string, fileName: string) => void;
  onClear: () => void;
  onMorphologyChange: (mode: MorphologyMode) => void;
  onThresholdChange: (threshold: number) => void;
  onParamsChange: (next: ProcessParams) => void;
  onResetParams: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const InspectionWorkspace: React.FC<InspectionWorkspaceProps> = ({
  imageSrc,
  fileName,
  fileResolution,
  isProcessing,
  images,
  metrics,
  morphologyMode,
  cannyThreshold,
  params,
  trainedImagesCount,
  onFilesSelected,
  onSampleSelect,
  onClear,
  onMorphologyChange,
  onThresholdChange,
  onParamsChange,
  onResetParams,
  onNavigateTab,
}) => {
  return (
    <section className="py-8 px-6 sm:px-10 max-w-7xl mx-auto w-full">
      {/* Compact Workspace Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            LIVE INSPECTION &amp; DIP WORKBENCH
          </div>
          <h2 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Electrode Micrograph Metrology
          </h2>
        </div>
        <p className="font-mono text-xs text-neutral-400 max-w-md">
          Upload an electrode scan or load a reference specimen to run 4-stage edge detection, roughness mapping, and RUL estimation.
        </p>
      </div>

      {/* 1. Upload & Quick Specimen Bar */}
      <MicrographUploader
        imageSrc={imageSrc}
        fileName={fileName}
        fileResolution={fileResolution}
        isProcessing={isProcessing}
        onFilesSelected={onFilesSelected}
        onSampleSelect={onSampleSelect}
        onClear={onClear}
      />

      {/* 2. 2-Column Workbench: 8-col DIP Viewport + 4-col Process Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <DipViewport
            images={images}
            metrics={metrics}
            morphologyMode={morphologyMode}
            cannyThreshold={cannyThreshold}
            onMorphologyChange={onMorphologyChange}
            onThresholdChange={onThresholdChange}
          />
        </div>
        <div className="lg:col-span-4">
          <ParameterSimulator
            params={params}
            onChange={onParamsChange}
            onReset={onResetParams}
          />
        </div>
      </div>

      {/* 3. Unified Metrology & Action Summary */}
      <MetrologySummary
        metrics={metrics}
        trainedImagesCount={trainedImagesCount}
        onNavigateTab={onNavigateTab}
      />
    </section>
  );
};
