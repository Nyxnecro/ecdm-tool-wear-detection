export type WorkspaceTab = 'overview' | 'inspection' | 'calibration' | 'analytics' | 'report';

export type MorphologyMode = 'standard' | 'dilation' | 'erosion' | 'binary';

export type WearStage = 'Fresh' | 'Normal' | 'Accelerated' | 'Critical';

export interface ProcessParams {
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
}

export interface MetricState {
  edgeDensity: number;
  roughnessIndex: number;
  areaLossPct: number;
  solidity: number;
  wearMm: number;
  rulPct: number;
  stage: WearStage;
  color: string;
  actionText: string;
  tipRecessionMm: number;
  cornerRoundingUm: number;
  sideTaperDeg: number;
  wearVolumeMm3: number;
  detectedWearMode: string;
  pittingCount: number;
}

export interface ProcessedImages {
  original: string;
  edge: string;
  heatmap: string;
  contour: string;
}

export interface ActiveAnalysisData {
  imageSrc?: string | null;
  fileName: string;
  fileResolution: string;
  wearMm: number;
  rulPct: number;
  roughnessRa: number;
  areaLossPct: number;
  solidity: number;
  edgeDensity: number;
  stage: WearStage;
  color: string;
  actionText: string;
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
  modelR2: number | string;
  modelRmse: number | string;
  accuracy: number | string;
  calibratedCount: number;
  tipRecessionMm?: number;
  cornerRoundingUm?: number;
  sideTaperDeg?: number;
  wearVolumeMm3?: number;
  detectedWearMode?: string;
  pittingCount?: number;
}
