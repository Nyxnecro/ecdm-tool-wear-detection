import {
  AnalyticsSummary,
  BackendModelStatus,
  ClassificationResult,
  CropBox,
  DualImageVisionResult,
  ExperimentRecord,
  ImageProcessingOptions,
  MaintenancePlanItem,
  ProcessParams,
  RulPredictionResult,
  ToolPassport,
  WearCategory,
} from '@/types/analysis';
import { analyzeDualImagesClient } from '@/utils/dipEngine';
import {
  buildBaselineClassification,
  estimateRulClient,
  getEffectiveWearMm,
  getMaintenanceRecommendation,
} from '@/utils/wearPhysics';

export interface BackendStatusResponse {
  connected: boolean;
  engine?: string;
  model?: BackendModelStatus;
  database?: {
    real_experiments: number;
    sample_experiments: number;
  };
}

const DEFAULT_BACKEND_URL = ((import.meta as any).env?.VITE_BACKEND_URL || 'https://ecdm-tool-wear-detection.onrender.com').replace(/\/+$/, '');
const LOCAL_TOOLS_KEY = 'ecdm_tools_v3';
const LOCAL_EXPS_KEY = 'ecdm_experiments_v3';

function readLocalExps(): ExperimentRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('ecdm_experiments_v2');
    const items: ExperimentRecord[] = JSON.parse(localStorage.getItem(LOCAL_EXPS_KEY) || '[]');
    return items.filter((e) => !e.is_sample);
  } catch {
    return [];
  }
}

function writeLocalExps(exps: ExperimentRecord[]) {
  localStorage.setItem(LOCAL_EXPS_KEY, JSON.stringify(exps));
}

function readLocalTools(): ToolPassport[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('ecdm_tools_v2');
    const items: ToolPassport[] = JSON.parse(localStorage.getItem(LOCAL_TOOLS_KEY) || '[]');
    return items.filter((t) => !t.is_sample);
  } catch {
    return [];
  }
}

function writeLocalTools(tools: ToolPassport[]) {
  localStorage.setItem(LOCAL_TOOLS_KEY, JSON.stringify(tools));
}

async function dataUrlToFile(dataUrl: string, fileName: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], fileName, { type: blob.type || 'image/png' });
}

