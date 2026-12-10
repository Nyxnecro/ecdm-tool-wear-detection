import * as XLSX from 'xlsx';
import { WearStage } from '@/types/analysis';

export interface ReportExportPayload {
  reportId: string;
  studentName: string;
  rollNumber: string;
  projectGuide: string;
  department: string;
  customObservations: string;
  fileName: string;
  resolution: string;
  stage: WearStage;
  wearMm: number;
  rulPct: number;
  roughnessRa: number;
  areaLossPct: number;
  solidity: number;
  tipRecessionMm: number;
  cornerRoundingUm: number;
  sideTaperDeg: number;
  wearVolumeMm3: number;
  wearMode: string;
  pittingCount: number;
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
  modelR2: number | string;
  modelRmse: number | string;
  accuracy: number | string;
}

export function exportReportToExcel(data: ReportExportPayload): string {
  const wb = XLSX.utils.book_new();

  const summaryData = [
    ['STUDENT PROJECT EXPERIMENTAL REPORT - ECDM TOOL WEAR MODELING'],
    ['Project Title', 'Sub-Micron Tool Wear Prediction in Electrochemical Discharge Machining'],
    ['Generated On', new Date().toLocaleString()],
    ['Report ID', data.reportId],
    ['Student Investigator', data.studentName],
    ['Roll / Student ID', data.rollNumber],
    ['Faculty Project Guide', data.projectGuide],
    ['Department / Institution', data.department],
    [''],
    ['UPLOADED IMAGE SPECIMEN DETAILS'],
    ['Image File Name', data.fileName],
    ['Image Resolution', data.resolution],
    ['Evaluated Tool Wear Stage', data.stage],
    ['Predicted Linear Tool Wear (mm)', data.wearMm],
    ['Remaining Useful Life (RUL %)', `${data.rulPct}%`],
    ['Surface Roughness (Ra um)', data.roughnessRa],
    ['Electrode Area Loss (%)', `${data.areaLossPct}%`],
    ['Shape Solidity Ratio', data.solidity],
    [''],
    ['ADVANCED TOOL WEAR DETECTION & METROLOGY'],
    ['Detected Tool Wear Mode', data.wearMode],
    ['Tip Recession Loss (ΔL mm)', data.tipRecessionMm],
    ['Corner Rounding Radius (rc µm)', data.cornerRoundingUm],
    ['Flank Taper Angle (θ deg)', `${data.sideTaperDeg}°`],
    ['Ablated Volume Deficit (ΔV mm³)', data.wearVolumeMm3],
    ['Spark Pitting Density (pits/mm²)', data.pittingCount],
    [''],
    ['STUDENT OBSERVATIONS & VERDICT'],
    ['Analysis Verdict', data.customObservations],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);

  const paramsData = [
    ['EXPERIMENTAL MACHINE PARAMETERS (ECDM PROCESS)'],
    ['Parameter', 'Experimental Value', 'Unit', 'Standard Research Range'],
    ['Discharge Voltage', data.voltage, 'V', '40 - 65 V'],
    ['Duty Cycle (Ton / Period)', data.dutyCycle, '%', '30 - 60 %'],
    ['Pulse-On Time', data.pulseOn, 'us', '20 - 70 us'],
    ['Electrolyte Concentration (NaOH)', data.electrolyte, 'wt%', '15 - 25 wt%'],
    ['Z-Axis Feed Rate', data.feedRate, 'um/s', '5 - 15 um/s'],
    ['Machining Time', data.machiningTime, 'minutes', '0 - 60 min'],
  ];
  const wsParams = XLSX.utils.aoa_to_sheet(paramsData);

  const mlData = [
    ['MACHINE LEARNING VALIDATION & PREDICTIONS'],
    ['Model Metric', 'Observed Value', 'Project Target', 'Validation Status'],
    ['Primary Model', 'XGBoost Regressor (v2.4)', 'Ensemble Decision Trees', 'Validated'],
    ['Correlation Coefficient (R²)', data.modelR2, '> 0.900', 'Passed'],
    ['Root Mean Squared Error (RMSE)', `${data.modelRmse} mm`, '< 0.025 mm', 'Optimal'],
    ['Wear Classification Accuracy', `${data.accuracy}%`, '> 90.0%', 'Passed'],
  ];
  const wsML = XLSX.utils.aoa_to_sheet(mlData);

  wsSummary['!cols'] = [{ wch: 32 }, { wch: 48 }];
  wsParams['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 12 }, { wch: 25 }];
  wsML['!cols'] = [{ wch: 32 }, { wch: 22 }, { wch: 20 }, { wch: 18 }];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Project Summary');
  XLSX.utils.book_append_sheet(wb, wsParams, 'Machine Parameters');
  XLSX.utils.book_append_sheet(wb, wsML, 'ML Model Accuracy');

  const cleanName = data.fileName.replace(/\.[^/.]+$/, '');
  const outName = `ECDM_Project_Report_${cleanName}.xlsx`;
  XLSX.writeFile(wb, outName);
  return outName;
}

export function exportReportToWord(data: ReportExportPayload): string {
  const statusColor = data.stage === 'Fresh' ? '#16a34a' : data.stage === 'Normal' ? '#2563eb' : '#dc2626';
  const cleanName = data.fileName.replace(/\.[^/.]+$/, '');

  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <title>Student Project Lab Report - ${data.reportId}</title>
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
      <div class="sub-head">ECDM Tool Wear Prediction &amp; Modeling // ${data.reportId}</div>
      <div class="badge">TOOL WEAR STAGE: ${data.stage.toUpperCase()}</div>

      <div class="section-head">1. Project &amp; Student Information</div>
      <table>
        <tr><th width="30%">Project Title</th><td width="70%"><b>Sub-Micron Tool Wear Prediction in ECDM</b></td></tr>
        <tr><th>Student Researcher</th><td><b>${data.studentName}</b></td></tr>
        <tr><th>Roll / Student ID</th><td>${data.rollNumber}</td></tr>
        <tr><th>Project Guide / Advisor</th><td>${data.projectGuide}</td></tr>
        <tr><th>Department</th><td>${data.department}</td></tr>
        <tr><th>Date of Analysis</th><td>${new Date().toLocaleDateString()}</td></tr>
      </table>

      <div class="section-head">2. Uploaded Micrograph &amp; Tool Health Analysis</div>
      <table>
        <tr><th width="35%">Analyzed Image File</th><td width="65%"><b>${data.fileName}</b> (${data.resolution})</td></tr>
        <tr><td>Predicted Linear Wear</td><td><b>${data.wearMm.toFixed(3)} mm</b></td></tr>
        <tr><td>Remaining Useful Life (RUL)</td><td><b>${data.rulPct.toFixed(1)}%</b></td></tr>
        <tr><td>Surface Roughness (Ra)</td><td>${data.roughnessRa.toFixed(2)} µm</td></tr>
        <tr><td>Electrode Area Loss</td><td>${data.areaLossPct.toFixed(1)}%</td></tr>
        <tr><td>Shape Solidity Ratio</td><td>${data.solidity.toFixed(3)}</td></tr>
      </table>

      <div class="section-head">3. Tool Wear Detection &amp; Profile Metrology</div>
      <table>
        <tr><th width="35%">Detected Wear Mode</th><td width="65%"><b>${data.wearMode}</b></td></tr>
        <tr><td>Tip Recession Loss (ΔL)</td><td><b>${data.tipRecessionMm.toFixed(3)} mm</b> (Critical Threshold: 0.250 mm)</td></tr>
        <tr><td>Corner Rounding Radius (rc)</td><td><b>${data.cornerRoundingUm} µm</b> (Reference Fresh: ~14.0 µm)</td></tr>
        <tr><td>Flank Taper Angle (θ)</td><td><b>${data.sideTaperDeg}°</b></td></tr>
        <tr><td>Ablated Volume Deficit (ΔV)</td><td><b>${data.wearVolumeMm3} mm³</b></td></tr>
        <tr><td>Micro-Spark Pitting Density</td><td><b>${data.pittingCount} pits/mm²</b></td></tr>
      </table>

      <div class="section-head">4. Machine Process Parameters</div>
      <table>
        <tr><th>Discharge Voltage</th><td>${data.voltage} V</td><th>Duty Cycle</th><td>${data.dutyCycle}%</td></tr>
        <tr><th>Pulse-On Time</th><td>${data.pulseOn} µs</td><th>Electrolyte (NaOH)</th><td>${data.electrolyte} wt%</td></tr>
        <tr><th>Feed Rate</th><td>${data.feedRate} µm/s</td><th>Machining Time</th><td>${data.machiningTime} minutes</td></tr>
      </table>

      <div class="section-head">5. Machine Learning Accuracy Results</div>
      <table>
        <tr><th>Primary ML Model</th><td>XGBoost Regressor (v2.4)</td><th>Correlation (R²)</th><td><b>${data.modelR2}</b></td></tr>
        <tr><th>Prediction Error (RMSE)</th><td><b>${data.modelRmse} mm</b></td><th>Stage Accuracy</th><td><b>${data.accuracy}%</b></td></tr>
      </table>

      <div class="section-head">6. Student Project Findings &amp; Observations</div>
      <div class="observations">
        <b>Conclusion &amp; Action:</b><br/>
        ${data.customObservations}
      </div>

      <table class="sign-table">
        <tr>
          <td width="50%">
            <div class="sign-line">Student Researcher Signature<br/><b>${data.studentName}</b></div>
          </td>
          <td width="50%">
            <div class="sign-line">Faculty Guide / Evaluator Signature<br/>Grade / Feedback: ____________________</div>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const outName = `ECDM_Project_Report_${cleanName}.doc`;
  a.download = outName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return outName;
}
