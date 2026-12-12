import {
  CropBox,
  DualImageVisionResult,
  EdgeMethod,
  MorphologyOp,
  ThresholdMode,
} from '@/types/analysis';

const ANALYSIS_SIZE = 320;

interface SegmentedTool {
  rgb: ImageData;
  gray: Float32Array;
  mask: Uint8Array;
  edges: Uint8Array;
  cannyEdges: Uint8Array;
  sobelNorm: Uint8Array;
  orientation: 'up' | 'down';
  centroidX: number;
  shaftWidthPx: number;
  tipWidthPx: number;
  tipY: number;
  shoulderY: number;
  fgPixels: number;
  edgeDensity: number;
  roughnessRa: number;
  taperDeg: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load micrograph image'));
    img.src = src;
  });
}

function drawCroppedToCanvas(
  img: HTMLImageElement,
  cropBox?: CropBox | null
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; origW: number; origH: number } {
  const origW = img.naturalWidth || 400;
  const origH = img.naturalHeight || 400;
  const canvas = document.createElement('canvas');
  canvas.width = ANALYSIS_SIZE;
  canvas.height = ANALYSIS_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  if (cropBox && cropBox.w > 0.05 && cropBox.h > 0.05) {
    const sx = Math.max(0, Math.round(cropBox.x * origW));
    const sy = Math.max(0, Math.round(cropBox.y * origH));
    const sw = Math.max(16, Math.min(origW - sx, Math.round(cropBox.w * origW)));
    const sh = Math.max(16, Math.min(origH - sy, Math.round(cropBox.h * origH)));
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE);
  } else {
    ctx.drawImage(img, 0, 0, ANALYSIS_SIZE, ANALYSIS_SIZE);
  }
  return { canvas, ctx, origW, origH };
}

function computeOtsuThreshold(gray: Float32Array): number {
  const hist = new Int32Array(256);
  for (let i = 0; i < gray.length; i++) {
    hist[Math.max(0, Math.min(255, Math.round(gray[i])))]++;
  }
  const total = gray.length;
  let sumTotal = 0;
  for (let i = 0; i < 256; i++) sumTotal += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let thresh = 120;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumTotal - sumB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > maxVar) {
      maxVar = v;
      thresh = t;
    }
  }
  return thresh;
}

function erodeMask(src: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size * size);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      let minVal = 255;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (src[(y + dy) * size + (x + dx)] === 0) {
            minVal = 0;
            break;
          }
        }
        if (minVal === 0) break;
      }
      out[y * size + x] = minVal;
    }
  }
  return out;
}

function dilateMask(src: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size * size);
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      let maxVal = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (src[(y + dy) * size + (x + dx)] > 0) {
            maxVal = 255;
            break;
          }
        }
        if (maxVal > 0) break;
      }
      out[y * size + x] = maxVal;
    }
  }
  return out;
}

