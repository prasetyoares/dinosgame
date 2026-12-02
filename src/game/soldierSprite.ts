import { sharpenSpriteCanvas } from './spriteSharpen';

export type SoldierPoseKey = 'stand' | 'windup' | 'charge' | 'slash';

export interface ExtractedSoldierPose {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export interface SoldierSpriteSheet {
  ready: boolean;
  poses: Record<SoldierPoseKey, ExtractedSoldierPose>;
}

export const SOLDIER_SHEET_URL =
  '/assets/aistudio/link_plan_produksi_app__4__0810a340.png';

interface CropSpec {
  key: SoldierPoseKey;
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
    // Top-left: menacing knife-ready guard stance
    key: 'stand',
    sx: 0.08,
    sy: 0.08,
    ex: 0.50,
    ey: 0.51,
    seedX: 0.28,
    seedY: 0.28,
    anchorX: 0.45,
    anchorY: 0.97,
  },
  {
    // Top-right: coiled shoulder windup before knife strike
    key: 'windup',
    sx: 0.49,
    sy: 0.08,
    ex: 0.92,
    ey: 0.51,
    seedX: 0.70,
    seedY: 0.28,
    anchorX: 0.52,
    anchorY: 0.97,
  },
  {
    // Bottom-left: hunched forward rush carrying knife back
    key: 'charge',
    sx: 0.05,
    sy: 0.50,
    ex: 0.49,
    ey: 0.94,
    seedX: 0.30,
    seedY: 0.72,
    anchorX: 0.52,
    anchorY: 0.97,
  },
  {
    // Bottom-right: heavy lunging forward knife slash
    key: 'slash',
    sx: 0.48,
    sy: 0.50,
    ex: 0.96,
    ey: 0.94,
    seedX: 0.68,
    seedY: 0.72,
    anchorX: 0.44,
    anchorY: 0.97,
  },
];

let cachedSheet: SoldierSpriteSheet | null = null;
let loadStarted = false;

export function getSoldierSpriteSheet(): SoldierSpriteSheet | null {
  ensureSoldierSheetLoaded();
  return cachedSheet;
}

function ensureSoldierSheetLoaded(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const poses = {} as Record<SoldierPoseKey, ExtractedSoldierPose>;
      for (const spec of CROP_SPECS) {
        poses[spec.key] = extractPose(img, spec);
      }
      cachedSheet = { ready: true, poses };
    } catch {
      cachedSheet = null;
    }
  };
  img.src = SOLDIER_SHEET_URL;
}

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 232 && g > 232 && b > 232 && max - min < 20;
}

function extractPose(img: HTMLImageElement, spec: CropSpec): ExtractedSoldierPose {
  const srcX = Math.floor(spec.sx * img.naturalWidth);
  const srcY = Math.floor(spec.sy * img.naturalHeight);
  const srcW = Math.max(1, Math.floor((spec.ex - spec.sx) * img.naturalWidth));
  const srcH = Math.max(1, Math.floor((spec.ey - spec.sy) * img.naturalHeight));

  const workScale = srcH > 950 ? 0.85 : 1.0;
  const w = Math.max(32, Math.round(srcW * workScale));
  const h = Math.max(32, Math.round(srcH * workScale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  if (!wctx) throw new Error('2D context unavailable');
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';
  wctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const total = w * h;

  const hasNativeAlpha =
    data[3] < 20 ||
    data[(w - 1) * 4 + 3] < 20 ||
    data[(h - 1) * w * 4 + 3] < 20 ||
    data[(total - 1) * 4 + 3] < 20;

  const bgMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (hasNativeAlpha) {
      if (data[o + 3] < 16) bgMask[i] = 1;
    } else if (isWhiteBgPixel(data[o], data[o + 1], data[o + 2])) {
      bgMask[i] = 1;
    }
  }

  const targetSeedX = Math.min(
    w - 1,
    Math.max(0, Math.round(((spec.seedX - spec.sx) / (spec.ex - spec.sx)) * w))
  );
  const targetSeedY = Math.min(
    h - 1,
    Math.max(0, Math.round(((spec.seedY - spec.sy) / (spec.ey - spec.sy)) * h))
  );

  let seedIdx = -1;
  outerSeed: for (let r = 0; r <= 72; r += 2) {
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const px = targetSeedX + dx;
        const py = targetSeedY + dy;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const idx = py * w + px;
        if (!bgMask[idx]) {
          seedIdx = idx;
          break outerSeed;
        }
      }
    }
  }

  const inSprite = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  if (seedIdx >= 0) {
    inSprite[seedIdx] = 1;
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
        if (inSprite[nIdx] || bgMask[nIdx]) continue;
        inSprite[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (!inSprite[idx]) {
        data[o + 3] = 0;
        continue;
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
  sharpenSpriteCanvas(out, 0.36);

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

if (typeof window !== 'undefined') {
  ensureSoldierSheetLoaded();
}
