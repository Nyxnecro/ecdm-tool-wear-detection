export type WorkspaceTab =
  | 'dashboard'
  | 'inspection'
  | 'rul'
  | 'database'
  | 'analytics'
  | 'reports';

export type WearCategory = 'Fresh' | 'Normal Wear' | 'Moderate Wear' | 'Critical Wear';

export type CalibrationMode = 'calibrated' | 'estimated';

export type MaintenanceAction =
  | 'Continue operation'
  | 'Schedule inspection'
  | 'Plan tool replacement'
  | 'Replace tool before the next machining operation';

export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ProcessParams {
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
}

export type EdgeMethod = 'canny' | 'sobel' | 'combined';
export type ThresholdMode = 'otsu' | 'manual' | 'adaptive';
export type MorphologyOp = 'open_close' | 'erosion' | 'dilation' | 'none';

export interface ImageProcessingOptions {
  edgeMethod: EdgeMethod;
  thresholdMode: ThresholdMode;
  manualThreshold: number;
  morphologyMode: MorphologyOp;
  morphIterations: number;
  cannyLow: number;
}

export interface CropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DualImageVisionResult {
  width: number;
  height: number;
  has_fresh_reference: boolean;
  calibration_mode: CalibrationMode;
  calibration_note: string;
  calibration_scale_mm_per_px: number;
  initial_diameter_mm: number;
  used_diameter_mm: number;
  diameter_reduction_mm: number;
  tip_recession_mm: number;
  effective_wear_mm?: number;
  corner_rounding_um: number;
  side_taper_deg: number;
  wear_volume_mm3: number;
  visible_material_loss_pct: number;
  profile_change_pct: number;
  wear_percentage: number;
  roughness_ra: number;
  edge_density: number;
  characteristics: string[];
  canny_b64?: string;
  sobel_b64?: string;
  threshold_b64?: string;
  edge_overlay_b64: string;
  wear_overlay_b64: string;
  processing_summary?: string;
  opencv_accelerated?: boolean;
}

export interface ClassificationResult {
  ai_classification: WearCategory;
  parameter_model_classification: WearCategory | null;
  classification_confidence: number | null;
  predicted_wear_mm: number | null;
  training_mode: 'untrained' | 'prototype-csv' | 'experimental';
}

export interface WearProgressionPoint {
  time_min: number;
  wear_mm: number;
}

export interface RulPredictionResult {
  current_wear_mm: number;
  wear_limit_mm: number;
  wear_rate_mm_per_min: number;
  estimated_remaining_min: number;
  estimated_remaining_cycles: number;
  estimated_total_life_min: number;
  rul_percentage: number;
  rul_method: 'experimental-regression' | 'indicative-baseline';
  is_indicative: boolean;
  disclaimer: string;
  wear_progression: WearProgressionPoint[];
  wear_category: WearCategory;
  maintenance_action: MaintenanceAction;
  maintenance_priority: MaintenancePriority;
  maintenance_reason: string;
}

export interface ExperimentRecord {
  experiment_id: string;
  tool_id: string;
  experiment_date: string;
  fresh_image_data?: string | null;
  used_image_data?: string | null;
  overlay_image_data?: string | null;
  machining_duration_min: number;
  voltage_v: number;
  duty_cycle: number;
  pulse_on_us: number;
  electrolyte_wt_pct: number;
  feed_rate_um_s: number;
  calibration_scale_mm_per_px?: number | null;
  calibration_mode: CalibrationMode;
  initial_diameter_mm: number;
  used_diameter_mm: number;
  diameter_reduction_mm: number;
  tip_recession_mm: number;
  effective_wear_mm?: number;
  corner_rounding_um: number;
  side_taper_deg: number;
  wear_volume_mm3: number;
  wear_percentage: number;
  roughness_ra_um: number;
  ai_classification: WearCategory;
  classification_confidence?: number | null;
  predicted_wear_mm?: number | null;
  rul_remaining_min?: number | null;
  rul_percentage?: number | null;
  rul_method: 'experimental-regression' | 'indicative-baseline';
  maintenance_action: MaintenanceAction | string;
  maintenance_priority: MaintenancePriority | string;
  maintenance_reason: string;
  characteristics: string[];
  notes: string;
  is_sample: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ToolPassport {
  tool_id: string;
  material: string;
  initial_diameter_mm: number;
  initial_length_mm: number;
  wear_limit_mm: number;
  fresh_image_data?: string | null;
  notes: string;
  is_sample: boolean;
  created_at?: string;
  total_experiments: number;
  latest_experiment?: ExperimentRecord | null;
  experiments?: ExperimentRecord[];
}

export interface MaintenancePlanItem {
  tool_id: string;
  material: string;
  experiment_id: string;
  experiment_date: string;
  condition: WearCategory;
  measured_wear_mm: number;
  wear_percentage: number;
  rul_remaining_min?: number | null;
  rul_percentage?: number | null;
  is_indicative_rul: boolean;
  recommendation: MaintenanceAction | string;
  priority: MaintenancePriority | string;
  reason: string;
  is_sample: boolean;
}

export interface AnalyticsSummary {
  total_experiments: number;
  total_tools: number;
  average_wear_mm: number;
  average_rul_pct: number | null;
  distribution: Record<WearCategory, number>;
  normal_count: number;
  inspection_count: number;
  critical_count: number;
  includes_sample_data: boolean;
}

export interface BackendModelStatus {
  training_mode: 'untrained' | 'prototype-csv' | 'experimental';
  is_trained: boolean;
  sample_count: number;
  xgboost_available?: boolean;
  metrics: {
    xgb_r2: number | null;
    xgb_rmse: number | null;
    xgb_accuracy: number | null;
    rf_r2: number | null;
    rf_rmse: number | null;
    rf_accuracy: number | null;
  };
  validation_note: string;
}

export interface ActiveAnalysisBundle {
  toolId: string;
  experimentId: string;
  experimentDate: string;
  freshImageSrc: string | null;
  usedImageSrc: string | null;
  params: ProcessParams;
  knownDiameterMm: number;
  vision: DualImageVisionResult | null;
  classification: ClassificationResult | null;
  rul: RulPredictionResult | null;
  notes: string;
}
