import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Printer,
} from 'lucide-react';
import { ActiveAnalysisBundle, ExperimentRecord } from '@/types/analysis';
import { ecdmApi } from '@/services/api';
import {
  exportReportToExcel,
  exportReportToWord,
  ReportExportPayload,
} from '@/utils/reportExport';
import { estimateRulClient, getWearColor } from '@/utils/wearPhysics';

interface ReportMakerProps {
  bundle: ActiveAnalysisBundle;
  experiments: ExperimentRecord[];
  backendConnected: boolean;
}

export const ReportMaker: React.FC<ReportMakerProps> = ({
  bundle,
  experiments,
  backendConnected,
}) => {
  const [selectedSourceId, setSelectedSourceId] = useState<string>('ACTIVE_SESSION');
  const [projectTitle, setProjectTitle] = useState<string>(
    'Sub-Micron Tool Wear Assessment & Predictive Maintenance in ECDM'
  );
  const [reportId, setReportId] = useState<string>(`ECDM-RPT-${new Date().getFullYear()}-001`);
  const [studentName, setStudentName] = useState<string>('Student Researcher / Team');
  const [rollNumber, setRollNumber] = useState<string>('ME-2026-042');
  const [projectGuide, setProjectGuide] = useState<string>('Faculty Project Guide');
  const [department, setDepartment] = useState<string>('Department of Mechanical Engineering');
  const [conclusion, setConclusion] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPdfDownloading, setIsPdfDownloading] = useState<boolean>(false);

  const selectedExp = useMemo(
    () =>
      selectedSourceId === 'ACTIVE_SESSION'
        ? null
        : experiments.find((e) => e.experiment_id === selectedSourceId) || null,
    [experiments, selectedSourceId]
  );

  // Unified snapshot from either saved experiment or current active analysis session
  const snap = useMemo(() => {
    if (selectedExp) {
      const rulEst = estimateRulClient(selectedExp.tip_recession_mm, {
        voltage: selectedExp.voltage_v,
        dutyCycle: selectedExp.duty_cycle,
        pulseOn: selectedExp.pulse_on_us,
        electrolyte: selectedExp.electrolyte_wt_pct,
        feedRate: selectedExp.feed_rate_um_s,
        machiningTime: selectedExp.machining_duration_min,
      });
      return {
        toolId: selectedExp.tool_id,
        experimentId: selectedExp.experiment_id,
        experimentDate: selectedExp.experiment_date,
        freshImage: selectedExp.fresh_image_data || null,
        usedImage: selectedExp.used_image_data || null,
        overlayImage: selectedExp.overlay_image_data || null,
        calibrationMode: selectedExp.calibration_mode,
        initialDiameterMm: selectedExp.initial_diameter_mm,
        usedDiameterMm: selectedExp.used_diameter_mm,
        diameterReductionMm: selectedExp.diameter_reduction_mm,
        tipRecessionMm: selectedExp.tip_recession_mm,
        cornerRoundingUm: selectedExp.corner_rounding_um,
        sideTaperDeg: selectedExp.side_taper_deg,
        wearVolumeMm3: selectedExp.wear_volume_mm3,
        wearPercentage: selectedExp.wear_percentage,
        roughnessRa: selectedExp.roughness_ra_um,
        aiClassification: selectedExp.ai_classification,
        confidence: selectedExp.classification_confidence ?? null,
        rulRemainingMin: selectedExp.rul_remaining_min ?? rulEst.estimated_remaining_min,
        rulPercentage: selectedExp.rul_percentage ?? rulEst.rul_percentage,
        rulMethod: selectedExp.rul_method,
        maintenanceAction: selectedExp.maintenance_action,
        maintenancePriority: selectedExp.maintenance_priority,
        maintenanceReason: selectedExp.maintenance_reason,
        voltage: selectedExp.voltage_v,
        dutyCycle: Math.round(selectedExp.duty_cycle * 100),
        pulseOn: selectedExp.pulse_on_us,
        electrolyte: selectedExp.electrolyte_wt_pct,
        feedRate: selectedExp.feed_rate_um_s,
        machiningTime: selectedExp.machining_duration_min,
        progression: rulEst.wear_progression,
      };
    }

    const v = bundle.vision;
    const c = bundle.classification;
    const r = bundle.rul;
    return {
      toolId: bundle.toolId,
      experimentId: bundle.experimentId,
      experimentDate: bundle.experimentDate,
      freshImage: bundle.freshImageSrc,
      usedImage: bundle.usedImageSrc,
      overlayImage: v?.wear_overlay_b64 || null,
      calibrationMode: v?.calibration_mode || 'estimated',
      initialDiameterMm: v?.initial_diameter_mm ?? bundle.knownDiameterMm,
      usedDiameterMm: v?.used_diameter_mm ?? bundle.knownDiameterMm,
      diameterReductionMm: v?.diameter_reduction_mm ?? 0,
      tipRecessionMm: v?.tip_recession_mm ?? 0,
      cornerRoundingUm: v?.corner_rounding_um ?? 0,
      sideTaperDeg: v?.side_taper_deg ?? 0,
      wearVolumeMm3: v?.wear_volume_mm3 ?? 0,
      wearPercentage: v?.wear_percentage ?? 0,
      roughnessRa: v?.roughness_ra ?? 0,
      aiClassification: c?.ai_classification || 'Fresh',
      confidence: c?.classification_confidence ?? null,
      rulRemainingMin: r?.estimated_remaining_min ?? null,
      rulPercentage: r?.rul_percentage ?? null,
      rulMethod: r?.rul_method || 'indicative-baseline',
      maintenanceAction: r?.maintenance_action || 'Continue operation',
      maintenancePriority: r?.maintenance_priority || 'Low',
      maintenanceReason:
        r?.maintenance_reason || 'Run image analysis or select a saved experiment to populate recommendations.',
      voltage: bundle.params.voltage,
      dutyCycle: Math.round(bundle.params.dutyCycle * 100),
      pulseOn: bundle.params.pulseOn,
      electrolyte: bundle.params.electrolyte,
      feedRate: bundle.params.feedRate,
      machiningTime: bundle.params.machiningTime,
      progression: r?.wear_progression || [],
    };
  }, [bundle, selectedExp]);

  useEffect(() => {
    setConclusion(
      `Post-experiment optical evaluation for Tool ${snap.toolId} (Experiment ${snap.experimentId}) measured a tip recession of ${snap.tipRecessionMm.toFixed(
        3
      )} mm (${snap.wearPercentage.toFixed(1)}% of wear limit) and tip diameter reduction of ${snap.diameterReductionMm.toFixed(
        3
      )} mm (${snap.calibrationMode} scale). Condition is classified as ${snap.aiClassification}. Recommended maintenance action: ${snap.maintenanceAction}.`
    );
  }, [
    snap.toolId,
    snap.experimentId,
    snap.tipRecessionMm,
    snap.wearPercentage,
    snap.diameterReductionMm,
    snap.calibrationMode,
    snap.aiClassification,
    snap.maintenanceAction,
  ]);

  const buildExportPayload = (): ReportExportPayload => ({
    reportId,
    projectTitle,
    toolId: snap.toolId,
    experimentId: snap.experimentId,
    experimentDate: snap.experimentDate,
    studentName,
    rollNumber,
    projectGuide,
    department,
    conclusion,
    calibrationMode: snap.calibrationMode,
    initialDiameterMm: snap.initialDiameterMm,
    usedDiameterMm: snap.usedDiameterMm,
    diameterReductionMm: snap.diameterReductionMm,
    tipRecessionMm: snap.tipRecessionMm,
    cornerRoundingUm: snap.cornerRoundingUm,
    sideTaperDeg: snap.sideTaperDeg,
    wearVolumeMm3: snap.wearVolumeMm3,
    wearPercentage: snap.wearPercentage,
    roughnessRa: snap.roughnessRa,
    aiClassification: snap.aiClassification,
    classificationConfidence: snap.confidence,
    rulRemainingMin: snap.rulRemainingMin,
    rulPercentage: snap.rulPercentage,
    rulMethod: snap.rulMethod,
    maintenanceAction: snap.maintenanceAction,
    maintenancePriority: snap.maintenancePriority,
    maintenanceReason: snap.maintenanceReason,
    voltage: snap.voltage,
    dutyCycle: snap.dutyCycle,
    pulseOn: snap.pulseOn,
    electrolyte: snap.electrolyte,
    feedRate: snap.feedRate,
    machiningTime: snap.machiningTime,
    freshImageData: snap.freshImage,
    usedImageData: snap.usedImage,
    overlayImageData: snap.overlayImage,
  });

  const handleDownloadPdf = async () => {
    if (!backendConnected) {
      window.print();
      setStatusMsg('Backend offline: opened browser Print / Save as PDF dialog.');
      return;
    }
    setIsPdfDownloading(true);
    try {
      const blob = await ecdmApi.downloadPdfReport({
        report_id: reportId,
        project_title: projectTitle,
        tool_id: snap.toolId,
        experiment_id: snap.experimentId,
        experiment_date: snap.experimentDate,
        student_name: studentName,
        roll_number: rollNumber,
        project_guide: projectGuide,
        department,
        voltage_v: snap.voltage,
        duty_cycle: snap.dutyCycle / 100,
        pulse_on_us: snap.pulseOn,
        electrolyte_wt_pct: snap.electrolyte,
        feed_rate_um_s: snap.feedRate,
        machining_duration_min: snap.machiningTime,
        fresh_image_data: snap.freshImage,
        used_image_data: snap.usedImage,
        overlay_image_data: snap.overlayImage,
        calibration_mode: snap.calibrationMode,
        initial_diameter_mm: snap.initialDiameterMm,
        used_diameter_mm: snap.usedDiameterMm,
        diameter_reduction_mm: snap.diameterReductionMm,
        tip_recession_mm: snap.tipRecessionMm,
        corner_rounding_um: snap.cornerRoundingUm,
        side_taper_deg: snap.sideTaperDeg,
        wear_percentage: snap.wearPercentage,
        roughness_ra_um: snap.roughnessRa,
        ai_classification: snap.aiClassification,
        classification_confidence: snap.confidence,
        rul_remaining_min: snap.rulRemainingMin,
        rul_percentage: snap.rulPercentage,
        rul_method: snap.rulMethod,
        wear_progression: snap.progression,
        maintenance_action: snap.maintenanceAction,
        maintenance_priority: snap.maintenancePriority,
        maintenance_reason: snap.maintenanceReason,
        conclusion,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ECDM_Report_${snap.experimentId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMsg(`PDF downloaded: ECDM_Report_${snap.experimentId}.pdf`);
    } catch {
      window.print();
      setStatusMsg('Opened browser Print / Save as PDF dialog.');
    } finally {
      setIsPdfDownloading(false);
    }
  };

  const stageColor = getWearColor(snap.aiClassification);

  return (
    <section id="report-maker" className="py-8 px-6 sm:px-8 max-w-7xl mx-auto w-full">
      <div className="mb-8 print:hidden flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            AUTOMATED ENGINEERING LABORATORY REPORT
          </div>
          <h1 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Report Generator (PDF, Excel &amp; Word)
          </h1>
        </div>
        <p className="text-neutral-400 text-xs max-w-md font-mono">
          Choose the active analysis session or any saved experiment to generate a complete lab report.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Controls (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-5 print:hidden">
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] font-mono text-xs space-y-3">
            <label className="text-[10.5px] text-neutral-400 uppercase block">
              Data Source (Active Analysis or Saved Experiment)
            </label>
            <select
              value={selectedSourceId}
              onChange={(e) => setSelectedSourceId(e.target.value)}
              className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
            >
              <option value="ACTIVE_SESSION">
                Current Active Session ({bundle.experimentId} • {bundle.toolId})
              </option>
              {experiments.map((exp) => (
                <option key={exp.experiment_id} value={exp.experiment_id}>
                  {exp.experiment_id} — {exp.tool_id} ({exp.ai_classification}, {exp.tip_recession_mm.toFixed(3)} mm)
                </option>
              ))}
            </select>
          </div>

          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] space-y-3 font-mono text-xs">
            <h2 className="font-display font-medium text-white text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-accent" />
              <span>Report &amp; Investigator Details</span>
            </h2>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Project Title</label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-400 uppercase block mb-1">Report ID</label>
                <input
                  type="text"
                  value={reportId}
                  onChange={(e) => setReportId(e.target.value)}
                  className="w-full bg-black border border-white/15 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 uppercase block mb-1">Student Name</label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full bg-black border border-white/15 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 uppercase block mb-1">Roll / ID</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="w-full bg-black border border-white/15 px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-neutral-400 uppercase block mb-1">Faculty Guide</label>
                <input
                  type="text"
                  value={projectGuide}
                  onChange={(e) => setProjectGuide(e.target.value)}
                  className="w-full bg-black border border-white/15 px-3 py-2 text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-black border border-white/15 px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="text-[10px] text-neutral-400 uppercase block mb-1">Engineering Conclusion</label>
              <textarea
                rows={4}
                value={conclusion}
                onChange={(e) => setConclusion(e.target.value)}
                className="w-full bg-black border border-white/15 p-2.5 text-white text-[11px] leading-relaxed"
              />
            </div>
          </div>

          {/* Export Buttons */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isPdfDownloading}
                onClick={handleDownloadPdf}
                className="btn-square text-xs py-2.5 px-3 font-mono uppercase justify-center"
              >
                <Download className="w-4 h-4" />
                <span>{isPdfDownloading ? 'Generating PDF...' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="btn-ghost text-xs py-2.5 px-3 font-mono uppercase justify-center"
              >
                <Printer className="w-4 h-4" />
                <span>Print A4 PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const file = exportReportToExcel(buildExportPayload());
                  setStatusMsg(`Excel exported: ${file}`);
                }}
                className="btn-square text-xs py-2.5 px-3 font-mono uppercase justify-center bg-[#16a34a] hover:bg-[#15803d] text-white border-0"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const file = exportReportToWord(buildExportPayload());
                  setStatusMsg(`Word exported: ${file}`);
                }}
                className="btn-square text-xs py-2.5 px-3 font-mono uppercase justify-center bg-[#2563eb] hover:bg-[#1d4ed8] text-white border-0"
              >
                <FileText className="w-4 h-4" />
                <span>Word (.doc)</span>
              </button>
            </div>

            {statusMsg && (
              <div className="p-2.5 bg-success/15 border border-success/30 text-success text-[11px] font-mono flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="truncate">{statusMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right A4 Report Preview (7 cols) */}
        <div
          id="printable-report-document"
          className="lg:col-span-7 tech-card p-6 sm:p-8 bg-[#0c0c0e] border border-white/[0.15] shadow-2xl space-y-6"
        >
          {/* 1 & 2. Title, Report ID, Tool ID, Experiment ID */}
          <div className="border-b border-white/[0.12] pb-4">
            <div className="flex flex-wrap justify-between font-mono text-[10px] text-neutral-400 uppercase mb-1.5">
              <span>REPORT ID: {reportId}</span>
              <span>DATE: {snap.experimentDate}</span>
            </div>
            <h2 className="font-display font-medium text-white text-xl sm:text-2xl mb-1">{projectTitle}</h2>
            <p className="font-mono text-xs text-neutral-400">
              {department} • Investigator: {studentName} ({rollNumber}) • Guide: {projectGuide}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-3 font-mono text-xs">
              <span className="text-neutral-300">
                TOOL ID: <b className="text-white">{snap.toolId}</b>
              </span>
              <span className="text-neutral-300">
                EXPERIMENT ID: <b className="text-white">{snap.experimentId}</b>
              </span>
              <span
                className="px-2.5 py-0.5 text-[11px] font-semibold border"
                style={{ color: stageColor, borderColor: `${stageColor}50`, backgroundColor: `${stageColor}15` }}
              >
                {snap.aiClassification.toUpperCase()}
              </span>
            </div>
          </div>

          {/* 3. Experiment Details */}
          <div>
            <h3 className="font-mono text-xs text-white font-semibold uppercase mb-2">
              1. Experiment Parameters
            </h3>
            <div className="grid grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08] font-mono text-xs">
              <div className="p-2 bg-black/70 text-neutral-400">Voltage: <b className="text-white">{snap.voltage} V</b></div>
              <div className="p-2 bg-black/70 text-neutral-400">Duty Cycle: <b className="text-white">{snap.dutyCycle}%</b></div>
              <div className="p-2 bg-black/70 text-neutral-400">Duration: <b className="text-white">{snap.machiningTime} min</b></div>
              <div className="p-2 bg-black/70 text-neutral-400">Pulse-On: <b className="text-white">{snap.pulseOn} µs</b></div>
              <div className="p-2 bg-black/70 text-neutral-400">Electrolyte: <b className="text-white">{snap.electrolyte} wt%</b></div>
              <div className="p-2 bg-black/70 text-neutral-400">Feed Rate: <b className="text-white">{snap.feedRate} µm/s</b></div>
            </div>
          </div>

          {/* 4, 5, 6. Fresh, Used & Overlay Images */}
          <div>
            <h3 className="font-mono text-xs text-white font-semibold uppercase mb-2">
              2. Optical Images &amp; Detected Wear Overlay
            </h3>
            <div className="grid grid-cols-3 gap-3 font-mono text-[10px]">
              {[
                { label: 'Fresh Reference', src: snap.freshImage },
                { label: 'Used Tool', src: snap.usedImage },
                { label: 'Wear Overlay', src: snap.overlayImage },
              ].map((img) => (
                <div key={img.label} className="bg-black/60 border border-white/[0.1] p-2 text-center">
                  <div className="aspect-square bg-black flex items-center justify-center overflow-hidden mb-1.5">
                    {img.src ? (
                      <img src={img.src} alt={img.label} className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-neutral-500">Not provided</span>
                    )}
                  </div>
                  <span className="text-neutral-300">{img.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 7. Wear Measurement Table */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-mono text-xs text-white font-semibold uppercase">
                3. Wear Measurement Table
              </h3>
              <span className="font-mono text-[10px] text-accent uppercase">
                Scale: {snap.calibrationMode}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">INITIAL DIA</span>
                <b className="text-white">{snap.initialDiameterMm.toFixed(3)} mm</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">USED DIA</span>
                <b className="text-white">{snap.usedDiameterMm.toFixed(3)} mm</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">DIA REDUCTION</span>
                <b className="text-white">{snap.diameterReductionMm.toFixed(3)} mm</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">TIP RECESSION</span>
                <b className="text-white">{snap.tipRecessionMm.toFixed(3)} mm</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">CORNER ROUNDING</span>
                <b className="text-white">{snap.cornerRoundingUm} µm</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">FLANK TAPER</span>
                <b className="text-white">{snap.sideTaperDeg}°</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">WEAR %</span>
                <b className="text-white">{snap.wearPercentage.toFixed(1)}%</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">ROUGHNESS Ra</span>
                <b className="text-white">{snap.roughnessRa.toFixed(2)} µm</b>
              </div>
            </div>
          </div>

          {/* 8 & 9 & 10. Classification, RUL & Graph */}
          <div className="space-y-3">
            <h3 className="font-mono text-xs text-white font-semibold uppercase">
              4. AI Classification, RUL Estimate &amp; Progression Graph
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">AI CLASSIFICATION</span>
                <b style={{ color: stageColor }}>{snap.aiClassification}</b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">REMAINING USEFUL LIFE</span>
                <b className="text-white">
                  {snap.rulRemainingMin !== null ? `${snap.rulRemainingMin} min (${snap.rulPercentage}%)` : '--'}
                </b>
              </div>
              <div className="p-2.5 bg-black/60 border border-white/[0.08]">
                <span className="text-[9.5px] text-neutral-400 block">RUL METHOD</span>
                <b className="text-neutral-200">{snap.rulMethod}</b>
              </div>
            </div>

            {snap.progression.length >= 2 && (
              <div className="p-3 bg-black/60 border border-white/[0.08]">
                <svg viewBox="0 0 520 140" className="w-full h-32">
                  <line x1="36" y1="115" x2="500" y2="115" stroke="rgba(255,255,255,0.25)" />
                  <line x1="36" y1="15" x2="36" y2="115" stroke="rgba(255,255,255,0.25)" />
                  {(() => {
                    const maxT = snap.progression[snap.progression.length - 1]?.time_min || 60;
                    const maxW = Math.max(0.32, ...snap.progression.map((p) => p.wear_mm));
                    const yLim = 115 - (0.25 / maxW) * 90;
                    const pts = snap.progression
                      .map((p) => `${36 + (p.time_min / maxT) * 464},${115 - (p.wear_mm / maxW) * 90}`)
                      .join(' ');
                    return (
                      <>
                        <line x1="36" y1={yLim} x2="500" y2={yLim} stroke="#ef4444" strokeDasharray="4,3" />
                        <polyline fill="none" stroke="#52a8ff" strokeWidth="2" points={pts} />
                        <text x="4" y="118" fill="#9ca3af" fontSize="8" fontFamily="monospace">0</text>
                        <text x="4" y="22" fill="#9ca3af" fontSize="8" fontFamily="monospace">{maxW.toFixed(2)}</text>
                        <text x="456" y="130" fill="#9ca3af" fontSize="8" fontFamily="monospace">{maxT.toFixed(0)} min</text>
                      </>
                    );
                  })()}
                </svg>
              </div>
            )}
          </div>

          {/* 11 & 12. Maintenance Recommendation & Conclusion */}
          <div className="space-y-3">
            <div className="p-3.5 bg-black/70 border border-white/[0.1] font-mono text-xs">
              <span className="text-[10px] text-neutral-400 uppercase block mb-1">
                5. Predictive Maintenance Recommendation ({snap.maintenancePriority} Priority)
              </span>
              <div className="text-white font-semibold mb-1">{snap.maintenanceAction}</div>
              <p className="text-neutral-300 font-sans text-xs">{snap.maintenanceReason}</p>
            </div>

            <div className="p-3.5 bg-black/70 border border-white/[0.1] font-mono text-xs">
              <span className="text-[10px] text-neutral-400 uppercase block mb-1">
                6. Conclusion
              </span>
              <p className="text-neutral-200 font-sans text-xs leading-relaxed">{conclusion}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReportMaker;