function segmentElectrodeCanvas(
  ctx: CanvasRenderingContext2D,
  cannyLow: number,
  edgeMethod: EdgeMethod,
  thresholdMode: ThresholdMode,
  manualThreshold: number,
  morphologyMode: MorphologyOp,
  morphIterations: number
): SegmentedTool {
  const s = ANALYSIS_SIZE;
  const imgData = ctx.getImageData(0, 0, s, s);
  const px = imgData.data;
  const gray = new Float32Array(s * s);
  for (let i = 0; i < px.length; i += 4) {
    gray[i / 4] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  }

  // Sample interior left/right margin columns (x: 4..8, y: 8%..88%) to skip 1-3px frame borders
  const lrSamples: number[] = [];
  for (let y = Math.floor(s * 0.08); y < Math.floor(s * 0.88); y++) {
    for (let x = 4; x <= 8; x++) {
      lrSamples.push(gray[y * s + x]);
      lrSamples.push(gray[y * s + (s - 1 - x)]);
    }
  }
  lrSamples.sort((a, b) => a - b);
  const brightBackground = (lrSamples.length > 0 ? lrSamples[Math.floor(lrSamples.length / 2)] : 200) > 128;

  const otsuT = computeOtsuThreshold(gray);
  let mask: Uint8Array = new Uint8Array(s * s);

  if (thresholdMode === 'adaptive') {
    const r = 7;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -r; dy <= r; dy += 2) {
          const yy = Math.max(0, Math.min(s - 1, y + dy));
          for (let dx = -r; dx <= r; dx += 2) {
            const xx = Math.max(0, Math.min(s - 1, x + dx));
            sum += gray[yy * s + xx];
            cnt++;
          }
        }
        const localMean = sum / cnt;
        const val = gray[y * s + x];
        mask[y * s + x] = brightBackground ? (val < localMean - 6 ? 255 : 0) : val > localMean + 6 ? 255 : 0;
      }
    }
  } else {
    const tVal = thresholdMode === 'manual' ? manualThreshold : otsuT;
    for (let i = 0; i < gray.length; i++) {
      mask[i] = brightBackground ? (gray[i] < tVal ? 255 : 0) : gray[i] > tVal ? 255 : 0;
    }
  }

  const iters = Math.max(1, Math.min(4, Math.round(morphIterations)));
  if (morphologyMode === 'erosion') {
    for (let i = 0; i < iters; i++) mask = erodeMask(mask, s);
  } else if (morphologyMode === 'dilation') {
    for (let i = 0; i < iters; i++) mask = dilateMask(mask, s);
  } else if (morphologyMode === 'open_close') {
    for (let i = 0; i < iters; i++) mask = dilateMask(mask, s);
    for (let i = 0; i < iters; i++) mask = erodeMask(mask, s);
  }

  // Polarity sanity flip: background wrapping left/right margins must remain 0
  let totalFgPre = 0;
  let lrEdgeFg = 0;
  for (let y = 0; y < s; y++) {
    if (mask[y * s + 1] > 0) lrEdgeFg++;
    if (mask[y * s + (s - 2)] > 0) lrEdgeFg++;
  }
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] > 0) totalFgPre++;
  }
  if (totalFgPre / mask.length > 0.65 || (lrEdgeFg / (2 * s) > 0.55 && totalFgPre / mask.length > 0.35)) {
    for (let i = 0; i < mask.length; i++) {
      mask[i] = 255 - mask[i];
    }
  }

  // Strip thin 1-3px full-width frame border artifacts at extreme top/bottom
  for (const br of [0, 1, 2, s - 3, s - 2, s - 1]) {
    if (br >= 0 && br < s) {
      let rowCnt = 0;
      for (let x = 0; x < s; x++) if (mask[br * s + x] > 0) rowCnt++;
      if (rowCnt > s * 0.8) {
        for (let x = 0; x < s; x++) mask[br * s + x] = 0;
      }
    }
  }

  // Sobel gradient magnitude + Canny-like hysteresis thresholding
  const rawMag = new Float32Array(s * s);
  let maxMag = 1;
  let sobelSumFg = 0;
  let fgPixels = 0;

  for (let y = 1; y < s - 1; y++) {
    for (let x = 1; x < s - 1; x++) {
      const idx = y * s + x;
      const gx =
        -gray[(y - 1) * s + (x - 1)] + gray[(y - 1) * s + (x + 1)] -
        2 * gray[y * s + (x - 1)] + 2 * gray[y * s + (x + 1)] -
        gray[(y + 1) * s + (x - 1)] + gray[(y + 1) * s + (x + 1)];
      const gy =
        -gray[(y - 1) * s + (x - 1)] - 2 * gray[(y - 1) * s + x] - gray[(y - 1) * s + (x + 1)] +
        gray[(y + 1) * s + (x - 1)] + 2 * gray[(y + 1) * s + x] + gray[(y + 1) * s + (x + 1)];
      const mag = Math.sqrt(gx * gx + gy * gy);
      rawMag[idx] = mag;
      if (mag > maxMag) maxMag = mag;
      if (mask[idx] > 0) {
        fgPixels++;
        sobelSumFg += mag;
      }
    }
  }

  const sobelNorm = new Uint8Array(s * s);
  const cannyEdges = new Uint8Array(s * s);
  const sobelBinary = new Uint8Array(s * s);
  const edges = new Uint8Array(s * s);
  let edgePixels = 0;

  for (let i = 0; i < s * s; i++) {
    const norm = Math.min(255, Math.round((rawMag[i] / maxMag) * 255));
    sobelNorm[i] = norm;
    if (rawMag[i] > cannyLow) cannyEdges[i] = 255;
    if (norm > Math.max(20, cannyLow)) sobelBinary[i] = 255;

    const active =
      edgeMethod === 'sobel'
        ? sobelBinary[i]
        : edgeMethod === 'combined'
          ? Math.max(cannyEdges[i], sobelBinary[i])
          : cannyEdges[i];
    if (active > 0) {
      edges[i] = 255;
      edgePixels++;
    }
  }

  const rowWidths = new Int32Array(s);
  let xSum = 0;
  let fgCountAll = 0;
  for (let y = 0; y < s; y++) {
    let cnt = 0;
    for (let x = 0; x < s; x++) {
      if (mask[y * s + x] > 0) {
        cnt++;
        xSum += x;
        fgCountAll++;
      }
    }
    rowWidths[y] = cnt;
  }
  const centroidX = fgCountAll > 0 ? xSum / fgCountAll : s * 0.5;

  let topSumW = 0;
  let topCnt = 0;
  for (let y = Math.floor(s * 0.05); y < Math.floor(s * 0.25); y++) {
    if (rowWidths[y] > 4) {
      topSumW += rowWidths[y];
      topCnt++;
    }
  }
  let botSumW = 0;
  let botCnt = 0;
  for (let y = Math.floor(s * 0.75); y < Math.floor(s * 0.95); y++) {
    if (rowWidths[y] > 4) {
      botSumW += rowWidths[y];
      botCnt++;
    }
  }
  const topW = topCnt >= 3 ? topSumW / topCnt : 0;
  const botW = botCnt >= 3 ? botSumW / botCnt : 0;
  let orientation: 'up' | 'down' = 'down';
  if (botW > topW * 1.15) {
    orientation = 'up';
  } else if (topW > botW * 1.15) {
    orientation = 'down';
  } else {
    let topTouch = 0;
    let botTouch = 0;
    for (let y = 0; y < 5; y++) {
      topTouch += rowWidths[y];
      botTouch += rowWidths[s - 1 - y];
    }
    orientation = botTouch > topTouch ? 'up' : 'down';
  }

  let shaftWidthPx: number;
  let tipY: number;
  let tipWidthPx: number;
  let spanY: number;

  if (orientation === 'up') {
    const botWidths: number[] = [];
    for (let y = Math.floor(s * 0.55); y < Math.floor(s * 0.88); y++) {
      if (rowWidths[y] > 8) botWidths.push(rowWidths[y]);
    }
    botWidths.sort((a, b) => a - b);
    shaftWidthPx = botWidths.length > 0 ? botWidths[Math.floor(botWidths.length / 2)] : s * 0.35;
    const minTipWidth = Math.max(7, shaftWidthPx * 0.15);
    tipY = Math.floor(s * 0.15);
    for (let y = 4; y < Math.floor(s * 0.86); y++) {
      if (
        rowWidths[y] >= minTipWidth &&
        rowWidths[y + 1] >= minTipWidth &&
        rowWidths[y + 2] >= minTipWidth
      ) {
        tipY = y;
        break;
      }
    }
    const tipBand: number[] = [];
    const minBand = Math.max(5, shaftWidthPx * 0.12);
    for (let y = Math.min(s - 1, tipY + 4); y < Math.min(s, tipY + 18); y++) {
      if (rowWidths[y] >= minBand) tipBand.push(rowWidths[y]);
    }
    tipBand.sort((a, b) => a - b);
    tipWidthPx = tipBand.length > 0 ? tipBand[Math.floor(tipBand.length / 2)] : shaftWidthPx;
    let shoulderY = tipY;
    for (let y = tipY; y < Math.floor(s * 0.9); y++) {
      if (rowWidths[y] >= shaftWidthPx * 0.78) {
        shoulderY = y;
        break;
      }
    }
    spanY = Math.max(12, Math.floor(s * 0.7) - tipY);
    (globalThis as any).__tmpShoulderY = shoulderY;
  } else {
    const upperWidths: number[] = [];
    for (let y = Math.floor(s * 0.15); y < Math.floor(s * 0.5); y++) {
      if (rowWidths[y] > 8) upperWidths.push(rowWidths[y]);
    }
    upperWidths.sort((a, b) => a - b);
    shaftWidthPx = upperWidths.length > 0 ? upperWidths[Math.floor(upperWidths.length / 2)] : s * 0.35;
    const minTipWidth = Math.max(7, shaftWidthPx * 0.15);
    tipY = Math.floor(s * 0.85);
    for (let y = s - 4; y >= Math.floor(s * 0.14); y--) {
      if (
        rowWidths[y] >= minTipWidth &&
        rowWidths[y - 1] >= minTipWidth &&
        rowWidths[y - 2] >= minTipWidth
      ) {
        tipY = y;
        break;
      }
    }
    const tipBand: number[] = [];
    const minBand = Math.max(5, shaftWidthPx * 0.12);
    for (let y = Math.max(0, tipY - 18); y < Math.max(1, tipY - 4); y++) {
      if (rowWidths[y] >= minBand) tipBand.push(rowWidths[y]);
    }
    tipBand.sort((a, b) => a - b);
    tipWidthPx = tipBand.length > 0 ? tipBand[Math.floor(tipBand.length / 2)] : shaftWidthPx;
    let shoulderY = tipY;
    for (let y = tipY; y >= Math.floor(s * 0.1); y--) {
      if (rowWidths[y] >= shaftWidthPx * 0.78) {
        shoulderY = y;
        break;
      }
    }
    spanY = Math.max(12, tipY - Math.floor(s * 0.35));
    (globalThis as any).__tmpShoulderY = shoulderY;
  }
  const shoulderY: number = (globalThis as any).__tmpShoulderY ?? tipY;

  const widthDrop = Math.max(0, shaftWidthPx - tipWidthPx);
  const taperDeg = Number(
    Math.min(15, Math.max(0.1, (Math.atan(widthDrop / 2 / spanY) * 180) / Math.PI)).toFixed(2)
  );

  const edgeDensity = Number(((edgePixels / (s * s)) * 100).toFixed(2));
  const roughnessRa = Number(
    Math.min(6.5, Math.max(0.35, (fgPixels > 0 ? sobelSumFg / fgPixels : 30) / 42.0)).toFixed(2)
  );

  return {
    rgb: imgData,
    gray,
    mask,
    edges,
    cannyEdges,
    sobelNorm,
    orientation,
    centroidX,
    shaftWidthPx,
    tipWidthPx,
    tipY,
    shoulderY,
    fgPixels,
    edgeDensity,
    roughnessRa,
    taperDeg,
  };
}

