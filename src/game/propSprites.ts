import { sharpenSpriteCanvas } from './spriteSharpen';

export type PropSpriteKey =
  | 'crateIntact'
  | 'crateDamaged'
  | 'oilBarrelIntact'
  | 'oilBarrelDented'
  | 'woodBarrelIntact';

export interface ExtractedPropSprite {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface PropSpriteSheet {
  ready: boolean;
  sprites: Record<PropSpriteKey, ExtractedPropSprite>;
}

export const PROP_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_ud2giaud2giaud2g_0c72016f.jpg';

interface PropCropSpec {
  key: PropSpriteKey;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  seedX: number;
  seedY: number;
}

const PROP_SPECS: PropCropSpec[] = [
  {
    // Row 1 Col 1: Intact comic wooden crate
    key: 'crateIntact',
    sx: 0.005,
    sy: 0.01,
    ex: 0.33,
    ey: 0.30,
    seedX: 0.16,
    seedY: 0.15,
  },
  {
    // Row 1 Col 2: Damaged/cracked wooden crate
    key: 'crateDamaged',
    sx: 0.335,
    sy: 0.01,
    ex: 0.66,
    ey: 0.30,
    seedX: 0.49,
    seedY: 0.15,
  },
  {
    // Row 3 Col 2: Intact rusty red-orange steel oil drum with yellow-black hazard stripe
    key: 'oilBarrelIntact',
    sx: 0.34,
    sy: 0.67,
    ex: 0.65,
    ey: 0.99,
    seedX: 0.50,
    seedY: 0.83,
  },
  {
    // Row 2 Col 2: Dented rusty red-orange steel oil drum
    key: 'oilBarrelDented',
    sx: 0.34,
    sy: 0.34,
    ex: 0.65,
    ey: 0.66,
    seedX: 0.50,
    seedY: 0.50,
  },
  {
    // Row 2 Col 1: Banded wooden barrel
    key: 'woodBarrelIntact',
    sx: 0.01,
    sy: 0.34,
    ex: 0.32,
    ey: 0.66,
    seedX: 0.16,
    seedY: 0.50,
  },
];

let cachedSheet: PropSpriteSheet | null = null;
let loadStarted = false;

export function getPropSpriteSheet(): PropSpriteSheet | null {
  ensurePropSheetLoaded();
  return cachedSheet;
}

function ensurePropSheetLoaded(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const sprites = {} as Record<PropSpriteKey, ExtractedPropSprite>;
      for (const spec of PROP_SPECS) {
        sprites[spec.key] = extractProp(img, spec);
      }
      cachedSheet = { ready: true, sprites };
    } catch {
      cachedSheet = null;
    }
  };
  img.src = PROP_SHEET_URL;
}

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 232 && g > 232 && b > 232 && max - min < 20;
}

function extractProp(
  img: HTMLImageElement,
  spec: PropCropSpec
): ExtractedPropSprite {
  const srcX = Math.floor(spec.sx * img.naturalWidth);
  const srcY = Math.floor(spec.sy * img.naturalHeight);
  const srcW = Math.max(1, Math.floor((spec.ex - spec.sx) * img.naturalWidth));
  const srcH = Math.max(1, Math.floor((spec.ey - spec.sy) * img.naturalHeight));

  const workScale = 0.72;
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

  const targetSeedX = Math.min(
    w - 1,
    Math.max(0, Math.round(((spec.seedX - spec.sx) / (spec.ex - spec.sx)) * w))
  );
  const targetSeedY = Math.min(
    h - 1,
    Math.max(0, Math.round(((spec.seedY - spec.sy) / (spec.ey - spec.sy)) * h))
  );

  let seedIdx = -1;
  outerSeed: for (let r = 0; r <= 60; r += 2) {
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const px = targetSeedX + dx;
        const py = targetSeedY + dy;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const idx = py * w + px;
        if (!whiteMask[idx]) {
          seedIdx = idx;
          break outerSeed;
        }
      }
    }
  }

  const inProp = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  if (seedIdx >= 0) {
    inProp[seedIdx] = 1;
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
        if (inProp[nIdx] || whiteMask[nIdx]) continue;
        inProp[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  // Keep any interior bright specular highlights enclosed inside the prop
  const outside = new Uint8Array(total);
  head = 0;
  tail = 0;
  for (let x = 0; x < w; x++) {
    if (!inProp[x]) {
      outside[x] = 1;
      queue[tail++] = x;
    }
    const bIdx = (h - 1) * w + x;
    if (!inProp[bIdx]) {
      outside[bIdx] = 1;
      queue[tail++] = bIdx;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const lIdx = y * w;
    if (!inProp[lIdx]) {
      outside[lIdx] = 1;
      queue[tail++] = lIdx;
    }
    const rIdx = y * w + (w - 1);
    if (!inProp[rIdx]) {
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
      if (nIdx >= 0 && !outside[nIdx] && !inProp[nIdx]) {
        outside[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  for (let i = 0; i < total; i++) {
    if (!inProp[i] && !outside[i]) {
      inProp[i] = 1;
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
      if (!inProp[idx]) {
        data[o + 3] = 0;
        continue;
      }

      const touchesEmpty =
        (x > 0 && !inProp[idx - 1]) ||
        (x < w - 1 && !inProp[idx + 1]) ||
        (y > 0 && !inProp[idx - w]) ||
        (y < h - 1 && !inProp[idx + w]);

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
  };
}

if (typeof window !== 'undefined') {
  ensurePropSheetLoaded();
}
