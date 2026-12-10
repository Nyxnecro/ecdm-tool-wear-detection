import { MetricState, MorphologyMode, ProcessedImages, WearStage } from '@/types/analysis';

const CANVAS_SIZE = 240;

export const STANDBY_METRICS: MetricState = {
  edgeDensity: 0,
  roughnessIndex: 0,
  areaLossPct: 0,
  solidity: 0,
  wearMm: 0,
  rulPct: 100,
  stage: 'Fresh',
  color: '#a1a1aa',
  actionText: 'Standby: Ingest raw laboratory micrograph to begin tool wear detection.',
  tipRecessionMm: 0,
  cornerRoundingUm: 0,
  sideTaperDeg: 0,
  wearVolumeMm3: 0,
  detectedWearMode: 'Awaiting Micrograph Ingestion',
  pittingCount: 0,
};

function createOffscreenCanvas(size = CANVAS_SIZE): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx };
}

/**
 * Generates the four technical standby HUD viewport images when no specimen is loaded.
 */
export function renderStandbyImages(): ProcessedImages {
  const configs = [
    { key: 'original', tag: 'STANDBY // OPTICAL SPECIMEN', sub: 'AWAITING MICROGRAPH INGESTION', reticle: true, cad: false },
    { key: 'edge', tag: 'STANDBY // DIP GRADIENT FILTER', sub: 'SOBEL / CANNY OPERATOR IDLE', reticle: false, cad: false },
    { key: 'heatmap', tag: 'STANDBY // SURFACE PROFILOMETRY', sub: 'MICRO-ROUGHNESS MAPPING IDLE', reticle: false, cad: false },
    { key: 'contour', tag: 'STANDBY // METROLOGY DETECTOR', sub: 'SUB-MICRON WEAR ENGINE READY', reticle: false, cad: true },
  ] as const;

  const result: Record<string, string> = {};
  const size = CANVAS_SIZE;

  for (const { key, tag, sub, reticle, cad } of configs) {
    const surface = createOffscreenCanvas(size);
    if (!surface) {
      result[key] = '';
      continue;
    }
    const { canvas, ctx } = surface;

    ctx.fillStyle = '#060608';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < size; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y < size; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Corner reticle brackets
    ctx.strokeStyle = 'rgba(82, 168, 255, 0.35)';
    ctx.lineWidth = 1.5;
    const bSize = 14;
    const margin = 10;
    const corners: [number, number, number, number, number, number][] = [
      [margin, margin + bSize, margin, margin, margin + bSize, margin],
      [size - margin - bSize, margin, size - margin, margin, size - margin, margin + bSize],
      [margin, size - margin - bSize, margin, size - margin, margin + bSize, size - margin],
      [size - margin - bSize, size - margin, size - margin, size - margin, size - margin, size - margin - bSize],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of corners) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    }

    if (reticle) {
      ctx.strokeStyle = 'rgba(82, 168, 255, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(size / 2 - 40, size / 2);
      ctx.lineTo(size / 2 + 40, size / 2);
      ctx.moveTo(size / 2, size / 2 - 40);
      ctx.lineTo(size / 2, size / 2 + 40);
      ctx.stroke();
    }

    if (cad) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(70, 25, 100, 180);
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(16, size / 2 - 20, size - 32, 40);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeRect(16, size / 2 - 20, size - 32, 40);

    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 8.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tag, size / 2, size / 2 - 4);

    ctx.fillStyle = '#71717a';
    ctx.font = '7.5px monospace';
    ctx.fillText(sub, size / 2, size / 2 + 10);
    ctx.textAlign = 'start';

    result[key] = canvas.toDataURL('image/png');
  }

  return result as unknown as ProcessedImages;
}