class EcdmApiClient {
  private baseUrl: string = DEFAULT_BACKEND_URL;
  private isOnline = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ecdm_backend_url');
      const isLocalHostPage =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (saved && (isLocalHostPage || !saved.includes('localhost'))) {
        this.baseUrl = saved;
      }
    }
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string): void {
    const trimmed = url.trim().replace(/\/+$/, '');
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')
        ? `http://${trimmed}`
        : `https://${trimmed}`;
    this.baseUrl = normalized;
    if (typeof window !== 'undefined') {
      localStorage.setItem('ecdm_backend_url', this.baseUrl);
    }
  }

  public getIsOnline(): boolean {
    return this.isOnline;
  }

  public async checkHealth(): Promise<BackendStatusResponse> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`${this.baseUrl}/api/status`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        this.isOnline = true;
        return {
          connected: true,
          engine: data.engine,
          model: data.model,
          database: data.database,
        };
      }
    } catch {
      // Backend unreachable -> fallback mode
    }
    this.isOnline = false;
    return { connected: false };
  }

  public async analyzeImages(input: {
    usedImageSrc: string;
    freshImageSrc?: string | null;
    toolId: string;
    knownDiameterMm: number;
    referencePxLength?: number | null;
    referenceMmLength?: number | null;
    params: ProcessParams;
    cannyLow: number;
    processing?: Partial<ImageProcessingOptions>;
    cropBox?: CropBox | null;
  }): Promise<{
    vision: DualImageVisionResult;
    classification: ClassificationResult;
    rul: RulPredictionResult;
    source: 'backend' | 'browser';
  }> {
    const proc: ImageProcessingOptions = {
      edgeMethod: input.processing?.edgeMethod ?? 'canny',
      thresholdMode: input.processing?.thresholdMode ?? 'otsu',
      manualThreshold: input.processing?.manualThreshold ?? 120,
      morphologyMode: input.processing?.morphologyMode ?? 'open_close',
      morphIterations: input.processing?.morphIterations ?? 1,
      cannyLow: input.processing?.cannyLow ?? input.cannyLow,
    };

    if (this.isOnline) {
      try {
        const form = new FormData();
        form.append('used_file', await dataUrlToFile(input.usedImageSrc, 'used_tool.png'));
        if (input.freshImageSrc) {
          form.append('fresh_file', await dataUrlToFile(input.freshImageSrc, 'fresh_tool.png'));
        }
        form.append('tool_id', input.toolId);
        form.append('known_diameter_mm', String(input.knownDiameterMm));
        if (input.referencePxLength) form.append('reference_px_length', String(input.referencePxLength));
        if (input.referenceMmLength) form.append('reference_mm_length', String(input.referenceMmLength));
        form.append('voltage', String(input.params.voltage));
        form.append('duty_cycle', String(input.params.dutyCycle));
        form.append('pulse_on', String(input.params.pulseOn));
        form.append('electrolyte', String(input.params.electrolyte));
        form.append('feed_rate', String(input.params.feedRate));
        form.append('machining_time', String(input.params.machiningTime));
        form.append('canny_low', String(proc.cannyLow));
        form.append('canny_high', String(Math.min(240, proc.cannyLow * 3)));
        form.append('edge_method', proc.edgeMethod);
        form.append('threshold_mode', proc.thresholdMode);
        form.append('manual_threshold', String(proc.manualThreshold));
        form.append('morphology_mode', proc.morphologyMode);
        form.append('morph_iterations', String(proc.morphIterations));
        if (input.cropBox) {
          form.append('crop_x', String(input.cropBox.x));
          form.append('crop_y', String(input.cropBox.y));
          form.append('crop_w', String(input.cropBox.w));
          form.append('crop_h', String(input.cropBox.h));
        }

        const res = await fetch(`${this.baseUrl}/api/analyze-images`, { method: 'POST', body: form });
        if (res.ok) {
          const data = await res.json();
          return {
            vision: data.vision,
            classification: data.classification,
            rul: data.rul,
            source: 'backend',
          };
        }
      } catch (err) {
        console.warn('Backend analyze-images unavailable, using browser canvas processor', err);
      }
    }

    const vision = await analyzeDualImagesClient({
      usedImageSrc: input.usedImageSrc,
      freshImageSrc: input.freshImageSrc,
      knownDiameterMm: input.knownDiameterMm,
      referencePxLength: input.referencePxLength,
      referenceMmLength: input.referenceMmLength,
      cannyThreshold: proc.cannyLow,
      edgeMethod: proc.edgeMethod,
      thresholdMode: proc.thresholdMode,
      manualThreshold: proc.manualThreshold,
      morphologyMode: proc.morphologyMode,
      morphIterations: proc.morphIterations,
      cropBox: input.cropBox,
    });

    const allExps = await this.listExperiments({ includeSamples: false, toolId: input.toolId });
    const effectiveWear = vision.effective_wear_mm ?? vision.tip_recession_mm;
    const classification = buildBaselineClassification(effectiveWear);
    const rul = estimateRulClient(effectiveWear, input.params, 0.25, allExps);

    return { vision, classification, rul, source: 'browser' };
  }

  public async predictRul(input: {
    toolId?: string;
    currentWearMm: number;
    params: ProcessParams;
    wearLimitMm: number;
  }): Promise<RulPredictionResult> {
    if (this.isOnline) {
      try {
        const res = await fetch(`${this.baseUrl}/api/predict-rul`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tool_id: input.toolId,
            current_wear_mm: input.currentWearMm,
            machining_duration_min: input.params.machiningTime,
            voltage_v: input.params.voltage,
            duty_cycle: input.params.dutyCycle,
            pulse_on_us: input.params.pulseOn,
            electrolyte_wt_pct: input.params.electrolyte,
            feed_rate_um_s: input.params.feedRate,
            wear_limit_mm: input.wearLimitMm,
          }),
        });
        if (res.ok) return await res.json();
      } catch {
        // Fallback below
      }
    }
    const history = input.toolId
      ? await this.listExperiments({ includeSamples: false, toolId: input.toolId })
      : [];
    return estimateRulClient(input.currentWearMm, input.params, input.wearLimitMm, history);
  }

  public async listExperiments(filters?: {
    includeSamples?: boolean;
    search?: string;
    category?: string;
    toolId?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<ExperimentRecord[]> {
    const includeSamples = filters?.includeSamples ?? true;
    if (this.isOnline) {
      try {
        const params = new URLSearchParams();
        params.set('include_samples', String(includeSamples));
        if (filters?.search) params.set('search', filters.search);
        if (filters?.category && filters.category !== 'All') params.set('category', filters.category);
        if (filters?.toolId) params.set('tool_id', filters.toolId);
        if (filters?.dateFrom) params.set('date_from', filters.dateFrom);
        if (filters?.dateTo) params.set('date_to', filters.dateTo);
        const res = await fetch(`${this.baseUrl}/api/experiments?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          return data.experiments || [];
        }
      } catch {
        // Fallback to localStorage
      }
    }

    let items = readLocalExps();
    if (!includeSamples) items = items.filter((e) => !e.is_sample);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (e) =>
          e.experiment_id.toLowerCase().includes(q) ||
          e.tool_id.toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q)
      );
    }
    if (filters?.category && filters.category !== 'All') {
      items = items.filter((e) => e.ai_classification === filters.category);
    }
    if (filters?.toolId) items = items.filter((e) => e.tool_id === filters.toolId);
    if (filters?.dateFrom) items = items.filter((e) => e.experiment_date >= filters.dateFrom!);
    if (filters?.dateTo) items = items.filter((e) => e.experiment_date <= filters.dateTo!);
    return items.sort((a, b) => b.experiment_date.localeCompare(a.experiment_date));
  }

  public async saveExperiment(record: ExperimentRecord): Promise<ExperimentRecord> {
    if (this.isOnline) {
      const res = await fetch(`${this.baseUrl}/api/experiments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Failed to save experiment (${res.status})`);
      }
      const data = await res.json();
      return data.experiment;
    }

    const exps = readLocalExps();
    if (exps.some((e) => e.experiment_id === record.experiment_id)) {
      throw new Error(`Experiment ID '${record.experiment_id}' already exists.`);
    }
    const now = new Date().toISOString();
    const saved = { ...record, created_at: now, updated_at: now };
    exps.unshift(saved);
    writeLocalExps(exps);

    // Ensure tool passport exists locally
    const tools = readLocalTools();
    if (!tools.some((t) => t.tool_id === record.tool_id)) {
      tools.unshift({
        tool_id: record.tool_id,
        material: 'Tungsten Carbide (WC-Co)',
        initial_diameter_mm: record.initial_diameter_mm,
        initial_length_mm: 25,
        wear_limit_mm: 0.25,
        fresh_image_data: record.fresh_image_data ?? null,
        notes: '',
        is_sample: record.is_sample,
        created_at: now,
        total_experiments: 1,
      });
      writeLocalTools(tools);
    }
    return saved;
  }

  public async updateExperiment(experimentId: string, updates: Partial<ExperimentRecord>): Promise<ExperimentRecord> {
    if (this.isOnline) {
      const res = await fetch(`${this.baseUrl}/api/experiments/${encodeURIComponent(experimentId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error(`Failed to update experiment (${res.status})`);
      const data = await res.json();
      return data.experiment;
    }

    const exps = readLocalExps();
    const idx = exps.findIndex((e) => e.experiment_id === experimentId);
    if (idx === -1) throw new Error('Experiment not found');
    exps[idx] = { ...exps[idx], ...updates, updated_at: new Date().toISOString() };
    writeLocalExps(exps);
    return exps[idx];
  }

  public async deleteExperiment(experimentId: string): Promise<void> {
    if (this.isOnline) {
      const res = await fetch(`${this.baseUrl}/api/experiments/${encodeURIComponent(experimentId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`Failed to delete experiment (${res.status})`);
      return;
    }
    const exps = readLocalExps().filter((e) => e.experiment_id !== experimentId);
    writeLocalExps(exps);
  }

  public async listTools(includeSamples = true): Promise<ToolPassport[]> {
    if (this.isOnline) {
      try {
        const res = await fetch(`${this.baseUrl}/api/tools?include_samples=${includeSamples}`);
        if (res.ok) {
          const data = await res.json();
          return data.tools || [];
        }
      } catch {
        // Fallback
      }
    }

    const exps = readLocalExps();
    let tools = readLocalTools();
    if (!includeSamples) tools = tools.filter((t) => !t.is_sample);
    return tools.map((t) => {
      const history = exps
        .filter((e) => e.tool_id === t.tool_id)
        .sort((a, b) => b.experiment_date.localeCompare(a.experiment_date));
      return {
        ...t,
        total_experiments: history.length,
        latest_experiment: history[0] || null,
        experiments: [...history].reverse(),
      };
    });
  }

  public async upsertTool(tool: Partial<ToolPassport> & { tool_id: string }): Promise<ToolPassport> {
    if (this.isOnline) {
      const res = await fetch(`${this.baseUrl}/api/tools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tool),
      });
      if (!res.ok) throw new Error('Failed to save tool passport');
      const data = await res.json();
      return data.tool;
    }

    const tools = readLocalTools();
    const idx = tools.findIndex((t) => t.tool_id === tool.tool_id);
    if (idx >= 0) {
      tools[idx] = { ...tools[idx], ...tool };
    } else {
      tools.unshift({
        tool_id: tool.tool_id,
        material: tool.material || 'Tungsten Carbide (WC-Co)',
        initial_diameter_mm: tool.initial_diameter_mm ?? 0.5,
        initial_length_mm: tool.initial_length_mm ?? 25,
        wear_limit_mm: tool.wear_limit_mm ?? 0.25,
        fresh_image_data: tool.fresh_image_data ?? null,
        notes: tool.notes || '',
        is_sample: Boolean(tool.is_sample),
        created_at: new Date().toISOString(),
        total_experiments: 0,
      });
    }
    writeLocalTools(tools);
    const list = await this.listTools(true);
    return list.find((t) => t.tool_id === tool.tool_id)!;
  }

  public async getMaintenancePlan(includeSamples = true): Promise<MaintenancePlanItem[]> {
    if (this.isOnline) {
      try {
        const res = await fetch(`${this.baseUrl}/api/maintenance-plan?include_samples=${includeSamples}`);
        if (res.ok) {
          const data = await res.json();
          return data.items || [];
        }
      } catch {
        // Fallback
      }
    }

    const tools = await this.listTools(includeSamples);
    const plan: MaintenancePlanItem[] = [];
    for (const t of tools) {
      const latest = t.latest_experiment;
      if (!latest) continue;
      const isIndicative = latest.rul_method !== 'experimental-regression';
      const measuredWearMm = getEffectiveWearMm(latest);
      const rec = getMaintenanceRecommendation(
        latest.ai_classification,
        measuredWearMm,
        latest.rul_remaining_min ?? null,
        t.wear_limit_mm,
        isIndicative
      );
      plan.push({
        tool_id: t.tool_id,
        material: t.material,
        experiment_id: latest.experiment_id,
        experiment_date: latest.experiment_date,
        condition: latest.ai_classification,
        measured_wear_mm: measuredWearMm,
        wear_percentage: latest.wear_percentage,
        rul_remaining_min: latest.rul_remaining_min,
        rul_percentage: latest.rul_percentage,
        is_indicative_rul: isIndicative,
        recommendation: rec.action,
        priority: rec.priority,
        reason: rec.reason,
        is_sample: t.is_sample,
      });
    }
    const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return plan.sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9));
  }

  public async getAnalyticsSummary(includeSamples = true): Promise<AnalyticsSummary> {
    if (this.isOnline) {
      try {
        const res = await fetch(`${this.baseUrl}/api/analytics/summary?include_samples=${includeSamples}`);
        if (res.ok) return await res.json();
      } catch {
        // Fallback
      }
    }

    const exps = await this.listExperiments({ includeSamples });
    const tools = await this.listTools(includeSamples);
    const total = exps.length;
    const avgWear = total > 0 ? Number((exps.reduce((s, e) => s + getEffectiveWearMm(e), 0) / total).toFixed(4)) : 0;
    const rulVals = exps.map((e) => e.rul_percentage).filter((v): v is number => v !== null && v !== undefined);
    const avgRul = rulVals.length > 0 ? Number((rulVals.reduce((s, v) => s + v, 0) / rulVals.length).toFixed(1)) : null;

    const dist: Record<WearCategory, number> = {
      Fresh: 0,
      'Normal Wear': 0,
      'Moderate Wear': 0,
      'Critical Wear': 0,
    };
    for (const e of exps) {
      if (e.ai_classification in dist) dist[e.ai_classification]++;
    }

    return {
      total_experiments: total,
      total_tools: tools.length,
      average_wear_mm: avgWear,
      average_rul_pct: avgRul,
      distribution: dist,
      normal_count: dist.Fresh + dist['Normal Wear'],
      inspection_count: dist['Moderate Wear'],
      critical_count: dist['Critical Wear'],
      includes_sample_data: exps.some((e) => e.is_sample),
    };
  }

  public async trainPrototypeCsv(): Promise<BackendModelStatus> {
    const res = await fetch(`${this.baseUrl}/api/ml/train-prototype`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Prototype training requires Python FastAPI backend.');
    }
    const data = await res.json();
    return data.model_status;
  }

  public async trainOnExperiments(): Promise<BackendModelStatus> {
    const res = await fetch(`${this.baseUrl}/api/ml/train-experiments`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Experiment training failed.');
    }
    const data = await res.json();
    return data.model_status;
  }

  public async resetModel(): Promise<BackendModelStatus> {
    const res = await fetch(`${this.baseUrl}/api/ml/reset`, { method: 'POST' });
    const data = await res.json();
    return data.model_status;
  }

  public async downloadPdfReport(payload: Record<string, any>): Promise<Blob> {
    const res = await fetch(`${this.baseUrl}/api/reports/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Backend PDF generation failed');
    return await res.blob();
  }
}

export const ecdmApi = new EcdmApiClient();
