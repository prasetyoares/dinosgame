import { sharpenSpriteCanvas } from './spriteSharpen';

export type RaptorPoseKey = 'stalk' | 'leap' | 'slash' | 'hurt';

export interface ExtractedRaptorPose {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export interface RaptorSpriteSheet {
  ready: boolean;
  poses: Record<RaptorPoseKey, ExtractedRaptorPose>;
}

export const RAPTOR_SHEET_URL =
  '/assets/aistudio/link_plan_produksi_app_e2f1495b.png';

interface CropSpec {
  key: RaptorPoseKey;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  seedX: number;
  seedY: number;
  anchorX: number;
  anchorY: number;
}

const CROP_SPECS: CropSpec[] = [
  {
    key: 'stalk',
    sx: 0.0,
    sy: 0.16,
    ex: 0.53,
    ey: 0.48,
    seedX: 0.27,
    seedY: 0.30,
    anchorX: 0.56,
    anchorY: 0.96,
  },
  {
    key: 'leap',
    sx: 0.36,
    sy: 0.09,
    ex: 0.99,
    ey: 0.48,
    seedX: 0.72,
    seedY: 0.26,
    anchorX: 0.54,
    anchorY: 0.96,
  },
  {
    key: 'slash',
    sx: 0.01,
    sy: 0.50,
    ex: 0.52,
    ey: 0.94,
    seedX: 0.28,
    seedY: 0.67,
    anchorX: 0.52,
    anchorY: 0.96,
  },
  {
    key: 'hurt',
    sx: 0.49,
    sy: 0.50,
    ex: 0.98,
    ey: 0.95,
    seedX: 0.70,
    seedY: 0.70,
    anchorX: 0.48,
    anchorY: 0.96,
  },
];

let cachedSheet: RaptorSpriteSheet | null = null;
let loadStarted = false;

export function getRaptorSpriteSheet(): RaptorSpriteSheet | null {
  ensureRaptorSheetLoaded();
  return cachedSheet;
}

function ensureRaptorSheetLoaded(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      cachedSheet = buildRaptorSpriteSheet(img);
    } catch {
      cachedSheet = null;
    }
  };
  img.src = RAPTOR_SHEET_URL;
}

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 232 && g > 232 && b > 232 && max - min < 20;
}

function isRaptorHidePixel(r: number, g: number, b: number): boolean {
  return r > 125 && g > 50 && r - b > 35;
}

