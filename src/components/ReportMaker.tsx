import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Printer,
} from 'lucide-react';
import { ActiveAnalysisData } from '@/types/analysis';
import { exportReportToExcel, exportReportToWord, ReportExportPayload } from '@/utils/reportExport';

interface ReportMakerProps {
  analysisData?: ActiveAnalysisData;
}

export const ReportMaker: React.FC<ReportMakerProps> = ({ analysisData }) => {
  const currentDate = new Date().toISOString().split('T')[0];

  // Student Project Metadata
  const [studentName, setStudentName] = useState<string>('Student Researcher / Team 04');
  const [rollNumber, setRollNumber] = useState<string>('ME-2026-ECDM-042');
  const [projectGuide, setProjectGuide] = useState<string>('Project Guide / Faculty Advisor');
  const [department, setDepartment] = useState<string>('Department of Mechanical Engineering');
  const [reportId] = useState<string>(`ECDM-PROJ-${new Date().getFullYear()}-042`);
  const [customObservations, setCustomObservations] = useState<string>('');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const currentImage = analysisData?.imageSrc || null;
  const currentFileName = analysisData?.fileName || 'No micrograph loaded';
  const currentResolution = analysisData?.fileResolution || '--';
  const currentStage = analysisData?.stage || 'Fresh';
  const currentWear = analysisData?.wearMm ?? 0.0;
  const currentRul = analysisData?.rulPct ?? 100.0;
  const currentRoughness = analysisData?.roughnessRa ?? 0.0;
  const currentAreaLoss = analysisData?.areaLossPct ?? 0.0;
  const currentSolidity = analysisData?.solidity ?? 0.0;
  const currentVoltage = analysisData?.voltage ?? 55;
  const currentDutyCycle = analysisData?.dutyCycle ?? 50;
  const currentPulseOn = analysisData?.pulseOn ?? 50;
  const currentElectrolyte = analysisData?.electrolyte ?? 20;
  const currentFeedRate = analysisData?.feedRate ?? 10;
  const currentMachiningTime = analysisData?.machiningTime ?? 25;
  const currentR2 = analysisData?.modelR2 ?? '0.000';
  const currentRmse = analysisData?.modelRmse ?? '--';
  const currentAccuracy = analysisData?.accuracy ?? '--';
  const currentTipRecession = analysisData?.tipRecessionMm ?? currentWear;
  const currentCornerRounding = analysisData?.cornerRoundingUm ?? 0.0;
  const currentSideTaper = analysisData?.sideTaperDeg ?? 0.0;
  const currentWearVolume = analysisData?.wearVolumeMm3 ?? 0.0;
  const currentWearMode = analysisData?.detectedWearMode || 'Awaiting Micrograph Ingestion';
  const currentPitting = analysisData?.pittingCount ?? 0;

  useEffect(() => {
    if (analysisData?.imageSrc) {
      const trainStatusText =
        analysisData.calibratedCount > 0
          ? `Model fine-tuned on ${analysisData.calibratedCount} laboratory dataset specimens (Validated R² = ${analysisData.modelR2}). `
          : 'Model currently in baseline untrained state (0 laboratory images trained). ';

      setCustomObservations(
        `Experimental analysis for uploaded micrograph "${analysisData.fileName}". ` +
          `Tool wear detection identified: ${analysisData.detectedWearMode || 'Corner Rounding & Tip Recession'} ` +
          `with ${analysisData.wearMm.toFixed(3)} mm tip recession, ${analysisData.cornerRoundingUm || 0} µm corner rounding, ` +
          `and ${analysisData.rulPct.toFixed(1)}% Remaining Useful Life. ` +
          `${trainStatusText}${analysisData.actionText}`
      );
    } else {
      setCustomObservations(
        'Standby: Metrology system initialized in raw untrained baseline state. Ingest laboratory electrode micrographs to begin automated edge extraction, tool wear quantification, and model training.'
      );
    }
  }, [analysisData]);

  const buildPayload = (): ReportExportPayload => ({
    reportId,
    studentName,
    rollNumber,
    projectGuide,
    department,
    customObservations,
    fileName: currentFileName,
    resolution: currentResolution,
    stage: currentStage,
    wearMm: currentWear,
    rulPct: currentRul,
    roughnessRa: currentRoughness,
    areaLossPct: currentAreaLoss,
    solidity: currentSolidity,
    tipRecessionMm: currentTipRecession,
    cornerRoundingUm: currentCornerRounding,
    sideTaperDeg: currentSideTaper,
    wearVolumeMm3: currentWearVolume,
    wearMode: currentWearMode,
    pittingCount: currentPitting,
    voltage: currentVoltage,
    dutyCycle: currentDutyCycle,
    pulseOn: currentPulseOn,
    electrolyte: currentElectrolyte,
    feedRate: currentFeedRate,
    machiningTime: currentMachiningTime,
    modelR2: currentR2,
    modelRmse: currentRmse,
    accuracy: currentAccuracy,
  });

  const handleExcelExport = () => {
    const outName = exportReportToExcel(buildPayload());
    setDownloadSuccess(`Excel report exported: ${outName}`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  const handleWordExport = () => {
    const outName = exportReportToWord(buildPayload());
    setDownloadSuccess(`Word report exported: ${outName}`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  const stageColor =
    currentStage === 'Fresh'
      ? '#4ade80'
      : currentStage === 'Normal'
        ? '#60a5fa'
        : currentStage === 'Accelerated'
          ? '#f59e0b'
          : '#f87171';

  const stageBg =
    currentStage === 'Fresh'
      ? 'rgba(34, 197, 94, 0.15)'
      : currentStage === 'Normal'
        ? 'rgba(82, 168, 255, 0.15)'
        : currentStage === 'Accelerated'
          ? 'rgba(245, 158, 11, 0.15)'
          : 'rgba(239, 68, 68, 0.15)';

  return (
    <section id="report-maker" className="py-8 px-6 sm:px-10 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="mb-8 print:hidden flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
            LABORATORY REPORT &amp; EXPORT
          </div>
          <h2 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
            Tool Wear Report Generator
          </h2>
        </div>
        <p className="text-neutral-400 text-xs max-w-md font-mono leading-relaxed">
          Synced with your active micrograph, process parameters, and ML metrics. Export to Excel, Word, or print-ready PDF.
        </p>
      </div>

      {/* Main Grid: Left Editor (5 cols) & Right Live A4 Preview (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 flex flex-col gap-5 print:hidden">
          {/* Active Specimen Indicator */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] rounded-none">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[11px] text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Synced Specimen</span>
              </span>
              <span
                className="v-chip py-0.5 px-2 text-[10px] rounded-none font-semibold"
                style={{ backgroundColor: stageBg, color: stageColor }}
              >
                {currentStage.toUpperCase()} WEAR
              </span>
            </div>

            <div className="flex items-center gap-3.5 p-3 bg-black/60 border border-white/[0.08]">
              <div className="w-16 h-16 bg-black border border-white/10 flex-shrink-0 flex items-center justify-center overflow-hidden">
                {currentImage ? (
                  <img
                    src={currentImage}
                    alt={currentFileName}
                    className="w-full h-full object-contain p-1 filter contrast-125"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-mono text-[8px] text-neutral-500 bg-[#09090b]">
                    STANDBY
                  </div>
                )}
              </div>
              <div className="font-mono text-xs overflow-hidden">
                <div className="text-white font-medium truncate mb-1">{currentFileName}</div>
                <div className="text-neutral-400 text-[11px] mb-1">
                  Wear: <span className="text-white font-semibold">{currentWear.toFixed(3)} mm</span>
                </div>
                <div className="text-neutral-400 text-[11px]">
                  RUL: <span className="text-accent font-semibold">{currentRul.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Student & Project Details Form */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] rounded-none">
            <h3 className="font-display font-medium text-white text-sm sm:text-base mb-4 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-accent" />
              <span>Project &amp; Student Information</span>
            </h3>

            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                    Student Name / Group
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                    Roll / Student ID
                  </label>
                  <input
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                    Faculty Guide
                  </label>
                  <input
                    type="text"
                    value={projectGuide}
                    onChange={(e) => setProjectGuide(e.target.value)}
                    className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                  Project Findings &amp; Observations
                </label>
                <textarea
                  rows={3}
                  value={customObservations}
                  onChange={(e) => setCustomObservations(e.target.value)}
                  className="w-full bg-black/60 border border-white/[0.12] p-2.5 text-white focus:outline-none focus:border-accent leading-relaxed text-[11px]"
                />
              </div>
            </div>
          </div>

          {/* Export Actions */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] rounded-none">
            <h4 className="font-display font-medium text-white text-xs sm:text-sm uppercase tracking-wider mb-3">
              1-Click Export Report
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleExcelExport}
                className="btn-square text-xs py-2.5 px-4 font-mono uppercase tracking-wider justify-center bg-[#16a34a] hover:bg-[#15803d] text-white border-0"
              >
                <FileSpreadsheet size={15} />
                <span>Export Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={handleWordExport}
                className="btn-square text-xs py-2.5 px-4 font-mono uppercase tracking-wider justify-center bg-[#2563eb] hover:bg-[#1d4ed8] text-white border-0"
              >
                <FileText size={15} />
                <span>Export Word (.doc)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full mt-3 btn-ghost text-xs py-2 px-4 font-mono uppercase tracking-wider justify-center border-white/[0.15] hover:border-white/40"
            >
              <Printer size={14} />
              <span>Print / Save as PDF</span>
            </button>

            {downloadSuccess && (
              <div className="mt-3 p-2.5 bg-success/15 border border-success/30 text-success text-[11px] font-mono flex items-center gap-2">
                <CheckCircle2 size={13} className="flex-shrink-0" />
                <span className="truncate">{downloadSuccess}</span>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Live Student Report Preview */}
        <div
          id="printable-report-document"
          className="lg:col-span-7 tech-card p-6 sm:p-8 bg-[#0c0c0e] border border-white/[0.15] rounded-none shadow-2xl"
        >
          <div className="border-b border-white/[0.12] pb-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[10px] text-neutral-400 tracking-widest uppercase">
                STUDENT PROJECT LABORATORY REPORT // ECDM RESEARCH
              </span>
              <span className="font-mono text-xs text-white/70">{currentDate}</span>
            </div>

            <h3 className="font-display font-medium text-white text-xl sm:text-2xl mb-1">
              Sub-Micron Tool Wear Prediction in ECDM
            </h3>
            <p className="font-mono text-xs text-neutral-400">
              Department of Mechanical Engineering // Final Year Project
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className="font-mono text-xs text-neutral-400">
                REPORT ID: <span className="text-white font-medium">{reportId}</span>
              </span>
              <span className="text-white/20">|</span>
              <span
                className="v-chip py-0.5 px-2.5 text-xs font-semibold rounded-none border"
                style={{
                  backgroundColor: stageBg,
                  color: stageColor,
                  borderColor: `${stageColor}4d`,
                }}
              >
                TOOL STAGE: {currentStage.toUpperCase()}
              </span>
            </div>
          </div>

          {/* 1. Student & Project Information */}
          <div className="mb-6">
            <h4 className="font-mono text-xs text-white font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-accent" />
              <span>1. Student &amp; Project Information</span>
            </h4>

            <div className="grid grid-cols-2 gap-px bg-white/[0.08] border border-white/[0.08] font-mono text-xs">
              <div className="p-2.5 bg-black/70 text-neutral-400">Student Researcher</div>
              <div className="p-2.5 bg-black/60 text-white font-medium">{studentName}</div>

              <div className="p-2.5 bg-black/70 text-neutral-400">Roll / Student ID</div>
              <div className="p-2.5 bg-black/60 text-white font-medium">{rollNumber}</div>

              <div className="p-2.5 bg-black/70 text-neutral-400">Faculty Guide</div>
              <div className="p-2.5 bg-black/60 text-white font-medium">{projectGuide}</div>

              <div className="p-2.5 bg-black/70 text-neutral-400">Department</div>
              <div className="p-2.5 bg-black/60 text-white font-medium">{department}</div>
            </div>
          </div>

          {/* 2. Uploaded Micrograph Measurements */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="font-mono text-xs text-white font-semibold uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-success" />
                <span>2. Uploaded Micrograph Analysis</span>
              </h4>
              <span className="font-mono text-[11px] text-accent truncate max-w-[200px]">
                {currentFileName}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch bg-black/60 border border-white/[0.08] p-3 mb-2">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-black border border-white/20 overflow-hidden flex items-center justify-center mx-auto sm:mx-0">
                {currentImage ? (
                  <>
                    <img src={currentImage} alt={currentFileName} className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 right-0 bg-black/85 text-[8px] font-mono text-neutral-300 px-1 py-0.5">
                      {currentResolution}
                    </span>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center font-mono text-[9px] text-neutral-500 bg-[#09090b]">
                    <span className="text-accent/80 font-bold mb-1">[ STANDBY ]</span>
                    <span>No micrograph</span>
                  </div>
                )}
              </div>

              <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                <div className="p-2.5 bg-black/70 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Linear Wear</span>
                  <span className="text-base font-semibold text-white mt-1 block">
                    {currentWear.toFixed(3)} mm
                  </span>
                </div>

                <div className="p-2.5 bg-black/70 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Remaining Life</span>
                  <span className="text-base font-semibold mt-1 block" style={{ color: stageColor }}>
                    {currentRul.toFixed(1)}%
                  </span>
                </div>

                <div className="p-2.5 bg-black/70 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Roughness (Ra)</span>
                  <span className="text-base font-semibold text-[#f59e0b] mt-1 block">
                    {currentRoughness.toFixed(2)} µm
                  </span>
                </div>

                <div className="p-2.5 bg-black/70 border border-white/[0.08]">
                  <span className="text-[10px] text-neutral-400 uppercase block">Area Loss</span>
                  <span className="text-base font-semibold text-red-400 mt-1 block">
                    {currentAreaLoss.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 p-3 bg-black/60 border border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-white/[0.06]">
                <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider">
                  DETECTED WEAR PATTERN:
                </span>
                <span className="text-[11px] font-mono font-semibold text-accent">{currentWearMode}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Tip Loss (ΔL)</span>
                  <span className="text-xs sm:text-sm font-semibold text-white mt-0.5 block">
                    {currentTipRecession.toFixed(3)} mm
                  </span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Corner Radius (rc)</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#60a5fa] mt-0.5 block">
                    {currentCornerRounding} µm
                  </span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Side Taper (θ)</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#f59e0b] mt-0.5 block">
                    {currentSideTaper}°
                  </span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Wear Volume (ΔV)</span>
                  <span className="text-xs sm:text-sm font-semibold text-red-400 mt-0.5 block">
                    {currentWearVolume} mm³
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Experimental Process Parameters & ML Validation */}
          <div className="mb-6">
            <h4 className="font-mono text-xs text-white font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#f59e0b]" />
              <span>3. Experimental Process Parameters &amp; ML Validation</span>
            </h4>

            <div className="grid grid-cols-3 gap-px bg-white/[0.08] border border-white/[0.08] font-mono text-xs text-center">
              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">VOLTAGE</div>
              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">DUTY CYCLE</div>
              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">DURATION</div>

              <div className="p-2 bg-black/60 text-white font-medium">{currentVoltage} V</div>
              <div className="p-2 bg-black/60 text-white font-medium">{currentDutyCycle}%</div>
              <div className="p-2 bg-black/60 text-white font-medium">{currentMachiningTime} min</div>

              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">PULSE-ON</div>
              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">MODEL R² FIT</div>
              <div className="p-2 bg-black/70 text-neutral-400 text-[10px]">WEAR ERROR</div>

              <div className="p-2 bg-black/60 text-white font-medium">{currentPulseOn} µs</div>
              <div className="p-2 bg-black/60 text-accent font-semibold">{currentR2}</div>
              <div className="p-2 bg-black/60 text-white font-medium">{currentRmse} mm</div>
            </div>
          </div>

          {/* 4. Student Observations */}
          <div className="p-4 bg-black/80 border border-white/[0.1] font-mono text-xs mb-6">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider block mb-1.5">
              4. Student Observations &amp; Conclusion:
            </span>
            <p className="text-neutral-200 leading-relaxed">{customObservations}</p>
          </div>

          {/* Sign-Off Block */}
          <div className="border-t border-white/[0.1] pt-4 font-mono text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] text-neutral-400">
              <div className="p-3 bg-black/50 border border-white/[0.08]">
                <span className="block text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                  Student Researcher
                </span>
                <span className="text-white font-semibold block">{studentName}</span>
                <span className="text-neutral-400 text-[10px] block">Roll ID: {rollNumber}</span>
                <div className="mt-3 pt-2 border-t border-dashed border-white/20 text-[9px] text-neutral-400">
                  Signature &amp; Date: ____________________
                </div>
              </div>

              <div className="p-3 bg-black/50 border border-white/[0.08]">
                <span className="block text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                  Faculty Guide / Project Evaluator
                </span>
                <span className="text-white font-semibold block">{projectGuide}</span>
                <span className="text-neutral-400 text-[10px] block">{department}</span>
                <div className="mt-3 pt-2 border-t border-dashed border-white/20 text-[9px] text-neutral-400">
                  Approval Stamp / Grade: ____________________
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReportMaker;
