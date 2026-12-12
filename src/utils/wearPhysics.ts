import {
  ActiveAnalysisBundle,
  ClassificationResult,
  ExperimentRecord,
  MaintenanceAction,
  MaintenancePriority,
  ProcessParams,
  RulPredictionResult,
  WearCategory,
  WearProgressionPoint,
} from '@/types/analysis';

export function getEffectiveWearMm(e: Pick<ExperimentRecord, 'tip_recession_mm' | 'effective_wear_mm' | 'wear_percentage'>): number {
  return Math.max(e.tip_recession_mm, e.effective_wear_mm ?? (e.wear_percentage / 100) * 0.25);
}

export function buildExperimentRecordFromBundle(bundle: ActiveAnalysisBundle): ExperimentRecord {
  const vision = bundle.vision!;
  const classification = bundle.classification!;
  const rul = bundle.rul!;
  return {
    experiment_id: bundle.experimentId.trim() || `EXP-${new Date().getFullYear()}-001`,
    tool_id: bundle.toolId.trim() || 'TOOL-WC-01',
    experiment_date: bundle.experimentDate,
    fresh_image_data: bundle.freshImageSrc,
    used_image_data: bundle.usedImageSrc,
    overlay_image_data: vision.wear_overlay_b64,
    machining_duration_min: bundle.params.machiningTime,
    voltage_v: bundle.params.voltage,
    duty_cycle: bundle.params.dutyCycle,
    pulse_on_us: bundle.params.pulseOn,
    electrolyte_wt_pct: bundle.params.electrolyte,
    feed_rate_um_s: bundle.params.feedRate,
    calibration_scale_mm_per_px: vision.calibration_scale_mm_per_px,
    calibration_mode: vision.calibration_mode,
    initial_diameter_mm: vision.initial_diameter_mm,
    used_diameter_mm: vision.used_diameter_mm,
    diameter_reduction_mm: vision.diameter_reduction_mm,
    tip_recession_mm: vision.tip_recession_mm,
    effective_wear_mm: vision.effective_wear_mm,
    corner_rounding_um: vision.corner_rounding_um,
    side_taper_deg: vision.side_taper_deg,
    wear_volume_mm3: vision.wear_volume_mm3,
    wear_percentage: vision.wear_percentage,
    roughness_ra_um: vision.roughness_ra,
    ai_classification: classification.ai_classification,
    classification_confidence: classification.classification_confidence,
    predicted_wear_mm: classification.predicted_wear_mm,
    rul_remaining_min: rul.estimated_remaining_min,
    rul_percentage: rul.rul_percentage,
    rul_method: rul.rul_method,
    maintenance_action: rul.maintenance_action,
    maintenance_priority: rul.maintenance_priority,
    maintenance_reason: rul.maintenance_reason,
    characteristics: vision.characteristics,
    notes: bundle.notes,
    is_sample: false,
  };
}

export function classifyWearCategory(wearMm: number, wearLimitMm = 0.25): WearCategory {
  const ratio = wearMm / Math.max(0.05, wearLimitMm);
  if (ratio < 0.2) return 'Fresh';
  if (ratio < 0.6) return 'Normal Wear';
  if (ratio < 1.0) return 'Moderate Wear';
  return 'Critical Wear';
}

export function getWearColor(category: WearCategory): string {
  switch (category) {
    case 'Fresh':
      return '#4ade80';
    case 'Normal Wear':
      return '#52a8ff';
    case 'Moderate Wear':
      return '#f59e0b';
    case 'Critical Wear':
      return '#ef4444';
  }
}

export function getMaintenanceRecommendation(
  category: WearCategory,
  measuredWearMm: number,
  rulRemainingMin: number | null,
  wearLimitMm = 0.25,
  isIndicative = true
): { action: MaintenanceAction; priority: MaintenancePriority; reason: string } {
  const ratio = measuredWearMm / Math.max(0.05, wearLimitMm);
  const estSuffix = isIndicative ? ' (based on indicative baseline RUL)' : '';

  if (category === 'Critical Wear' || ratio >= 1.0) {
    const severe = ratio >= 1.3;
    return {
      action: 'Replace tool before the next machining operation',
      priority: 'Critical',
      reason: severe
        ? `Tool is heavily damaged and almost unusable (${measuredWearMm.toFixed(3)} mm, ${(ratio * 100).toFixed(
            0
          )}% of ${wearLimitMm.toFixed(3)} mm limit). Replace now before continuing machining.`
        : `Measured wear (${measuredWearMm.toFixed(3)} mm) has reached or exceeded the ${wearLimitMm.toFixed(
            3
          )} mm threshold. Continuing risks hole taper error or tip fracture.`,
    };
  }

  if (category === 'Moderate Wear' || ratio >= 0.6 || (rulRemainingMin !== null && rulRemainingMin <= 15)) {
    const remTxt = rulRemainingMin !== null ? ` (~${rulRemainingMin.toFixed(1)} min remaining${estSuffix})` : '';
    return {
      action: 'Plan tool replacement',
      priority: 'High',
      reason: `Tool is in Moderate Wear (${measuredWearMm.toFixed(3)} mm, ${(ratio * 100).toFixed(
        0
      )}% of limit)${remTxt}. Prepare a replacement electrode or redressing step.`,
    };
  }

  if (category === 'Normal Wear' && ratio >= 0.35) {
    return {
      action: 'Schedule inspection',
      priority: 'Medium',
      reason: `Measured wear (${measuredWearMm.toFixed(
        3
      )} mm) is within normal operating limits, approaching 40–60% of the wear threshold. Inspect tip profile after the next cycle.`,
    };
  }

  return {
    action: 'Continue operation',
    priority: 'Low',
    reason: `Electrode condition is ${category} (${measuredWearMm.toFixed(3)} mm vs ${wearLimitMm.toFixed(
      3
    )} mm limit). Normal machining parameters may continue.`,
  };
}

