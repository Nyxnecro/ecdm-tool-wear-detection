/**
 * api.ts — Decoupled Backend Service & Client-Side Metrology Client
 * Enables dual-mode resilience:
 * 1. Online: Connects to high-performance Python FastAPI + OpenCV + XGBoost backend
 * 2. Standalone: Seamlessly falls back to HTML5 Canvas DIP & client metrology engine if backend is offline
 */

export interface BackendStatus {
  connected: boolean;
  engine?: string;
  is_trained?: boolean;
  trained_count?: number;
  r2?: number;
  rmse?: number | null;
  accuracy?: number | null;
  status_text?: string;
}

export interface AnalysisParams {
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
  cannyLow?: number;
  cannyHigh?: number;
}

const DEFAULT_BACKEND_URL = (import.meta as any).env?.VITE_BACKEND_URL || 'http://localhost:8000';

class MetrologyApiClient {
  private baseUrl: string = DEFAULT_BACKEND_URL;
  private isOnline: boolean = false;

  constructor() {
    // Check if user saved a custom backend URL in localStorage
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ecdm_backend_url');
      if (saved) this.baseUrl = saved;
    }
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
    if (typeof window !== 'undefined') {
      localStorage.setItem('ecdm_backend_url', this.baseUrl);
    }
  }

  /**
   * Health check to detect whether Python backend is reachable.
   * Uses short timeout to prevent UI lag.
   */
  public async checkHealth(): Promise<BackendStatus> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);

      const res = await fetch(`${this.baseUrl}/api/status`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        this.isOnline = true;
        return {
          connected: true,
          engine: data.engine,
          is_trained: data.model?.is_trained,
          trained_count: data.model?.trained_count,
          r2: data.model?.r2,
          rmse: data.model?.rmse,
          accuracy: data.model?.accuracy,
          status_text: data.model?.status_text,
        };
      }
    } catch {
      // Backend not running / unreachable
    }

    this.isOnline = false;
    return { connected: false };
  }

  public getIsOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Call backend to analyze an image with OpenCV + ML
   */
  public async analyzeMicrograph(file: File, params: AnalysisParams) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('voltage', params.voltage.toString());
    formData.append('duty_cycle', params.dutyCycle.toString());
    formData.append('pulse_on', params.pulseOn.toString());
    formData.append('electrolyte', params.electrolyte.toString());
    formData.append('feed_rate', params.feedRate.toString());
    formData.append('machining_time', params.machiningTime.toString());
    if (params.cannyLow) formData.append('canny_low', params.cannyLow.toString());
    if (params.cannyHigh) formData.append('canny_high', params.cannyHigh.toString());

    const res = await fetch(`${this.baseUrl}/api/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new Error(`Backend error: ${res.statusText}`);
    }
    return await res.json();
  }

  /**
   * Train backend regressor on batch of micrographs
   */
  public async trainOnBatch(files: File[], params: AnalysisParams) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    formData.append('voltage', params.voltage.toString());
    formData.append('duty_cycle', params.dutyCycle.toString());
    formData.append('pulse_on', params.pulseOn.toString());
    formData.append('electrolyte', params.electrolyte.toString());
    formData.append('feed_rate', params.feedRate.toString());
    formData.append('machining_time', params.machiningTime.toString());

    const res = await fetch(`${this.baseUrl}/api/train`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new Error(`Backend training error: ${res.statusText}`);
    }
    return await res.json();
  }

  /**
   * Reset backend model to untrained baseline
   */
  public async resetModel() {
    const res = await fetch(`${this.baseUrl}/api/reset`, {
      method: 'POST',
    });
    return await res.json();
  }
}

export const metrologyApi = new MetrologyApiClient();
