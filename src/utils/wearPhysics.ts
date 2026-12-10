import { WearStage } from '@/types/analysis';

export interface PhysicsPrediction {
  predictedWearMm: number;
  rulPct: number;
  stage: WearStage;
  color: string;
  summaryText: string;
}

/**
 * Computes predicted electrode linear wear (mm) and RUL (%) from machining time, voltage, and duty cycle.
 */
export function predictProcessWear(
  machiningTimeMin: number,
  voltage: number,
  dutyCycle: number
): PhysicsPrediction {
  const vFactor = Math.pow(voltage / 50.0, 2);
  const dcFactor = dutyCycle / 0.5;
  const wearRate = 0.0038 * vFactor * dcFactor;

  let wear = 0.005 + wearRate * machiningTimeMin;
  if (machiningTimeMin > 35) {
    wear += Math.pow((machiningTimeMin - 35) / 25, 2) * 0.09;
  }

  const predictedWearMm = Math.min(0.38, Math.max(0.005, Number(wear.toFixed(4))));
  const rulPct = Math.max(0, Math.min(100, Number((((0.25 - predictedWearMm) / 0.25) * 100).toFixed(1))));

  if (predictedWearMm < 0.05) {
    return {
      predictedWearMm,
      rulPct,
      stage: 'Fresh',
      color: '#62c073',
      summaryText: 'Pristine electrode. Minimal dimensional loss.',
    };
  }
  if (predictedWearMm < 0.15) {
    return {
      predictedWearMm,
      rulPct,
      stage: 'Normal',
      color: '#52a8ff',
      summaryText: 'Steady-state machining regime. Normal wear rate.',
    };
  }
  if (predictedWearMm < 0.25) {
    return {
      predictedWearMm,
      rulPct,
      stage: 'Accelerated',
      color: '#f59e0b',
      summaryText: 'Accelerated thermal wear. Schedule tip redressing.',
    };
  }
  return {
    predictedWearMm,
    rulPct,
    stage: 'Critical',
    color: '#ef4444',
    summaryText: 'Critical limit exceeded (>0.25 mm). Replace tool now.',
  };
}
