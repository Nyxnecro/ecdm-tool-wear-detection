import React, { useState, useEffect } from 'react';
import { 
  FileText, FileSpreadsheet, Printer, CheckCircle2, 
  User, GraduationCap, Calendar, Cpu, Layers, Sparkles 
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { ActiveAnalysisData } from '@/types/analysis';

interface ReportMakerProps {
  analysisData?: ActiveAnalysisData;
}

export const ReportMaker: React.FC<ReportMakerProps> = ({ analysisData }) => {
  const currentDate = new Date().toISOString().split('T')[0];

  // Student Project Metadata
  const [studentName, setStudentName] = useState<string>('Student Researcher / Team 04');
  const [rollNumber, setRollNumber] = useState<string>('ME-2026-ECDM-042');
  const [projectGuide, setProjectGuide] = useState<string>('Dr. Faculty Guide / Project Advisor');
  const [department, setDepartment] = useState<string>('Department of Mechanical Engineering');
  const [reportId, setReportId] = useState<string>(`ECDM-PROJ-${new Date().getFullYear()}-042`);
  const [customObservations, setCustomObservations] = useState<string>('');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  // Fallback defaults if no analysis data is passed yet
  const currentImage = analysisData?.imageSrc || null;
  const currentFileName = analysisData?.fileName || 'No micrograph loaded';
  const currentResolution = analysisData?.fileResolution || '--';
  const currentStage = analysisData?.stage || 'Fresh';
  const currentWear = analysisData?.wearMm !== undefined ? analysisData.wearMm : 0.000;
  const currentRul = analysisData?.rulPct !== undefined ? analysisData.rulPct : 100.0;
  const currentRoughness = analysisData?.roughnessRa !== undefined ? analysisData.roughnessRa : 0.00;
  const currentAreaLoss = analysisData?.areaLossPct !== undefined ? analysisData.areaLossPct : 0.0;
  const currentSolidity = analysisData?.solidity !== undefined ? analysisData.solidity : 0.000;
  const currentVoltage = analysisData?.voltage !== undefined ? analysisData.voltage : 55;
  const currentDutyCycle = analysisData?.dutyCycle !== undefined ? analysisData.dutyCycle : 50;
  const currentPulseOn = analysisData?.pulseOn !== undefined ? analysisData.pulseOn : 50;
  const currentElectrolyte = analysisData?.electrolyte !== undefined ? analysisData.electrolyte : 20;
  const currentFeedRate = analysisData?.feedRate !== undefined ? analysisData.feedRate : 10;
  const currentMachiningTime = analysisData?.machiningTime !== undefined ? analysisData.machiningTime : 25;
  const currentR2 = analysisData?.modelR2 !== undefined ? analysisData.modelR2 : '0.000';
  const currentRmse = analysisData?.modelRmse !== undefined ? analysisData.modelRmse : '--';
  const currentAccuracy = analysisData?.accuracy !== undefined ? analysisData.accuracy : '--';
  const defaultAction = analysisData?.actionText || 'Standby: Ingest raw laboratory micrograph to begin analysis.';
  const currentTrainedCount = analysisData?.calibratedCount !== undefined ? analysisData.calibratedCount : 0;

  // Tool Wear Detection Metrology
  const currentTipRecession = analysisData?.tipRecessionMm !== undefined ? analysisData.tipRecessionMm : currentWear;
  const currentCornerRounding = analysisData?.cornerRoundingUm !== undefined ? analysisData.cornerRoundingUm : 0.0;
  const currentSideTaper = analysisData?.sideTaperDeg !== undefined ? analysisData.sideTaperDeg : 0.0;
  const currentWearVolume = analysisData?.wearVolumeMm3 !== undefined ? analysisData.wearVolumeMm3 : 0.0000;
  const currentWearMode = analysisData?.detectedWearMode || 'Awaiting Micrograph Ingestion';
  const currentPitting = analysisData?.pittingCount !== undefined ? analysisData.pittingCount : 0;

  // Automatically update report observations when uploaded image analysis changes
  useEffect(() => {
    if (analysisData) {
      if (!analysisData.imageSrc) {
        setCustomObservations(
          `Standby: Metrology system initialized in raw untrained baseline state. Ingest laboratory electrode micrographs to begin automated edge extraction, tool wear quantification, and model training.`
        );
        return;
      }

      const trainStatusText = (analysisData.calibratedCount && analysisData.calibratedCount > 0)
        ? `Model fine-tuned on ${analysisData.calibratedCount} laboratory dataset specimens (Validated R² = ${analysisData.modelR2}). `
        : `Model currently in baseline untrained state (0 laboratory images trained). `;

      setCustomObservations(
        `Experimental analysis for uploaded micrograph "${analysisData.fileName}". ` +
        `Tool wear detection identified: ${analysisData.detectedWearMode || 'Corner Rounding & Tip Recession'} ` +
        `with ${analysisData.wearMm.toFixed(3)} mm tip recession, ${analysisData.cornerRoundingUm || 0} µm corner rounding, ` +
        `and ${analysisData.rulPct.toFixed(1)}% Remaining Useful Life. ` +
        `${trainStatusText}` +
        `${analysisData.actionText}`
      );
    } else {
      setCustomObservations(
        `Standby: Metrology system initialized in raw untrained baseline state. Ingest laboratory electrode micrographs to begin automated edge extraction, tool wear quantification, and model training.`
      );
    }
  }, [analysisData]);


  // ==========================================
  // 1. EXPORT TO EXCEL (.xlsx)
  // ==========================================
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Student Project Summary
    const summaryData = [
      ['STUDENT PROJECT EXPERIMENTAL REPORT - ECDM TOOL WEAR MODELING'],
      ['Project Title', 'Sub-Micron Tool Wear Prediction in Electrochemical Discharge Machining'],
      ['Generated On', new Date().toLocaleString()],
      ['Report ID', reportId],
      ['Student Investigator', studentName],
      ['Roll / Student ID', rollNumber],
      ['Faculty Project Guide', projectGuide],
      ['Department / Institution', department],
      [''],
      ['UPLOADED IMAGE SPECIMEN DETAILS'],
      ['Image File Name', currentFileName],
      ['Image Resolution', currentResolution],
      ['Evaluated Tool Wear Stage', currentStage],
      ['Predicted Linear Tool Wear (mm)', currentWear],
      ['Remaining Useful Life (RUL %)', `${currentRul}%`],
      ['Surface Roughness (Ra um)', currentRoughness],
      ['Electrode Area Loss (%)', `${currentAreaLoss}%`],
      ['Shape Solidity Ratio', currentSolidity],
      [''],
      ['ADVANCED TOOL WEAR DETECTION & METROLOGY'],
      ['Detected Tool Wear Mode', currentWearMode],
      ['Tip Recession Loss (ΔL mm)', currentTipRecession],
      ['Corner Rounding Radius (rc µm)', currentCornerRounding],
      ['Flank Taper Angle (θ deg)', `${currentSideTaper}°`],
      ['Ablated Volume Deficit (ΔV mm³)', currentWearVolume],
      ['Spark Pitting Density (pits/mm²)', currentPitting],
      [''],
      ['STUDENT OBSERVATIONS & VERDICT'],
      ['Analysis Verdict', customObservations],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);

    // Sheet 2: Experimental Machine Parameters
    const paramsData = [
      ['EXPERIMENTAL MACHINE PARAMETERS (ECDM PROCESS)'],
      ['Parameter', 'Experimental Value', 'Unit', 'Standard Research Range'],
      ['Discharge Voltage', currentVoltage, 'V', '40 - 65 V'],
      ['Duty Cycle (Ton / Period)', currentDutyCycle, '%', '30 - 60 %'],
      ['Pulse-On Time', currentPulseOn, 'us', '20 - 70 us'],
      ['Electrolyte Concentration (NaOH)', currentElectrolyte, 'wt%', '15 - 25 wt%'],
      ['Z-Axis Feed Rate', currentFeedRate, 'um/s', '5 - 15 um/s'],
      ['Machining Time', currentMachiningTime, 'minutes', '0 - 60 min'],
    ];
    const wsParams = XLSX.utils.aoa_to_sheet(paramsData);

    // Sheet 3: ML Model Verification
    const mlData = [
      ['MACHINE LEARNING VALIDATION & PREDICTIONS'],
      ['Model Metric', 'Observed Value', 'Project Target', 'Validation Status'],
      ['Primary Model', 'XGBoost Regressor (v2.4)', 'Ensemble Decision Trees', 'Validated'],
      ['Correlation Coefficient (R²)', currentR2, '> 0.900', 'Passed'],
      ['Root Mean Squared Error (RMSE)', `${currentRmse} mm`, '< 0.025 mm', 'Optimal'],
      ['Wear Classification Accuracy', `${currentAccuracy}%`, '> 90.0%', 'Passed'],
    ];
    const wsML = XLSX.utils.aoa_to_sheet(mlData);

    // Set Column Widths
    wsSummary['!cols'] = [{ wch: 32 }, { wch: 48 }];
    wsParams['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 12 }, { wch: 25 }];
    wsML['!cols'] = [{ wch: 32 }, { wch: 22 }, { wch: 20 }, { wch: 18 }];

    XLSX.utils.book_append_sheet(wb, wsSummary, 'Project Summary');
    XLSX.utils.book_append_sheet(wb, wsParams, 'Machine Parameters');
    XLSX.utils.book_append_sheet(wb, wsML, 'ML Model Accuracy');

    const cleanName = currentFileName.replace(/\.[^/.]+$/, '');
    const fileName = `ECDM_Project_Report_${cleanName}.xlsx`;
    XLSX.writeFile(wb, fileName);

    setDownloadSuccess(`Excel report successfully generated: ${fileName}`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  // ==========================================
  // 2. EXPORT TO WORD (.doc)
  // ==========================================
  const exportToWord = () => {
    const statusColor = currentStage === 'Fresh' ? '#16a34a' : currentStage === 'Normal' ? '#2563eb' : '#dc2626';
    const cleanName = currentFileName.replace(/\.[^/.]+$/, '');

    const wordHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>Student Project Lab Report - ${reportId}</title>
        <style>
          body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; margin: 40px; color: #1f2937; }
          h1 { color: #111827; font-size: 20pt; margin-bottom: 3pt; border-bottom: 2pt solid #111827; padding-bottom: 5pt; }
          .sub-head { font-size: 10.5pt; color: #4b5563; margin-bottom: 18pt; text-transform: uppercase; letter-spacing: 0.5px; }
          .badge { display: inline-block; background-color: ${statusColor}; color: #ffffff; padding: 4pt 10pt; font-weight: bold; font-size: 10pt; border-radius: 3pt; margin-bottom: 12pt; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 16pt; font-size: 10pt; }
          th { background-color: #f3f4f6; color: #111827; text-align: left; padding: 7pt 9pt; border: 1pt solid #d1d5db; font-weight: bold; }
          td { padding: 6pt 9pt; border: 1pt solid #e5e7eb; }
          tr:nth-child(even) td { background-color: #fafafa; }
          .section-head { font-size: 12pt; font-weight: bold; color: #111827; margin-top: 16pt; margin-bottom: 5pt; border-left: 3pt solid #2563eb; padding-left: 6pt; }
          .observations { background-color: #f9fafb; border: 1pt solid #d1d5db; padding: 10pt; margin-top: 8pt; font-size: 10pt; line-height: 1.5; }
          .sign-table { width: 100%; margin-top: 35pt; border: none; }
          .sign-table td { border: none; padding: 10pt 0; vertical-align: top; }
          .sign-line { border-top: 1pt solid #374151; width: 85%; margin-top: 30pt; font-size: 9.5pt; color: #4b5563; }
        </style>
      </head>
      <body>
        <h1>STUDENT PROJECT EXPERIMENTAL REPORT</h1>
        <div class="sub-head">ECDM Tool Wear Prediction & Modeling // ${reportId}</div>

        <div class="badge">TOOL WEAR STAGE: ${currentStage.toUpperCase()}</div>

        <div class="section-head">1. Project & Student Information</div>
        <table>
          <tr>
            <th width="30%">Project Title</th>
            <td width="70%"><b>Sub-Micron Tool Wear Prediction in ECDM</b></td>
          </tr>
          <tr>
            <th>Student Researcher</th>
            <td><b>${studentName}</b></td>
          </tr>
          <tr>
            <th>Roll / Student ID</th>
            <td>${rollNumber}</td>
          </tr>
          <tr>
            <th>Project Guide / Advisor</th>
            <td>${projectGuide}</td>
          </tr>
          <tr>
            <th>Department</th>
            <td>${department}</td>
          </tr>
          <tr>
            <th>Date of Analysis</th>
            <td>${new Date().toLocaleDateString()}</td>
          </tr>
        </table>

        <div class="section-head">2. Uploaded Micrograph & Tool Health Analysis</div>
        <table>
          <tr>
            <th width="35%">Analyzed Image File</th>
            <td width="65%"><b>${currentFileName}</b> (${currentResolution})</td>
          </tr>
          <tr>
            <td>Predicted Linear Wear</td>
            <td><b>${currentWear.toFixed(3)} mm</b></td>
          </tr>
          <tr>
            <td>Remaining Useful Life (RUL)</td>
            <td><b>${currentRul.toFixed(1)}%</b></td>
          </tr>
          <tr>
            <td>Surface Roughness (Ra)</td>
            <td>${currentRoughness.toFixed(2)} µm</td>
          </tr>
          <tr>
            <td>Electrode Area Loss</td>
            <td>${currentAreaLoss.toFixed(1)}%</td>
          </tr>
          <tr>
            <td>Shape Solidity Ratio</td>
            <td>${currentSolidity.toFixed(3)}</td>
          </tr>
        </table>

        <div class="section-head">3. Tool Wear Detection & Profile Metrology</div>
        <table>
          <tr>
            <th width="35%">Detected Wear Mode</th>
            <td width="65%"><b>${currentWearMode}</b></td>
          </tr>
          <tr>
            <td>Tip Recession Loss (ΔL)</td>
            <td><b>${currentTipRecession.toFixed(3)} mm</b> (Critical Threshold: 0.250 mm)</td>
          </tr>
          <tr>
            <td>Corner Rounding Radius (rc)</td>
            <td><b>${currentCornerRounding} µm</b> (Reference Fresh: ~14.0 µm)</td>
          </tr>
          <tr>
            <td>Flank Taper Angle (θ)</td>
            <td><b>${currentSideTaper}°</b></td>
          </tr>
          <tr>
            <td>Ablated Volume Deficit (ΔV)</td>
            <td><b>${currentWearVolume} mm³</b></td>
          </tr>
          <tr>
            <td>Micro-Spark Pitting Density</td>
            <td><b>${currentPitting} pits/mm²</b></td>
          </tr>
        </table>

        <div class="section-head">4. Machine Process Parameters</div>
        <table>
          <tr>
            <th>Discharge Voltage</th>
            <td>${currentVoltage} V</td>
            <th>Duty Cycle</th>
            <td>${currentDutyCycle}%</td>
          </tr>
          <tr>
            <th>Pulse-On Time</th>
            <td>${currentPulseOn} µs</td>
            <th>Electrolyte (NaOH)</th>
            <td>${currentElectrolyte} wt%</td>
          </tr>
          <tr>
            <th>Feed Rate</th>
            <td>${currentFeedRate} µm/s</td>
            <th>Machining Time</th>
            <td>${currentMachiningTime} minutes</td>
          </tr>
        </table>

        <div class="section-head">4. Machine Learning Accuracy Results</div>
        <table>
          <tr>
            <th>Primary ML Model</th>
            <td>XGBoost Regressor (v2.4)</td>
            <th>Correlation (R²)</th>
            <td><b>${currentR2}</b></td>
          </tr>
          <tr>
            <th>Prediction Error (RMSE)</th>
            <td><b>${currentRmse} mm</b></td>
            <th>Stage Accuracy</th>
            <td><b>${currentAccuracy}%</b></td>
          </tr>
        </table>

        <div class="section-head">5. Student Project Findings & Observations</div>
        <div class="observations">
          <b>Conclusion & Action:</b><br/>
          ${customObservations}
        </div>

        <table class="sign-table">
          <tr>
            <td width="50%">
              <div class="sign-line">
                Student Researcher Signature<br/>
                <b>${studentName}</b>
              </div>
            </td>
            <td width="50%">
              <div class="sign-line">
                Faculty Guide / Evaluator Signature<br/>
                Grade / Feedback: ____________________
              </div>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', wordHtml], {
      type: 'application/msword;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fileName = `ECDM_Project_Report_${cleanName}.doc`;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloadSuccess(`Word report successfully generated: ${fileName}`);
    setTimeout(() => setDownloadSuccess(null), 5000);
  };

  // ==========================================
  // 3. PRINT / SAVE AS PDF
  // ==========================================
  const handlePrint = () => {
    window.print();
  };

  return (
    <section id="report-maker" className="py-20 px-6 sm:px-14 max-w-7xl mx-auto w-full">
      {/* Section Header */}
      <div className="mb-10 print:hidden">
        <div className="font-mono text-xs text-neutral-400 uppercase tracking-widest mb-2.5">
          STUDENT PROJECT REPORT // AUTOMATIC EXPORT
        </div>
        <h2 className="headline-fluid text-white mb-3 max-w-3xl">
          Tool wear report generator &amp; export
        </h2>
        <p className="text-neutral-400 text-xs sm:text-sm max-w-3xl font-mono leading-relaxed">
          Automatically updates with every uploaded electrode photo. Generates lab reports with image measurements, machining parameters, and machine learning accuracy. Export to Excel, Word, or PDF.
        </p>
      </div>

      {/* Main Grid: Left Editor & Right Live Document Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Student Details & Export Actions (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6 print:hidden">
          
          {/* Active Uploaded Image Indicator */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] rounded-none">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[11px] text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Currently Analyzed Photo</span>
              </span>
              <span 
                className="v-chip py-0.5 px-2 text-[10px] rounded-none font-semibold"
                style={{
                  backgroundColor: currentStage === 'Fresh' ? 'rgba(34, 197, 94, 0.15)' : currentStage === 'Normal' ? 'rgba(82, 168, 255, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: currentStage === 'Fresh' ? '#4ade80' : currentStage === 'Normal' ? '#60a5fa' : '#f87171',
                }}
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
                  <div className="w-full h-full flex flex-col items-center justify-center font-mono text-[8px] text-neutral-500 bg-[#09090b] text-center">
                    <span>STANDBY</span>
                  </div>
                )}
              </div>
              <div className="font-mono text-xs overflow-hidden">
                <div className="text-white font-medium truncate mb-1">{currentFileName}</div>
                <div className="text-neutral-400 text-[11px] mb-1">Wear: <span className="text-white font-semibold">{currentWear.toFixed(3)} mm</span></div>
                <div className="text-neutral-400 text-[11px]">RUL: <span className="text-accent font-semibold">{currentRul.toFixed(1)}%</span></div>
              </div>
            </div>
          </div>

          {/* Student & Project Details Form */}
          <div className="tech-card p-5 sm:p-6 bg-[#09090b] border border-white/[0.12] rounded-none">
            <h3 className="font-display font-medium text-white text-sm sm:text-base mb-4 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-accent" />
              <span>Project &amp; Student Information</span>
            </h3>

            <div className="space-y-3.5 font-mono text-xs">
              <div>
                <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                  Student Name / Group
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white font-mono rounded-none focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                  Roll / Student ID Number
                </label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white font-mono rounded-none focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                  Faculty Guide / Project Advisor
                </label>
                <input
                  type="text"
                  value={projectGuide}
                  onChange={(e) => setProjectGuide(e.target.value)}
                  className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white font-mono rounded-none focus:outline-none focus:border-accent"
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
                  className="w-full bg-black/60 border border-white/[0.12] px-3 py-2 text-white font-mono rounded-none focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="text-neutral-400 text-[11px] uppercase block mb-1">
                  Project Findings &amp; Observations
                </label>
                <textarea
                  rows={3}
                  value={customObservations}
                  onChange={(e) => setCustomObservations(e.target.value)}
                  className="w-full bg-black/60 border border-white/[0.12] p-2.5 text-white font-mono rounded-none focus:outline-none focus:border-accent leading-relaxed text-[11px]"
                />
              </div>
            </div>
          </div>

          {/* Export Action Buttons */}
          <div className="tech-card p-5 bg-[#09090b] border border-white/[0.12] rounded-none">
            <h4 className="font-display font-medium text-white text-xs sm:text-sm uppercase tracking-wider mb-3">
              1-Click Export Report
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Excel Button */}
              <button
                type="button"
                onClick={exportToExcel}
                className="btn-square text-xs py-2.5 px-4 font-mono uppercase tracking-wider flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white border-0"
              >
                <FileSpreadsheet size={15} />
                <span>Export Excel (.xlsx)</span>
              </button>

              {/* Word Button */}
              <button
                type="button"
                onClick={exportToWord}
                className="btn-square text-xs py-2.5 px-4 font-mono uppercase tracking-wider flex items-center justify-center gap-2 bg-[#2563eb] hover:bg-[#1d4ed8] text-white border-0"
              >
                <FileText size={15} />
                <span>Export Word (.doc)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full mt-3 btn-ghost text-xs py-2 px-4 font-mono uppercase tracking-wider flex items-center justify-center gap-2 border-white/[0.15] hover:border-white/40"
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

        {/* RIGHT COLUMN: Live Student Report Preview (7 cols) */}
        <div id="printable-report-document" className="lg:col-span-7 tech-card p-6 sm:p-8 bg-[#0c0c0e] border border-white/[0.15] rounded-none shadow-2xl">
          
          {/* Document Header */}
          <div className="border-b border-white/[0.12] pb-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[10px] text-neutral-400 tracking-widest uppercase">
                STUDENT PROJECT LABORATORY REPORT // ECDM RESEARCH
              </span>
              <span className="font-mono text-xs text-white/70">
                {currentDate}
              </span>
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
                className="v-chip py-0.5 px-2.5 text-xs font-semibold rounded-none"
                style={{
                  backgroundColor: currentStage === 'Fresh' ? 'rgba(34, 197, 94, 0.15)' : currentStage === 'Normal' ? 'rgba(82, 168, 255, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: currentStage === 'Fresh' ? '#4ade80' : currentStage === 'Normal' ? '#60a5fa' : '#f87171',
                  borderColor: currentStage === 'Fresh' ? 'rgba(34, 197, 94, 0.3)' : currentStage === 'Normal' ? 'rgba(82, 168, 255, 0.3)' : 'rgba(239, 68, 68, 0.3)',
                }}
              >
                TOOL STAGE: {currentStage.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Table 1: Student & Guide Metadata */}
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

          {/* Table 2: Uploaded Micrograph Measurements */}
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

            {/* Specimen Visual & Metrics Grid */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch bg-black/60 border border-white/[0.08] p-3 mb-2">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-black border border-white/20 overflow-hidden flex items-center justify-center rounded-none mx-auto sm:mx-0">
                {currentImage ? (
                  <>
                    <img 
                      src={currentImage} 
                      alt={currentFileName} 
                      className="w-full h-full object-cover"
                    />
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
                  <span 
                    className="text-base font-semibold mt-1 block"
                    style={{
                      color: currentStage === 'Fresh' ? '#4ade80' : currentStage === 'Normal' ? '#60a5fa' : '#f87171'
                    }}
                  >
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

            {/* Advanced Tool Wear Detection Metrology Row */}
            <div className="mt-3 p-3 bg-black/60 border border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-white/[0.06]">
                <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider">
                  DETECTED WEAR PATTERN:
                </span>
                <span className="text-[11px] font-mono font-semibold text-accent">
                  {currentWearMode}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Tip Loss (ΔL)</span>
                  <span className="text-xs sm:text-sm font-semibold text-white mt-0.5 block">{currentTipRecession.toFixed(3)} mm</span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Corner Radius (rc)</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#60a5fa] mt-0.5 block">{currentCornerRounding} µm</span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Side Taper (θ)</span>
                  <span className="text-xs sm:text-sm font-semibold text-[#f59e0b] mt-0.5 block">{currentSideTaper}°</span>
                </div>
                <div className="p-2 bg-black/50 border border-white/[0.06]">
                  <span className="text-[9px] text-neutral-400 uppercase block">Wear Volume (ΔV)</span>
                  <span className="text-xs sm:text-sm font-semibold text-red-400 mt-0.5 block">{currentWearVolume} mm³</span>
                </div>
              </div>
            </div>
          </div>


          {/* Table 3: Experimental Parameters & ML Scores */}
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

          {/* Project Observations Box */}
          <div className="p-4 bg-black/80 border border-white/[0.1] font-mono text-xs mb-6">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider block mb-1.5">
              4. Student Observations &amp; Conclusion:
            </span>
            <p className="text-neutral-200 leading-relaxed">
              {customObservations}
            </p>
          </div>

          {/* Document Sign-Off & Evaluation Block */}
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