function buildEdgeAndMorphologyImage(
  gray: Float32Array,
  threshold: number,
  mode: MorphologyMode
): { dataUrl: string; edgeDensity: number } {
  const size = CANVAS_SIZE;
  const edgeBinary = new Uint8Array(size * size);

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const gx =
        -gray[(y - 1) * size + (x - 1)] + gray[(y - 1) * size + (x + 1)] +
        -2 * gray[y * size + (x - 1)] + 2 * gray[y * size + (x + 1)] +
        -gray[(y + 1) * size + (x - 1)] + gray[(y + 1) * size + (x + 1)];

      const gy =
        -gray[(y - 1) * size + (x - 1)] - 2 * gray[(y - 1) * size + x] - gray[(y - 1) * size + (x + 1)] +
        gray[(y + 1) * size + (x - 1)] + 2 * gray[(y + 1) * size + x] + gray[(y + 1) * size + (x + 1)];

      if (Math.sqrt(gx * gx + gy * gy) > threshold) {
        edgeBinary[y * size + x] = 255;
      }
    }
  }

  const filteredBinary = new Uint8Array(size * size);
  if (mode === 'dilation') {
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        let maxVal = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (edgeBinary[(y + dy) * size + (x + dx)] > maxVal) maxVal = 255;
          }
        }
        filteredBinary[y * size + x] = maxVal;
      }
    }
  } else if (mode === 'erosion') {
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        let minVal = 255;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (edgeBinary[(y + dy) * size + (x + dx)] < minVal) minVal = 0;
          }
        }
        filteredBinary[y * size + x] = minVal;
      }
    }
  } else if (mode === 'binary') {
    for (let i = 0; i < gray.length; i++) {
      filteredBinary[i] = gray[i] > 70 ? 255 : 0;
    }
  } else {
    filteredBinary.set(edgeBinary);
  }

  const surface = createOffscreenCanvas(size);
  if (!surface) return { dataUrl: '', edgeDensity: 0 };
  const { canvas, ctx } = surface;
  const edgeImgData = ctx.createImageData(size, size);
  const ePix = edgeImgData.data;

  let edgeCount = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      if (filteredBinary[y * size + x] > 0) {
        if (mode === 'dilation') {
          ePix[idx] = 98; ePix[idx + 1] = 192; ePix[idx + 2] = 115;
        } else if (mode === 'binary') {
          ePix[idx] = 230; ePix[idx + 1] = 230; ePix[idx + 2] = 240;
        } else {
          ePix[idx] = 82; ePix[idx + 1] = 168; ePix[idx + 2] = 255;
        }
        ePix[idx + 3] = 255;
        edgeCount++;
      } else {
        ePix[idx] = 10; ePix[idx + 1] = 10; ePix[idx + 2] = 15; ePix[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(edgeImgData, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    edgeDensity: Number(((edgeCount / (size * size)) * 100).toFixed(1)),
  };
}

function buildRoughnessHeatmapImage(gray: Float32Array): { dataUrl: string; roughnessIndex: number } {
  const size = CANVAS_SIZE;
  const surface = createOffscreenCanvas(size);
  if (!surface) return { dataUrl: '', roughnessIndex: 0 };
  const { canvas, ctx } = surface;

  const heatImgData = ctx.createImageData(size, size);
  const hPix = heatImgData.data;
  let roughnessSum = 0;
  let sampleCount = 0;

  for (let y = 2; y < size - 2; y++) {
    for (let x = 2; x < size - 2; x++) {
      let sum = 0;
      let sqSum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const val = gray[(y + dy) * size + (x + dx)];
          sum += val;
          sqSum += val * val;
        }
      }
      const mean = sum / 25.0;
      const variance = Math.max(0, sqSum / 25.0 - mean * mean);
      const std = Math.sqrt(variance);
      roughnessSum += std;
      sampleCount++;

      const t = Math.min(1.0, std / 35.0);
      const pIdx = (y * size + x) * 4;
      let r = 0, g = 0, b = 0;
      if (t < 0.25) {
        b = 255; g = Math.floor(t * 4 * 255);
      } else if (t < 0.5) {
        b = Math.floor((1 - (t - 0.25) * 4) * 255); g = 255;
      } else if (t < 0.75) {
        g = 255; r = Math.floor((t - 0.5) * 4 * 255);
      } else {
        r = 255; g = Math.floor((1 - (t - 0.75) * 4) * 255);
      }
      hPix[pIdx] = r; hPix[pIdx + 1] = g; hPix[pIdx + 2] = b; hPix[pIdx + 3] = 255;
    }
  }

  ctx.putImageData(heatImgData, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    roughnessIndex: Number((roughnessSum / Math.max(1, sampleCount) / 4.0).toFixed(2)),
  };
}

