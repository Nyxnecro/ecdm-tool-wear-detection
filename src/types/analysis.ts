export interface ActiveAnalysisData {
  imageSrc: string;
  fileName: string;
  fileResolution: string;
  wearMm: number;
  rulPct: number;
  roughnessRa: number;
  areaLossPct: number;
  solidity: number;
  edgeDensity: number;
  stage: 'Fresh' | 'Normal' | 'Accelerated' | 'Critical';
  color: string;
  actionText: string;
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
  modelR2: number;
  modelRmse: number;
  accuracy: number;
  calibratedCount: number;
  // Advanced Tool Wear Detection Metrology
  tipRecessionMm?: number;
  cornerRoundingUm?: number;
  sideTaperDeg?: number;
  wearVolumeMm3?: number;
  detectedWearMode?: string;
  pittingCount?: number;
}