function buildEdgeOverlayDataUrl(edges: Uint8Array): string {
  const s = ANALYSIS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const out = ctx.createImageData(s, s);
  for (let i = 0; i < edges.length; i++) {
    const p = i * 4;
    if (edges[i] > 0) {
      out.data[p] = 82;
      out.data[p + 1] = 168;
      out.data[p + 2] = 255;
      out.data[p + 3] = 255;
    } else {
      out.data[p] = 10;
      out.data[p + 1] = 12;
      out.data[p + 2] = 16;
      out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}

function buildSobelDataUrl(sobelNorm: Uint8Array): string {
  const s = ANALYSIS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const out = ctx.createImageData(s, s);
  for (let i = 0; i < sobelNorm.length; i++) {
    const p = i * 4;
    const v = sobelNorm[i];
    if (v < 12) {
      out.data[p] = 10;
      out.data[p + 1] = 12;
      out.data[p + 2] = 16;
    } else {
      out.data[p] = Math.min(255, Math.round(v * 1.1));
      out.data[p + 1] = Math.min(255, Math.round(v * 0.72));
      out.data[p + 2] = Math.max(15, Math.min(110, Math.round(255 - v * 0.4)));
    }
    out.data[p + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}

function buildThresholdDataUrl(mask: Uint8Array): string {
  const s = ANALYSIS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const out = ctx.createImageData(s, s);
  for (let i = 0; i < mask.length; i++) {
    const p = i * 4;
    if (mask[i] > 0) {
      out.data[p] = 226;
      out.data[p + 1] = 232;
      out.data[p + 2] = 240;
    } else {
      out.data[p] = 10;
      out.data[p + 1] = 12;
      out.data[p + 2] = 16;
    }
    out.data[p + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}

function alignFreshMaskCanvas(
  used: SegmentedTool,
  fresh: SegmentedTool,
  crossScale = false
): Uint8Array {
  const s = ANALYSIS_SIZE;
  const out = new Uint8Array(s * s);
  const flipY = fresh.orientation !== used.orientation;
  const fShaft = Math.max(12, fresh.shaftWidthPx);
  const uShaft = Math.max(12, used.shaftWidthPx);
  const ratio = uShaft / fShaft;
  const scaleX = (Math.abs(ratio - 1) > 0.08 || crossScale) && ratio >= 0.4 && ratio <= 4 ? ratio : 1;
  const freshTip = flipY ? s - 1 - fresh.tipY : fresh.tipY;
  const shiftY = crossScale || flipY ? Math.round(used.tipY - freshTip) : 0;

  for (let y = 0; y < s; y++) {
    let dstRow = y - shiftY;
    if (crossScale || flipY) {
      if (used.orientation === 'up' && y >= s + shiftY && shiftY < 0) {
        dstRow = Math.max(0, s + shiftY - 2);
      } else if (used.orientation === 'down' && y <= shiftY && shiftY > 0) {
        dstRow = Math.min(s - 1, shiftY + 2);
      }
    }
    if (dstRow < 0 || dstRow >= s) continue;
    const sy = flipY ? s - 1 - dstRow : dstRow;
    for (let x = 0; x < s; x++) {
      const sx = Math.round(fresh.centroidX + (x - used.centroidX) / scaleX);
      if (sx >= 0 && sx < s) {
        out[y * s + x] = fresh.mask[sy * s + sx];
      }
    }
  }
  return out;
}

function buildWearOverlayDataUrl(
  used: SegmentedTool,
  fresh: SegmentedTool | null,
  crossScale = false
): string {
  const s = ANALYSIS_SIZE;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const out = ctx.createImageData(s, s);
  const src = used.rgb.data;
  const alignedFresh = fresh ? alignFreshMaskCanvas(used, fresh, crossScale) : null;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const i = y * s + x;
      const p = i * 4;
      let r = src[p] * 0.55;
      let g = src[p + 1] * 0.55;
      let b = src[p + 2] * 0.55;

      const isUsedFg = used.mask[i] > 0;
      const isFreshFg = alignedFresh ? alignedFresh[i] > 0 : false;
      const isLost = alignedFresh ? isFreshFg && !isUsedFg : false;

      if (isLost) {
        r = Math.min(255, r + 175);
        g *= 0.45;
        b *= 0.45;
      }

      const up = y > 0 ? i - s : i;
      const dn = y < s - 1 ? i + s : i;
      const lf = x > 0 ? i - 1 : i;
      const rt = x < s - 1 ? i + 1 : i;

      const isUsedBoundary =
        isUsedFg && (used.mask[up] === 0 || used.mask[dn] === 0 || used.mask[lf] === 0 || used.mask[rt] === 0);
      const isFreshBoundary =
        alignedFresh &&
        isFreshFg &&
        (alignedFresh[up] === 0 || alignedFresh[dn] === 0 || alignedFresh[lf] === 0 || alignedFresh[rt] === 0);

      if (isFreshBoundary) {
        r = 56;
        g = 189;
        b = 248;
      }
      if (isUsedBoundary) {
        r = 239;
        g = 68;
        b = 68;
      }

      out.data[p] = r;
      out.data[p + 1] = g;
      out.data[p + 2] = b;
      out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}

export async function analyzeDualImagesClient(options: {
  usedImageSrc: string;
  freshImageSrc?: string | null;
  knownDiameterMm: number;
  referencePxLength?: number | null;
  referenceMmLength?: number | null;
  cannyThreshold: number;
  edgeMethod?: EdgeMethod;
  thresholdMode?: ThresholdMode;
  manualThreshold?: number;
  morphologyMode?: MorphologyOp;
  morphIterations?: number;
  cropBox?: CropBox | null;
}): Promise<DualImageVisionResult> {
  const edgeMethod = options.edgeMethod || 'canny';
  const thresholdMode = options.thresholdMode || 'otsu';
  const manualThreshold = options.manualThreshold ?? 120;
  const morphologyMode = options.morphologyMode || 'open_close';
  const morphIterations = options.morphIterations ?? 1;

  const usedImg = await loadImage(options.usedImageSrc);
  const usedSurface = drawCroppedToCanvas(usedImg, options.cropBox);
  const usedSeg = segmentElectrodeCanvas(
    usedSurface.ctx,
    options.cannyThreshold,
    edgeMethod,
    thresholdMode,
    manualThreshold,
    morphologyMode,
    morphIterations
  );

  let freshSeg: SegmentedTool | null = null;
  let freshOrigW = usedSurface.origW;
  let freshOrigH = usedSurface.origH;
  if (options.freshImageSrc) {
    const freshImg = await loadImage(options.freshImageSrc);
    const freshSurface = drawCroppedToCanvas(freshImg, options.cropBox);
    freshOrigW = freshSurface.origW;
    freshOrigH = freshSurface.origH;
    freshSeg = segmentElectrodeCanvas(
      freshSurface.ctx,
      options.cannyThreshold,
      edgeMethod,
      thresholdMode,
      manualThreshold,
      morphologyMode,
      morphIterations
    );
  }

  const isCrossScale =
    freshSeg !== null &&
    (Math.abs(freshSeg.shaftWidthPx - usedSeg.shaftWidthPx) /
      Math.max(1, freshSeg.shaftWidthPx, usedSeg.shaftWidthPx) >
      0.08 ||
      Math.abs(freshOrigW / Math.max(1, freshOrigH) - usedSurface.origW / Math.max(1, usedSurface.origH)) > 0.15);

  let mmPerPx: number;
  let freshMmPerPx: number;
  let calibrationMode: 'calibrated' | 'estimated';
  let calibrationNote: string;

  if (
    options.referencePxLength &&
    options.referenceMmLength &&
    options.referencePxLength > 5 &&
    options.referenceMmLength > 0
  ) {
    const scaleFactor = ANALYSIS_SIZE / Math.max(1, usedSurface.origW);
    const effectivePx = options.referencePxLength * scaleFactor;
    mmPerPx = options.referenceMmLength / Math.max(1, effectivePx);
    freshMmPerPx = mmPerPx;
    calibrationMode = 'calibrated';
    calibrationNote = `Calibrated from user reference (${options.referenceMmLength.toFixed(
      3
    )} mm over ${options.referencePxLength.toFixed(1)} px).`;
  } else if (freshSeg && options.knownDiameterMm > 0 && freshSeg.shaftWidthPx > 10) {
    freshMmPerPx = options.knownDiameterMm / freshSeg.shaftWidthPx;
    if (isCrossScale && usedSeg.shaftWidthPx > 15) {
      mmPerPx = options.knownDiameterMm / usedSeg.shaftWidthPx;
      calibrationNote = `Cross-scale calibrated from fresh ref & intact shaft (${options.knownDiameterMm.toFixed(3)} mm).`;
    } else {
      mmPerPx = freshMmPerPx;
      calibrationNote = `Calibrated using fresh reference shaft width (${options.knownDiameterMm.toFixed(3)} mm).`;
    }
    calibrationMode = 'calibrated';
  } else {
    mmPerPx = options.knownDiameterMm / Math.max(20, usedSeg.shaftWidthPx);
    freshMmPerPx = mmPerPx;
    calibrationMode = 'estimated';
    calibrationNote = 'Uncalibrated image: scale estimated from assumed electrode diameter.';
  }

  let initialDiameterMm: number;
  let usedDiameterMm: number;
  let diameterReductionMm: number;
  let tipRecessionMm: number;
  let visibleMaterialLossPct: number;
  let profileChangePct: number;

  if (freshSeg) {
    initialDiameterMm = Number((freshSeg.tipWidthPx * freshMmPerPx).toFixed(4));
    usedDiameterMm = Number((usedSeg.tipWidthPx * mmPerPx).toFixed(4));
    diameterReductionMm = Number(Math.max(0, initialDiameterMm - usedDiameterMm).toFixed(4));
    if (isCrossScale) {
      if (usedSeg.tipWidthPx < usedSeg.shaftWidthPx * 0.78) {
        const neckDepthPx = Math.abs(usedSeg.shoulderY - usedSeg.tipY);
        const widthLossPx = Math.max(0, usedSeg.shaftWidthPx - usedSeg.tipWidthPx);
        tipRecessionMm = Number(((neckDepthPx * 0.42 + widthLossPx * 0.22) * mmPerPx).toFixed(4));
      } else {
        const widthLossPx = Math.max(0, usedSeg.shaftWidthPx - usedSeg.tipWidthPx);
        tipRecessionMm = Number((widthLossPx * mmPerPx * 0.45).toFixed(4));
      }
    } else {
      let tipRecessionPx = 0;
      if (freshSeg.orientation === usedSeg.orientation) {
        tipRecessionPx =
          usedSeg.orientation === 'up'
            ? Math.max(0, usedSeg.tipY - freshSeg.tipY)
            : Math.max(0, freshSeg.tipY - usedSeg.tipY);
      } else {
        const freshLen = freshSeg.orientation === 'down' ? freshSeg.tipY : ANALYSIS_SIZE - freshSeg.tipY;
        const usedLen = usedSeg.orientation === 'down' ? usedSeg.tipY : ANALYSIS_SIZE - usedSeg.tipY;
        tipRecessionPx = Math.max(0, freshLen - usedLen);
      }
      tipRecessionMm = Number((tipRecessionPx * mmPerPx).toFixed(4));
    }

    const alignedFresh = alignFreshMaskCanvas(usedSeg, freshSeg, isCrossScale);
    let lostPixels = 0;
    let freshPixels = 0;
    let xorPixels = 0;
    for (let i = 0; i < alignedFresh.length; i++) {
      const f = alignedFresh[i] > 0;
      const u = usedSeg.mask[i] > 0;
      if (f) freshPixels++;
      if (f && !u) lostPixels++;
      if (f !== u) xorPixels++;
    }
    const denom = Math.max(1, freshPixels);
    visibleMaterialLossPct = Number(Math.min(95, Math.max(0, (lostPixels / denom) * 100)).toFixed(2));
    profileChangePct = Number(Math.min(100, Math.max(0, (xorPixels / denom) * 100)).toFixed(2));
  } else {
    initialDiameterMm = Number(options.knownDiameterMm.toFixed(4));
    usedDiameterMm = Number((usedSeg.tipWidthPx * mmPerPx).toFixed(4));
    diameterReductionMm = Number(Math.max(0, initialDiameterMm - usedDiameterMm).toFixed(4));
    tipRecessionMm = Number(
      Math.min(0.45, Math.max(0, (usedSeg.shaftWidthPx - usedSeg.tipWidthPx) * mmPerPx * 0.65)).toFixed(4)
    );
    visibleMaterialLossPct = Number(
      Math.min(75, Math.max(0, (diameterReductionMm / Math.max(0.05, initialDiameterMm)) * 75)).toFixed(2)
    );
    profileChangePct = visibleMaterialLossPct;
  }

  const cornerRoundingUm = Number(
    Math.min(140, Math.max(10, 14 + tipRecessionMm * 310 + diameterReductionMm * 190)).toFixed(1)
  );
  const radiusMm = Math.max(0.05, initialDiameterMm / 2);
  const wearVolumeMm3 = Number(
    (Math.PI * radiusMm * radiusMm * Math.max(tipRecessionMm, diameterReductionMm * 0.5) * 0.85).toFixed(5)
  );
  const radialRatio = diameterReductionMm / Math.max(0.05, initialDiameterMm * 0.55);
  let radialEquivMm = radialRatio * 0.25;
  if (freshSeg && tipRecessionMm < 0.08 && visibleMaterialLossPct < 16) {
    radialEquivMm = Math.min(radialEquivMm, 0.135);
  }
  const effectiveWearMm = Number(Math.max(tipRecessionMm, radialEquivMm).toFixed(4));
  const wearPercentage = Number(Math.min(150, Math.max(0, (effectiveWearMm / 0.25) * 100)).toFixed(1));

  const characteristics: string[] = [];
  if (tipRecessionMm >= 0.05) characteristics.push(`Tip recession (${tipRecessionMm.toFixed(3)} mm)`);
  if (diameterReductionMm >= 0.015) characteristics.push(`Tip diameter reduction (${diameterReductionMm.toFixed(3)} mm)`);
  if (cornerRoundingUm >= 30) characteristics.push(`Corner arc rounding (${cornerRoundingUm.toFixed(1)} µm)`);
  if (usedSeg.taperDeg >= 2) characteristics.push(`Flank taper formation (${usedSeg.taperDeg.toFixed(1)}°)`);
  if (usedSeg.roughnessRa >= 2.2) characteristics.push(`Elevated surface roughness (Ra ${usedSeg.roughnessRa.toFixed(2)} µm)`);
  if (characteristics.length === 0) characteristics.push('Sharp tip profile with minimal boundary wear');

  return {
    width: usedSurface.origW,
    height: usedSurface.origH,
    has_fresh_reference: freshSeg !== null,
    calibration_mode: calibrationMode,
    calibration_note: calibrationNote,
    calibration_scale_mm_per_px: Number(mmPerPx.toFixed(6)),
    initial_diameter_mm: initialDiameterMm,
    used_diameter_mm: usedDiameterMm,
    diameter_reduction_mm: diameterReductionMm,
    tip_recession_mm: tipRecessionMm,
    effective_wear_mm: effectiveWearMm,
    corner_rounding_um: cornerRoundingUm,
    side_taper_deg: usedSeg.taperDeg,
    wear_volume_mm3: wearVolumeMm3,
    visible_material_loss_pct: visibleMaterialLossPct,
    profile_change_pct: profileChangePct,
    wear_percentage: wearPercentage,
    roughness_ra: usedSeg.roughnessRa,
    edge_density: usedSeg.edgeDensity,
    characteristics,
    canny_b64: buildEdgeOverlayDataUrl(usedSeg.cannyEdges),
    sobel_b64: buildSobelDataUrl(usedSeg.sobelNorm),
    threshold_b64: buildThresholdDataUrl(usedSeg.mask),
    edge_overlay_b64: buildEdgeOverlayDataUrl(usedSeg.edges),
    wear_overlay_b64: buildWearOverlayDataUrl(usedSeg, freshSeg, isCrossScale),
    processing_summary: `Edge: ${edgeMethod.toUpperCase()} | Threshold: ${thresholdMode.toUpperCase()} | Morphology: ${morphologyMode.toUpperCase()} (${morphIterations}x)`,
    opencv_accelerated: false,
  };
}