function classifyWearStage(wearMm: number): {
  stage: WearStage;
  color: string;
  actionText: string;
  detectedWearMode: string;
} {
  if (wearMm < 0.05) {
    return {
      stage: 'Fresh',
      color: '#4ade80',
      actionText: 'Pristine tool electrode state. Zero edge loss detected.',
      detectedWearMode: 'Pristine Cylindrical Tool (Zero Degradation)',
    };
  }
  if (wearMm < 0.15) {
    return {
      stage: 'Normal',
      color: '#52a8ff',
      actionText: 'Steady spark discharge regime. Standard periodic maintenance.',
      detectedWearMode: 'Corner Rounding & Frontal Spark Pitting',
    };
  }
  if (wearMm < 0.25) {
    return {
      stage: 'Accelerated',
      color: '#f59e0b',
      actionText: 'Micro-spark pitting accelerated. Plan electrode redressing soon.',
      detectedWearMode: 'Accelerated Tip Recession & Flank Tapering',
    };
  }
  return {
    stage: 'Critical',
    color: '#ef4444',
    actionText: 'CRITICAL WEAR (>0.25mm). Tool replacement required immediately!',
    detectedWearMode: 'Critical Spark Ablation & Severe Corner Rounding',
  };
}

function buildWearContourOverlay(
  img: HTMLImageElement,
  detectedTipY: number,
  metrics: MetricState
): string {
  const size = CANVAS_SIZE;
  const surface = createOffscreenCanvas(size);
  if (!surface) return '';
  const { canvas, ctx } = surface;

  const refCadTipY = 205;
  const cadLeft = 70;
  const cadRight = 170;
  const cadTop = 25;

  ctx.drawImage(img, 0, 0, size, size);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fillRect(0, 0, size, size);

  // Wear deficit region
  ctx.beginPath();
  ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
  ctx.moveTo(cadLeft, detectedTipY);
  ctx.lineTo(cadLeft, refCadTipY);
  ctx.lineTo(cadRight, refCadTipY);
  ctx.lineTo(cadRight, detectedTipY);
  const cInset = Math.min(22, metrics.cornerRoundingUm / 4.0);
  ctx.lineTo(cadRight - cInset, detectedTipY);
  ctx.quadraticCurveTo(cadRight, detectedTipY, cadRight, detectedTipY - 12);
  ctx.lineTo(cadLeft, detectedTipY - 12);
  ctx.quadraticCurveTo(cadLeft, detectedTipY, cadLeft + cInset, detectedTipY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
  ctx.lineWidth = 1;
  for (let hy = detectedTipY - 8; hy <= refCadTipY; hy += 6) {
    ctx.beginPath();
    ctx.moveTo(cadLeft + 2, hy);
    ctx.lineTo(cadRight - 2, hy + 6);
    ctx.stroke();
  }

  // CAD reference baseline
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(cadLeft, cadTop, cadRight - cadLeft, refCadTipY - cadTop);
  ctx.setLineDash([]);

  // Detected worn contour
  ctx.strokeStyle = metrics.color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  const taperOffset = Math.min(14, metrics.sideTaperDeg * 2.2);
  const cRadius = Math.min(20, metrics.cornerRoundingUm / 4.5);

  ctx.moveTo(cadLeft, cadTop);
  ctx.lineTo(cadLeft + taperOffset, detectedTipY - cRadius);
  ctx.quadraticCurveTo(cadLeft + taperOffset, detectedTipY, cadLeft + taperOffset + cRadius, detectedTipY);
  ctx.lineTo(cadRight - taperOffset - cRadius, detectedTipY);
  ctx.quadraticCurveTo(cadRight - taperOffset, detectedTipY, cadRight - taperOffset, detectedTipY - cRadius);
  ctx.lineTo(cadRight, cadTop);
  ctx.stroke();

  // Tip recession callout
  const dimX = cadRight + 14;
  ctx.strokeStyle = '#f59e0b';
  ctx.fillStyle = '#f59e0b';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(dimX, detectedTipY);
  ctx.lineTo(dimX, refCadTipY);
  ctx.moveTo(dimX - 3, detectedTipY + 4);
  ctx.lineTo(dimX, detectedTipY);
  ctx.lineTo(dimX + 3, detectedTipY + 4);
  ctx.moveTo(dimX - 3, refCadTipY - 4);
  ctx.lineTo(dimX, refCadTipY);
  ctx.lineTo(dimX + 3, refCadTipY - 4);
  ctx.moveTo(cadRight - taperOffset, detectedTipY);
  ctx.lineTo(dimX + 6, detectedTipY);
  ctx.moveTo(cadRight, refCadTipY);
  ctx.lineTo(dimX + 6, refCadTipY);
  ctx.stroke();

  ctx.font = 'bold 8.5px monospace';
  ctx.fillText(`ΔL:${metrics.wearMm}mm`, dimX - 12, (detectedTipY + refCadTipY) / 2 + 3);

  if (metrics.wearMm > 0.03) {
    ctx.fillStyle = '#60a5fa';
    ctx.font = '8px monospace';
    ctx.fillText(`rc:${Math.round(metrics.cornerRoundingUm)}µm`, cadLeft + taperOffset + 2, detectedTipY - 3);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(4, 4, size - 8, 18);
  ctx.fillStyle = metrics.color;
  ctx.font = 'bold 8.5px monospace';
  ctx.fillText(`WEAR: ${metrics.stage.toUpperCase()} (${metrics.wearMm}mm)`, 8, 16);

  return canvas.toDataURL('image/png');
}

/**
 * Processes an uploaded micrograph image through the 4-stage DIP metrology pipeline.
 */
export function processMicrographImage(
  src: string,
  cannyThreshold: number,
  morphologyMode: MorphologyMode
): Promise<{ images: ProcessedImages; metrics: MetricState; resolution: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const resolution = `${img.naturalWidth || 400} x ${img.naturalHeight || 400} px`;
      const size = CANVAS_SIZE;
      const offscreen = createOffscreenCanvas(size);
      if (!offscreen) {
        reject(new Error('Failed to initialize offscreen canvas context'));
        return;
      }

      offscreen.ctx.drawImage(img, 0, 0, size, size);
      const originalUrl = offscreen.canvas.toDataURL('image/png');
      const pixels = offscreen.ctx.getImageData(0, 0, size, size).data;

      const gray = new Float32Array(size * size);
      for (let i = 0; i < pixels.length; i += 4) {
        gray[i / 4] = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      }

      const { dataUrl: edgeUrl, edgeDensity } = buildEdgeAndMorphologyImage(gray, cannyThreshold, morphologyMode);
      const { dataUrl: heatmapUrl, roughnessIndex } = buildRoughnessHeatmapImage(gray);

      let toolForegroundPixels = 0;
      let detectedTipY = 185;
      for (let y = size - 15; y >= 30; y--) {
        let rowForeground = 0;
        for (let x = 30; x < size - 30; x++) {
          if (gray[y * size + x] > 65) rowForeground++;
        }
        if (rowForeground > 20) {
          detectedTipY = y;
          break;
        }
      }
      for (let i = 0; i < gray.length; i++) {
        if (gray[i] > 60) toolForegroundPixels++;
      }

      const areaLossPct = Math.min(45, Math.max(0.5, Number(((1 - toolForegroundPixels / (size * size * 0.4)) * 25).toFixed(1))));
      const solidity = Number(Math.max(0.65, Math.min(0.99, 1 - areaLossPct / 100)).toFixed(3));
      const wearMm = Number(
        Math.min(0.35, Math.max(0.005, areaLossPct * 0.006 + roughnessIndex * 0.02 + edgeDensity * 0.002)).toFixed(3)
      );
      const rulPct = Number(Math.max(0, Math.min(100, ((0.25 - wearMm) / 0.25) * 100)).toFixed(1));
      const stageInfo = classifyWearStage(wearMm);

      const cornerRoundingUm = Number(Math.min(115, Math.max(12, 14 + (wearMm / 0.25) * 82)).toFixed(1));
      const sideTaperDeg = Number(Math.min(5.5, Math.max(0.2, wearMm * 14.5 + roughnessIndex * 0.25)).toFixed(2));
      const toolAreaMm2 = Math.PI * Math.pow(0.25, 2);
      const wearVolumeMm3 = Number((toolAreaMm2 * wearMm * 1.12).toFixed(4));
      const pittingCount = Math.round(roughnessIndex * 42 + edgeDensity * 2.8);

      const metrics: MetricState = {
        edgeDensity,
        roughnessIndex,
        areaLossPct,
        solidity,
        wearMm,
        rulPct,
        ...stageInfo,
        tipRecessionMm: wearMm,
        cornerRoundingUm,
        sideTaperDeg,
        wearVolumeMm3,
        pittingCount,
      };

      const contourUrl = buildWearContourOverlay(img, detectedTipY, metrics);

      resolve({
        images: {
          original: originalUrl,
          edge: edgeUrl,
          heatmap: heatmapUrl,
          contour: contourUrl,
        },
        metrics,
        resolution,
      });
    };

    img.onerror = () => reject(new Error('Unable to load micrograph image'));
    img.src = src;
  });
}