/**
 * Client-side RUL baseline estimator used when FastAPI backend is offline.
 * Transparently marks estimates as indicative unless >= 3 real experimental points exist for the tool.
 */
export function estimateRulClient(
  currentWearMm: number,
  params: ProcessParams,
  wearLimitMm = 0.25,
  toolHistory: ExperimentRecord[] = []
): RulPredictionResult {
  const realPoints = toolHistory.filter((e) => !e.is_sample && e.machining_duration_min > 0);
  let wearRatePerMin = 0.0042;
  let rulMethod: 'experimental-regression' | 'indicative-baseline' = 'indicative-baseline';
  let isIndicative = true;
  let disclaimer =
    'Indicative baseline estimate only — fewer than 3 multi-cycle experimental records exist for this tool. Treat as an engineering guideline until validated on real experimental runs.';

  if (realPoints.length >= 3) {
    // Simple least-squares slope of wear vs machining duration
    const n = realPoints.length;
    const sumX = realPoints.reduce((acc, p) => acc + p.machining_duration_min, 0);
    const sumY = realPoints.reduce((acc, p) => acc + p.tip_recession_mm, 0);
    const sumXY = realPoints.reduce((acc, p) => acc + p.machining_duration_min * p.tip_recession_mm, 0);
    const sumXX = realPoints.reduce((acc, p) => acc + p.machining_duration_min ** 2, 0);
    const denom = n * sumXX - sumX * sumX;
    const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0.0042;
    wearRatePerMin = Math.max(0.0005, slope);
    rulMethod = 'experimental-regression';
    isIndicative = false;
    disclaimer = `Estimated via linear regression across ${realPoints.length} saved experimental records (fitted rate: ${wearRatePerMin.toFixed(
      4
    )} mm/min).`;
  } else {
    const vFactor = Math.pow(params.voltage / 55.0, 2);
    const dcFactor = params.dutyCycle / 0.5;
    const pulseFactor = 0.85 + 0.15 * (params.pulseOn / 50.0);
    const elecFactor = 0.85 + 0.15 * (params.electrolyte / 20.0);
    const baselineRate = 0.0042 * vFactor * dcFactor * pulseFactor * elecFactor;

    if (params.machiningTime > 0 && currentWearMm > 0.002) {
      const observedRate = currentWearMm / params.machiningTime;
      wearRatePerMin = Math.max(0.0008, 0.6 * observedRate + 0.4 * baselineRate);
    } else {
      wearRatePerMin = Math.max(0.0008, baselineRate);
    }
  }

  const remainingAllowance = Math.max(0, wearLimitMm - currentWearMm);
  const remainingMin = remainingAllowance > 0 ? Number((remainingAllowance / wearRatePerMin).toFixed(1)) : 0;
  const totalEstLife = Math.max(1, Number((params.machiningTime + remainingMin).toFixed(1)));
  const rulPct = Number(Math.max(0, Math.min(100, (remainingAllowance / Math.max(0.05, wearLimitMm)) * 100)).toFixed(1));
  const estCycles = Math.floor(remainingMin / Math.max(5, params.machiningTime >= 5 ? params.machiningTime : 10));

  const horizonEnd = Math.max(60, params.machiningTime + remainingMin + 10);
  const timeTicks = new Set<number>();
  for (let i = 0; i <= 10; i++) {
    timeTicks.add(Number(((horizonEnd / 10) * i).toFixed(1)));
  }
  if (params.machiningTime > 0 && params.machiningTime <= horizonEnd) {
    timeTicks.add(Number(params.machiningTime.toFixed(1)));
  }
  const maxCeiling = Math.max(wearLimitMm * 1.4, currentWearMm * 1.12);
  const progression: WearProgressionPoint[] = Array.from(timeTicks)
    .sort((a, b) => a - b)
    .map((tFuture) => {
      const wEst =
        tFuture <= params.machiningTime
          ? params.machiningTime > 0
            ? (currentWearMm / params.machiningTime) * tFuture
            : 0
          : currentWearMm + wearRatePerMin * (tFuture - params.machiningTime);
      return {
        time_min: tFuture,
        wear_mm: Number(Math.min(maxCeiling, wEst).toFixed(4)),
      };
    });

  const category = classifyWearCategory(currentWearMm, wearLimitMm);
  const maint = getMaintenanceRecommendation(category, currentWearMm, remainingMin, wearLimitMm, isIndicative);

  return {
    current_wear_mm: Number(currentWearMm.toFixed(4)),
    wear_limit_mm: wearLimitMm,
    wear_rate_mm_per_min: Number(wearRatePerMin.toFixed(5)),
    estimated_remaining_min: remainingMin,
    estimated_remaining_cycles: estCycles,
    estimated_total_life_min: totalEstLife,
    rul_percentage: rulPct,
    rul_method: rulMethod,
    is_indicative: isIndicative,
    disclaimer,
    wear_progression: progression,
    wear_category: category,
    maintenance_action: maint.action,
    maintenance_priority: maint.priority,
    maintenance_reason: maint.reason,
  };
}

export function buildBaselineClassification(measuredWearMm: number, wearLimitMm = 0.25): ClassificationResult {
  return {
    ai_classification: classifyWearCategory(measuredWearMm, wearLimitMm),
    parameter_model_classification: null,
    classification_confidence: null,
    predicted_wear_mm: null,
    training_mode: 'untrained',
  };
}
