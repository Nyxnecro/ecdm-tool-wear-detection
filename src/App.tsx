/**
 * App.tsx — ECDM//PULSE Post-Experiment Tool Wear Assessment & Predictive Maintenance Platform
 */
import React, { useCallback, useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ReportMaker from '@/components/ReportMaker';
import { DashboardTab } from '@/components/dashboard/DashboardTab';
import { ImageAnalysisWorkspace } from '@/components/inspection/ImageAnalysisWorkspace';
import { RulAndMaintenanceTab } from '@/components/rul/RulAndMaintenanceTab';
import { ExperimentsAndToolsTab } from '@/components/database/ExperimentsAndToolsTab';
import { AnalyticsTab } from '@/components/analytics/AnalyticsTab';
import { ecdmApi } from '@/services/api';
import {
  ActiveAnalysisBundle,
  AnalyticsSummary,
  BackendModelStatus,
  ExperimentRecord,
  MaintenancePlanItem,
  ToolPassport,
  WorkspaceTab,
} from '@/types/analysis';
import { estimateRulClient } from '@/utils/wearPhysics';

const EMPTY_SUMMARY: AnalyticsSummary = {
  total_experiments: 0,
  total_tools: 0,
  average_wear_mm: 0,
  average_rul_pct: null,
  distribution: {
    Fresh: 0,
    'Normal Wear': 0,
    'Moderate Wear': 0,
    'Critical Wear': 0,
  },
  normal_count: 0,
  inspection_count: 0,
  critical_count: 0,
  includes_sample_data: false,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [modelStatus, setModelStatus] = useState<BackendModelStatus | null>(null);

  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [realExpCount, setRealExpCount] = useState<number>(0);
  const [tools, setTools] = useState<ToolPassport[]>([]);
  const [maintenanceItems, setMaintenanceItems] = useState<MaintenancePlanItem[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary>(EMPTY_SUMMARY);
  const [focusedToolId, setFocusedToolId] = useState<string | null>(null);

  const [bundle, setBundle] = useState<ActiveAnalysisBundle>(() => ({
    toolId: 'TOOL-WC-01',
    experimentId: `EXP-${new Date().getFullYear()}-001`,
    experimentDate: new Date().toISOString().split('T')[0],
    freshImageSrc: null,
    usedImageSrc: null,
    params: {
      voltage: 55,
      dutyCycle: 0.5,
      pulseOn: 50,
      electrolyte: 20,
      feedRate: 10,
      machiningTime: 25,
    },
    knownDiameterMm: 0.5,
    vision: null,
    classification: null,
    rul: null,
    notes: '',
  }));

  const refreshWorkspaceData = useCallback(async () => {
    const status = await ecdmApi.checkHealth();
    setBackendConnected(status.connected);
    if (status.model) setModelStatus(status.model);

    const [exps, toolList, maint, sum] = await Promise.all([
      ecdmApi.listExperiments({ includeSamples: false }),
      ecdmApi.listTools(false),
      ecdmApi.getMaintenancePlan(false),
      ecdmApi.getAnalyticsSummary(false),
    ]);

    setExperiments(exps);
    setRealExpCount(exps.length);
    setTools(toolList);
    setMaintenanceItems(maint);
    setSummary(sum);
  }, []);

  useEffect(() => {
    void refreshWorkspaceData();
    const timer = setInterval(() => {
      if (!ecdmApi.getIsOnline()) {
        void refreshWorkspaceData();
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [refreshWorkspaceData]);

  const handleExperimentSaved = async (record: ExperimentRecord) => {
    await ecdmApi.saveExperiment(record);
    await refreshWorkspaceData();
    const nextNum = realExpCount + 2;
    setBundle((prev) => ({
      ...prev,
      experimentId: `EXP-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`,
    }));
  };

  const handleSaveTool = async (tool: Partial<ToolPassport> & { tool_id: string }) => {
    await ecdmApi.upsertTool(tool);
    await refreshWorkspaceData();
  };

  const handleUpdateExperiment = async (id: string, updates: Partial<ExperimentRecord>) => {
    await ecdmApi.updateExperiment(id, updates);
    await refreshWorkspaceData();
  };

  const handleDeleteExperiment = async (id: string) => {
    await ecdmApi.deleteExperiment(id);
    await refreshWorkspaceData();
  };

  const handleLoadExperiment = (exp: ExperimentRecord, targetTab: WorkspaceTab = 'inspection') => {
    const params = {
      voltage: exp.voltage_v,
      dutyCycle: exp.duty_cycle,
      pulseOn: exp.pulse_on_us,
      electrolyte: exp.electrolyte_wt_pct,
      feedRate: exp.feed_rate_um_s,
      machiningTime: exp.machining_duration_min,
    };
    const rulEst = estimateRulClient(exp.tip_recession_mm, params);
    setBundle({
      toolId: exp.tool_id,
      experimentId: exp.experiment_id,
      experimentDate: exp.experiment_date,
      freshImageSrc: exp.fresh_image_data || null,
      usedImageSrc: exp.used_image_data || null,
      params,
      knownDiameterMm: exp.initial_diameter_mm,
      vision: {
        width: 320,
        height: 320,
        has_fresh_reference: Boolean(exp.fresh_image_data),
        calibration_mode: exp.calibration_mode,
        calibration_note: `Loaded from saved record ${exp.experiment_id} (${exp.calibration_mode}).`,
        calibration_scale_mm_per_px: exp.calibration_scale_mm_per_px ?? 0.002,
        initial_diameter_mm: exp.initial_diameter_mm,
        used_diameter_mm: exp.used_diameter_mm,
        diameter_reduction_mm: exp.diameter_reduction_mm,
        tip_recession_mm: exp.tip_recession_mm,
        corner_rounding_um: exp.corner_rounding_um,
        side_taper_deg: exp.side_taper_deg,
        wear_volume_mm3: exp.wear_volume_mm3,
        visible_material_loss_pct: exp.wear_percentage,
        profile_change_pct: exp.wear_percentage,
        wear_percentage: exp.wear_percentage,
        roughness_ra: exp.roughness_ra_um,
        edge_density: 12,
        characteristics: exp.characteristics || [],
        edge_overlay_b64: '',
        wear_overlay_b64: exp.overlay_image_data || '',
      },
      classification: {
        ai_classification: exp.ai_classification,
        parameter_model_classification: null,
        classification_confidence: exp.classification_confidence ?? null,
        predicted_wear_mm: exp.predicted_wear_mm ?? null,
        training_mode: 'untrained',
      },
      rul: {
        ...rulEst,
        estimated_remaining_min: exp.rul_remaining_min ?? rulEst.estimated_remaining_min,
        rul_percentage: exp.rul_percentage ?? rulEst.rul_percentage,
        rul_method: exp.rul_method,
        maintenance_action: exp.maintenance_action as any,
        maintenance_priority: exp.maintenance_priority as any,
        maintenance_reason: exp.maintenance_reason,
      },
      notes: exp.notes || '',
    });
    setActiveTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectToolPassport = (toolId: string) => {
    setFocusedToolId(toolId);
    setActiveTab('database');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-bg text-white flex flex-col overflow-x-hidden">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        backendConnected={backendConnected}
        onReconnectBackend={refreshWorkspaceData}
      />

      <main className="flex-1">
        {activeTab === 'dashboard' && (
          <DashboardTab
            summary={summary}
            experiments={experiments}
            maintenanceItems={maintenanceItems}
            onNavigateTab={setActiveTab}
            onLoadExperiment={(exp) => handleLoadExperiment(exp, 'inspection')}
          />
        )}

        {activeTab === 'inspection' && (
          <ImageAnalysisWorkspace
            bundle={bundle}
            tools={tools}
            experiments={experiments}
            onBundleChange={setBundle}
            onExperimentSaved={handleExperimentSaved}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'rul' && (
          <RulAndMaintenanceTab
            bundle={bundle}
            tools={tools}
            maintenanceItems={maintenanceItems}
            onBundleChange={setBundle}
            onInspectToolPassport={handleInspectToolPassport}
          />
        )}

        {activeTab === 'database' && (
          <ExperimentsAndToolsTab
            experiments={experiments}
            tools={tools}
            initialToolId={focusedToolId}
            onSaveTool={handleSaveTool}
            onUpdateExperiment={handleUpdateExperiment}
            onDeleteExperiment={handleDeleteExperiment}
            onLoadExperiment={handleLoadExperiment}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab
            experiments={experiments}
            backendConnected={backendConnected}
            modelStatus={modelStatus}
            onModelStatusChange={setModelStatus}
          />
        )}

        {activeTab === 'reports' && (
          <ReportMaker
            bundle={bundle}
            experiments={experiments}
            backendConnected={backendConnected}
          />
        )}
      </main>

      <Footer onNavigateTab={setActiveTab} />
    </div>
  );
}
