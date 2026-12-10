import * as XLSX from 'xlsx';
import { WearCategory } from '@/types/analysis';

export interface ReportExportPayload {
  reportId: string;
  projectTitle: string;
  toolId: string;
  experimentId: string;
  experimentDate: string;
  studentName: string;
  rollNumber: string;
  projectGuide: string;
  department: string;
  conclusion: string;
  calibrationMode: string;
  initialDiameterMm: number;
  usedDiameterMm: number;
  diameterReductionMm: number;
  tipRecessionMm: number;
  cornerRoundingUm: number;
  sideTaperDeg: number;
  wearVolumeMm3: number;
  wearPercentage: number;
  roughnessRa: number;
  aiClassification: WearCategory;
  classificationConfidence: number | null;
  rulRemainingMin: number | null;
  rulPercentage: number | null;
  rulMethod: string;
  maintenanceAction: string;
  maintenancePriority: string;
  maintenanceReason: string;
  voltage: number;
  dutyCycle: number;
  pulseOn: number;
  electrolyte: number;
  feedRate: number;
  machiningTime: number;
  freshImageData?: string | null;
  usedImageData?: string | null;
  overlayImageData?: string | null;
}

export function exportReportToExcel(data: ReportExportPayload): string {
  const wb = XLSX.utils.book_new();

  const summaryData = [
    ['ECDM//PULSE — POST-EXPERIMENT TOOL WEAR ASSESSMENT REPORT'],
    ['Project Title', data.projectTitle],
    ['Report ID', data.reportId],
    ['Tool ID', data.toolId],
    ['Experiment ID', data.experimentId],
    ['Experiment Date', data.experimentDate],
    ['Investigator', data.studentName],
    ['Roll / Student ID', data.rollNumber],
    ['Faculty Guide', data.projectGuide],
    ['Department', data.department],
    [''],
    ['WEAR MEASUREMENTS', `Scale Status: ${data.calibrationMode.toUpperCase()}`],
    ['Initial Tip Diameter (mm)', data.initialDiameterMm],
    ['Used Tip Diameter (mm)', data.usedDiameterMm],
    ['Diameter Reduction (mm)', data.diameterReductionMm],
    ['Tip Recession (mm)', data.tipRecessionMm],
    ['Corner Rounding (µm)', data.cornerRoundingUm],
    ['Flank Taper Angle (deg)', data.sideTaperDeg],
    ['Ablated Wear Volume (mm³)', data.wearVolumeMm3],
    ['Wear Percentage (%)', `${data.wearPercentage}%`],
    ['Surface Roughness Ra (µm)', data.roughnessRa],
    [''],
    ['AI CLASSIFICATION, RUL & MAINTENANCE'],
    ['AI Classification', data.aiClassification],
    ['Classification Confidence', data.classificationConfidence !== null ? `${data.classificationConfidence}%` : 'Rule-based (No ML confidence claimed)'],
    ['Estimated Remaining Time (min)', data.rulRemainingMin ?? '--'],
    ['Estimated Remaining Life (%)', data.rulPercentage !== null ? `${data.rulPercentage}%` : '--'],
    ['RUL Estimation Method', data.rulMethod],
    ['Maintenance Action', data.maintenanceAction],
    ['Maintenance Priority', data.maintenancePriority],
    ['Maintenance Reason', data.maintenanceReason],
    ['Engineering Conclusion', data.conclusion],
  ];

  const paramsData = [
    ['EXPERIMENTAL MACHINING PARAMETERS'],
    ['Parameter', 'Recorded Value', 'Unit'],
    ['Discharge Voltage', data.voltage, 'V'],
    ['Duty Cycle', data.dutyCycle, '%'],
    ['Pulse-On Time', data.pulseOn, 'µs'],
    ['Electrolyte Concentration (NaOH)', data.electrolyte, 'wt%'],
    ['Z-Axis Feed Rate', data.feedRate, 'µm/s'],
    ['Machining Duration', data.machiningTime, 'min'],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  const wsParams = XLSX.utils.aoa_to_sheet(paramsData);
  wsSummary['!cols'] = [{ wch: 34 }, { wch: 52 }];
  wsParams['!cols'] = [{ wch: 34 }, { wch: 20 }, { wch: 12 }];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Wear Assessment');
  XLSX.utils.book_append_sheet(wb, wsParams, 'Experiment Parameters');

  const outName = `ECDM_Report_${data.experimentId || data.toolId}.xlsx`.replace(/\s+/g, '_');
  XLSX.writeFile(wb, outName);
  return outName;
}

export function exportReportToWord(data: ReportExportPayload): string {
  const statusColor =
    data.aiClassification === 'Fresh'
      ? '#16a34a'
      : data.aiClassification === 'Normal Wear'
        ? '#2563eb'
        : data.aiClassification === 'Moderate Wear'
          ? '#d97706'
          : '#dc2626';

  const imgTag = (src: string | null | undefined, label: string) =>
    src
      ? `<td width="33%" style="text-align:center;vertical-align:top;"><img src="${src}" width="160" height="160" style="border:1pt solid #d1d5db;"/><br/><span style="font-size:8.5pt;color:#4b5563;">${label}</span></td>`
      : `<td width="33%" style="text-align:center;vertical-align:middle;color:#9ca3af;font-size:9pt;border:1pt solid #e5e7eb;height:140px;">${label}<br/>(Not uploaded)</td>`;

  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8">
      <title>ECDM//PULSE Lab Report - ${data.reportId}</title>
      <style>
        body { font-family: 'Calibri', Arial, sans-serif; margin: 36px; color: #1f2937; }
        h1 { color: #111827; font-size: 18pt; margin-bottom: 4pt; border-bottom: 2pt solid #111827; padding-bottom: 4pt; }
        .sub { font-size: 10pt; color: #4b5563; margin-bottom: 12pt; }
        .badge { display: inline-block; background-color: ${statusColor}; color: #fff; padding: 4pt 10pt; font-weight: bold; font-size: 10pt; margin-bottom: 12pt; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 14pt; font-size: 9.5pt; }
        th { background-color: #f3f4f6; text-align: left; padding: 6pt 8pt; border: 1pt solid #d1d5db; }
        td { padding: 6pt 8pt; border: 1pt solid #e5e7eb; }
        .sec { font-size: 11.5pt; font-weight: bold; color: #111827; margin-top: 14pt; margin-bottom: 6pt; border-left: 3pt solid #2563eb; padding-left: 6pt; }
        .box { background-color: #f9fafb; border: 1pt solid #d1d5db; padding: 10pt; font-size: 9.5pt; line-height: 1.45; }
      </style>
    </head>
    <body>
      <h1>${data.projectTitle}</h1>
      <div class="sub">Report ID: <b>${data.reportId}</b> &nbsp;|&nbsp; Tool ID: <b>${data.toolId}</b> &nbsp;|&nbsp; Experiment ID: <b>${data.experimentId}</b> &nbsp;|&nbsp; Date: ${data.experimentDate}</div>
      <div class="badge">CLASSIFICATION: ${data.aiClassification.toUpperCase()}</div>

      <div class="sec">1. Investigator &amp; Experiment Details</div>
      <table>
        <tr><th width="25%">Investigator</th><td width="25%">${data.studentName}</td><th width="25%">Roll / ID</th><td width="25%">${data.rollNumber}</td></tr>
        <tr><th>Faculty Guide</th><td>${data.projectGuide}</td><th>Department</th><td>${data.department}</td></tr>
        <tr><th>Applied Voltage</th><td>${data.voltage} V</td><th>Duty Cycle</th><td>${data.dutyCycle}%</td></tr>
        <tr><th>Pulse-On Time</th><td>${data.pulseOn} µs</td><th>Electrolyte (NaOH)</th><td>${data.electrolyte} wt%</td></tr>
        <tr><th>Feed Rate</th><td>${data.feedRate} µm/s</td><th>Machining Duration</th><td>${data.machiningTime} min</td></tr>
      </table>

      <div class="sec">2. Fresh, Used &amp; Detected Wear Overlay Images</div>
      <table><tr>
        ${imgTag(data.freshImageData, 'Fresh Reference Tool')}
        ${imgTag(data.usedImageData, 'Used Tool Scan')}
        ${imgTag(data.overlayImageData, 'Detected Wear Overlay')}
      </tr></table>

      <div class="sec">3. Wear Measurement Table (${data.calibrationMode.toUpperCase()})</div>
      <table>
        <tr><th width="35%">Initial Tip Diameter</th><td width="15%">${data.initialDiameterMm} mm</td><th width="35%">Used Tip Diameter</th><td width="15%">${data.usedDiameterMm} mm</td></tr>
        <tr><th>Diameter Reduction</th><td>${data.diameterReductionMm} mm</td><th>Tip Recession</th><td><b>${data.tipRecessionMm} mm</b></td></tr>
        <tr><th>Corner Rounding</th><td>${data.cornerRoundingUm} µm</td><th>Flank Taper Angle</th><td>${data.sideTaperDeg}°</td></tr>
        <tr><th>Wear Percentage</th><td><b>${data.wearPercentage}%</b></td><th>Surface Roughness Ra</th><td>${data.roughnessRa} µm</td></tr>
      </table>

      <div class="sec">4. AI Classification, RUL &amp; Maintenance Recommendation</div>
      <table>
        <tr><th width="30%">Wear Category</th><td width="70%"><b>${data.aiClassification}</b> (Confidence: ${data.classificationConfidence !== null ? `${data.classificationConfidence}%` : 'Rule-based / unvalidated'})</td></tr>
        <tr><th>Remaining Useful Life</th><td>${data.rulRemainingMin ?? '--'} min (${data.rulPercentage ?? '--'}%) — <i>${data.rulMethod}</i></td></tr>
        <tr><th>Maintenance Action</th><td><b>${data.maintenanceAction}</b> (Priority: ${data.maintenancePriority})</td></tr>
        <tr><th>Justification</th><td>${data.maintenanceReason}</td></tr>
      </table>

      <div class="sec">5. Engineering Conclusion</div>
      <div class="box">${data.conclusion}</div>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const outName = `ECDM_Report_${data.experimentId || data.toolId}.doc`.replace(/\s+/g, '_');
  a.download = outName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return outName;
}