function extractPose(img: HTMLImageElement, spec: CropSpec): ExtractedRaptorPose {
  const srcX = Math.floor(spec.sx * img.naturalWidth);
  const srcY = Math.floor(spec.sy * img.naturalHeight);
  const srcW = Math.max(1, Math.floor((spec.ex - spec.sx) * img.naturalWidth));
  const srcH = Math.max(1, Math.floor((spec.ey - spec.sy) * img.naturalHeight));

  const workScale = 0.68;
  const w = Math.max(32, Math.round(srcW * workScale));
  const h = Math.max(32, Math.round(srcH * workScale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) throw new Error('2D context unavailable');
  wctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const whiteMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (isWhiteBgPixel(data[o], data[o + 1], data[o + 2])) {
      whiteMask[i] = 1;
    }
  }

  // Locate seed pixel right inside this pose's orange-ochre torso
  const targetSeedX = Math.min(
    w - 1,
    Math.max(0, Math.round(((spec.seedX - spec.sx) / (spec.ex - spec.sx)) * w))
  );
  const targetSeedY = Math.min(
    h - 1,
    Math.max(0, Math.round(((spec.seedY - spec.sy) / (spec.ey - spec.sy)) * h))
  );

  let seedIdx = -1;
  outerHide: for (let r = 0; r <= 44; r += 2) {
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const px = targetSeedX + dx;
        const py = targetSeedY + dy;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const idx = py * w + px;
        if (whiteMask[idx]) continue;
        const o = idx * 4;
        if (isRaptorHidePixel(data[o], data[o + 1], data[o + 2])) {
          seedIdx = idx;
          break outerHide;
        }
      }
    }
  }

  if (seedIdx === -1) {
    outerAny: for (let r = 0; r <= 60; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const px = targetSeedX + dx;
          const py = targetSeedY + dy;
          if (px < 0 || px >= w || py < 0 || py >= h) continue;
          const idx = py * w + px;
          if (!whiteMask[idx]) {
            seedIdx = idx;
            break outerAny;
          }
        }
      }
    }
  }

  // 8-connected BFS captures ONLY this raptor pose (drops neighboring pose overlap cleanly!)
  const inRaptor = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  if (seedIdx >= 0) {
    inRaptor[seedIdx] = 1;
    queue[tail++] = seedIdx;
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= h) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = cx + dx;
        if (nx < 0 || nx >= w) continue;
        const nIdx = ny * w + nx;
        if (inRaptor[nIdx] || whiteMask[nIdx]) continue;
        inRaptor[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  // Preserve tiny enclosed white teeth / eye speculars (<= 55px) while keeping limb gaps transparent
  const outside = new Uint8Array(total);
  head = 0;
  tail = 0;
  for (let x = 0; x < w; x++) {
    if (!inRaptor[x]) {
      outside[x] = 1;
      queue[tail++] = x;
    }
    const bIdx = (h - 1) * w + x;
    if (!inRaptor[bIdx]) {
      outside[bIdx] = 1;
      queue[tail++] = bIdx;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const lIdx = y * w;
    if (!inRaptor[lIdx]) {
      outside[lIdx] = 1;
      queue[tail++] = lIdx;
    }
    const rIdx = y * w + (w - 1);
    if (!inRaptor[rIdx]) {
      outside[rIdx] = 1;
      queue[tail++] = rIdx;
    }
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % w;
    const cy = (curr - cx) / w;
    const neighbors = [
      cx > 0 ? curr - 1 : -1,
      cx < w - 1 ? curr + 1 : -1,
      cy > 0 ? curr - w : -1,
      cy < h - 1 ? curr + w : -1,
    ];
    for (const nIdx of neighbors) {
      if (nIdx >= 0 && !outside[nIdx] && !inRaptor[nIdx]) {
        outside[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  const holeVisited = new Uint8Array(total);
  const holePixels: number[] = [];
  for (let i = 0; i < total; i++) {
    if (inRaptor[i] || outside[i] || holeVisited[i]) continue;
    holePixels.length = 0;
    head = 0;
    tail = 0;
    holeVisited[i] = 1;
    queue[tail++] = i;
    while (head < tail) {
      const curr = queue[head++];
      holePixels.push(curr);
      const cx = curr % w;
      const cy = (curr - cx) / w;
      const neighbors = [
        cx > 0 ? curr - 1 : -1,
        cx < w - 1 ? curr + 1 : -1,
        cy > 0 ? curr - w : -1,
        cy < h - 1 ? curr + w : -1,
      ];
      for (const nIdx of neighbors) {
        if (nIdx >= 0 && !inRaptor[nIdx] && !outside[nIdx] && !holeVisited[nIdx]) {
          holeVisited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }
    if (holePixels.length <= 55) {
      for (const pIdx of holePixels) {
        inRaptor[pIdx] = 1;
      }
    }
  }

  // Apply transparent alpha, de-fringe edge halo, and compute tight bounding box
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (!inRaptor[idx]) {
        data[o + 3] = 0;
        continue;
      }

      const touchesEmpty =
        (x > 0 && !inRaptor[idx - 1]) ||
        (x < w - 1 && !inRaptor[idx + 1]) ||
        (y > 0 && !inRaptor[idx - w]) ||
        (y < h - 1 && !inRaptor[idx + w]);

      if (touchesEmpty) {
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 185) {
          data[o + 3] = Math.round(Math.max(0, ((235 - lum) / 50) * 180));
        }
      }

      if (data[o + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const tightW = maxX - minX + 1;
  const tightH = maxY - minY + 1;

  const out = document.createElement('canvas');
  out.width = tightW;
  out.height = tightH;
  const octx = out.getContext('2d');
  if (!octx) throw new Error('2D context unavailable');
  octx.drawImage(work, minX, minY, tightW, tightH, 0, 0, tightW, tightH);
  sharpenSpriteCanvas(out, 0.42);

  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = tightW;
  flashCanvas.height = tightH;
  const fctx = flashCanvas.getContext('2d');
  if (fctx) {
    fctx.drawImage(out, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(0, 0, tightW, tightH);
  }

  return {
    canvas: out,
    flashCanvas,
    width: tightW,
    height: tightH,
    anchorX: spec.anchorX,
    anchorY: spec.anchorY,
  };
}

function buildRaptorSpriteSheet(img: HTMLImageElement): RaptorSpriteSheet {
  const poses = {} as Record<RaptorPoseKey, ExtractedRaptorPose>;
  for (const spec of CROP_SPECS) {
    poses[spec.key] = extractPose(img, spec);
  }
  return {
    ready: true,
    poses,
  };
}

if (typeof window !== 'undefined') {
  ensureRaptorSheetLoaded();
}
