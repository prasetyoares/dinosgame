import { sharpenSpriteCanvas } from './spriteSharpen';

export interface ExtractedPose {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export type TriceratopsPoseKey = 'stand' | 'charge' | 'windup' | 'hurt';
export type PteranodonPoseKey = 'hoverUp' | 'hoverDown' | 'swoop' | 'hurt';
export type DilophosaurusPoseKey = 'walk' | 'spit' | 'hurt';
export type TRexPoseKey = 'stand' | 'bite' | 'stomp' | 'roar';

export interface SpriteSheetBundle<K extends string> {
  ready: boolean;
  poses: Record<K, ExtractedPose>;
}

interface PoseCropSpec<K extends string> {
  key: K;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  seedX: number;
  seedY: number;
  anchorX: number;
  anchorY: number;
  flipX?: boolean;
  /** When true, keeps disconnected foreground particles (e.g. flying acid droplets) by removing only border-connected white background */
  keepAllNonWhite?: boolean;
}

export const TRICERATOPS_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_i7ir3ai7ir3ai7ir__1__199ba78a.jpg';
export const PTERANODON_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_izjej2izjej2izje_23b23ba0.jpg';
export const DILOPHOSAURUS_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_b8l937b8l937b8l9_43aba3d5.jpg';
export const TREX_SHEET_URL =
  '/assets/aistudio/Gemini_Generated_Image_hhnjkqhhnjkqhhnj_8cd94e66.jpg';

const TRICERATOPS_SPECS: PoseCropSpec<TriceratopsPoseKey>[] = [
  {
    key: 'stand',
    sx: 0.005,
    sy: 0.09,
    ex: 0.545,
    ey: 0.46,
    seedX: 0.26,
    seedY: 0.27,
    anchorX: 0.5,
    anchorY: 0.96,
    flipX: false,
  },
  {
    key: 'charge',
    sx: 0.495,
    sy: 0.14,
    ex: 0.995,
    ey: 0.46,
    seedX: 0.73,
    seedY: 0.28,
    anchorX: 0.52,
    anchorY: 0.95,
    flipX: false,
  },
  {
    key: 'windup',
    sx: 0.01,
    sy: 0.51,
    ex: 0.525,
    ey: 0.92,
    seedX: 0.27,
    seedY: 0.72,
    anchorX: 0.5,
    anchorY: 0.96,
    flipX: false,
  },
  {
    key: 'hurt',
    sx: 0.535,
    sy: 0.51,
    ex: 0.99,
    ey: 0.92,
    seedX: 0.74,
    seedY: 0.72,
    anchorX: 0.5,
    anchorY: 0.96,
    flipX: true,
  },
];

const PTERANODON_SPECS: PoseCropSpec<PteranodonPoseKey>[] = [
  {
    key: 'hoverUp',
    sx: 0.0,
    sy: 0.08,
    ex: 0.575,
    ey: 0.485,
    seedX: 0.31,
    seedY: 0.30,
    anchorX: 0.52,
    anchorY: 0.72,
    flipX: false,
  },
  {
    key: 'swoop',
    sx: 0.53,
    sy: 0.09,
    ex: 0.995,
    ey: 0.45,
    seedX: 0.74,
    seedY: 0.31,
    anchorX: 0.48,
    anchorY: 0.68,
    flipX: true,
  },
  {
    key: 'hoverDown',
    sx: 0.005,
    sy: 0.54,
    ex: 0.515,
    ey: 0.92,
    seedX: 0.29,
    seedY: 0.72,
    anchorX: 0.52,
    anchorY: 0.72,
    flipX: false,
  },
  {
    key: 'hurt',
    sx: 0.52,
    sy: 0.56,
    ex: 0.99,
    ey: 0.92,
    seedX: 0.74,
    seedY: 0.73,
    anchorX: 0.5,
    anchorY: 0.68,
    flipX: false,
  },
];

const DILOPHOSAURUS_SPECS: PoseCropSpec<DilophosaurusPoseKey>[] = [
  {
    key: 'spit',
    sx: 0.515,
    sy: 0.06,
    ex: 0.998,
    ey: 0.48,
    seedX: 0.72,
    seedY: 0.28,
    anchorX: 0.45,
    anchorY: 0.96,
    flipX: false,
    keepAllNonWhite: true,
  },
  {
    key: 'walk',
    sx: 0.005,
    sy: 0.55,
    ex: 0.545,
    ey: 0.92,
    seedX: 0.30,
    seedY: 0.72,
    anchorX: 0.54,
    anchorY: 0.96,
    flipX: false,
  },
  {
    key: 'hurt',
    sx: 0.555,
    sy: 0.52,
    ex: 0.975,
    ey: 0.92,
    seedX: 0.72,
    seedY: 0.72,
    anchorX: 0.48,
    anchorY: 0.96,
    flipX: true,
  },
];

const TREX_SPECS: PoseCropSpec<TRexPoseKey>[] = [
  {
    key: 'stand',
    sx: 0.01,
    sy: 0.065,
    ex: 0.57,
    ey: 0.49,
    seedX: 0.30,
    seedY: 0.28,
    anchorX: 0.48,
    anchorY: 0.96,
    flipX: false,
  },
  {
    key: 'bite',
    sx: 0.50,
    sy: 0.11,
    ex: 0.99,
    ey: 0.48,
    seedX: 0.76,
    seedY: 0.28,
    anchorX: 0.46,
    anchorY: 0.96,
    flipX: true,
  },
  {
    key: 'stomp',
    sx: 0.01,
    sy: 0.56,
    ex: 0.575,
    ey: 0.935,
    seedX: 0.30,
    seedY: 0.73,
    anchorX: 0.48,
    anchorY: 0.96,
    flipX: false,
  },
  {
    key: 'roar',
    sx: 0.565,
    sy: 0.51,
    ex: 0.99,
    ey: 0.945,
    seedX: 0.73,
    seedY: 0.73,
    anchorX: 0.48,
    anchorY: 0.96,
    flipX: true,
  },
];

let cachedTrike: SpriteSheetBundle<TriceratopsPoseKey> | null = null;
let cachedPtero: SpriteSheetBundle<PteranodonPoseKey> | null = null;
let cachedDilo: SpriteSheetBundle<DilophosaurusPoseKey> | null = null;
let cachedTRex: SpriteSheetBundle<TRexPoseKey> | null = null;
let cachedTRexPortrait: string | null = null;
const trexPortraitListeners = new Set<(url: string) => void>();
let loadStarted = false;

export function getTriceratopsSpriteSheet(): SpriteSheetBundle<TriceratopsPoseKey> | null {
  ensureDinoSheetsLoaded();
  return cachedTrike;
}

export function getPteranodonSpriteSheet(): SpriteSheetBundle<PteranodonPoseKey> | null {
  ensureDinoSheetsLoaded();
  return cachedPtero;
}

export function getDilophosaurusSpriteSheet(): SpriteSheetBundle<DilophosaurusPoseKey> | null {
  ensureDinoSheetsLoaded();
  return cachedDilo;
}

export function getTRexSpriteSheet(): SpriteSheetBundle<TRexPoseKey> | null {
  ensureDinoSheetsLoaded();
  return cachedTRex;
}

export function onTRexPortraitReady(cb: (url: string) => void): () => void {
  if (cachedTRexPortrait) {
    cb(cachedTRexPortrait);
  }
  trexPortraitListeners.add(cb);
  ensureDinoSheetsLoaded();
  return () => {
    trexPortraitListeners.delete(cb);
  };
}

function ensureDinoSheetsLoaded(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  loadSheet(TRICERATOPS_SHEET_URL, TRICERATOPS_SPECS, (bundle) => {
    cachedTrike = bundle;
  });
  loadSheet(PTERANODON_SHEET_URL, PTERANODON_SPECS, (bundle) => {
    cachedPtero = bundle;
  });
  loadSheet(DILOPHOSAURUS_SHEET_URL, DILOPHOSAURUS_SPECS, (bundle) => {
    cachedDilo = bundle;
  });
  loadSheet(TREX_SHEET_URL, TREX_SPECS, (bundle) => {
    cachedTRex = bundle;
    cachedTRexPortrait = buildTRexPortraitUrl(bundle.poses.stand);
    if (cachedTRexPortrait) {
      for (const cb of trexPortraitListeners) {
        cb(cachedTRexPortrait);
      }
    }
  });
}

function buildTRexPortraitUrl(standPose: ExtractedPose): string | null {
  try {
    const size = 128;
    const pc = document.createElement('canvas');
    pc.width = size;
    pc.height = size;
    const pctx = pc.getContext('2d');
    if (!pctx) return null;

    const bg = pctx.createRadialGradient(size * 0.5, size * 0.45, 10, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, '#5e2318');
    bg.addColorStop(0.55, '#2b1310');
    bg.addColorStop(1, '#120908');
    pctx.fillStyle = bg;
    pctx.fillRect(0, 0, size, size);

    // Crop snarling T-Rex head from upper-right of the stand pose
    const cropW = standPose.width * 0.42;
    const cropH = cropW;
    const cropX = standPose.width * 0.58;
    const cropY = 0;

    pctx.drawImage(
      standPose.canvas,
      cropX,
      cropY,
      cropW,
      Math.min(standPose.height, cropH),
      0,
      4,
      size,
      size
    );
    return pc.toDataURL('image/png');
  } catch {
    return null;
  }
}

function loadSheet<K extends string>(
  url: string,
  specs: PoseCropSpec<K>[],
  onReady: (bundle: SpriteSheetBundle<K>) => void
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const poses = {} as Record<K, ExtractedPose>;
      for (const spec of specs) {
        poses[spec.key] = extractCleanPose(img, spec);
      }
      onReady({ ready: true, poses });
    } catch {
      // Fallback cleanly to procedural sprites
    }
  };
  img.src = url;
}

function isWhiteBgPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 232 && g > 232 && b > 232 && max - min < 20;
}

function extractCleanPose<K extends string>(
  img: HTMLImageElement,
  spec: PoseCropSpec<K>
): ExtractedPose {
  const srcX = Math.floor(spec.sx * img.naturalWidth);
  const srcY = Math.floor(spec.sy * img.naturalHeight);
  const srcW = Math.max(1, Math.floor((spec.ex - spec.sx) * img.naturalWidth));
  const srcH = Math.max(1, Math.floor((spec.ey - spec.sy) * img.naturalHeight));

  const workScale = 0.64;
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

  // Locate seed inside target dinosaur torso
  const targetSeedX = Math.min(
    w - 1,
    Math.max(0, Math.round(((spec.seedX - spec.sx) / (spec.ex - spec.sx)) * w))
  );
  const targetSeedY = Math.min(
    h - 1,
    Math.max(0, Math.round(((spec.seedY - spec.sy) / (spec.ey - spec.sy)) * h))
  );

  let seedIdx = -1;
  outerSeed: for (let r = 0; r <= 64; r += 2) {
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

  // Either keep all non-white pixels (for isolated poses with detached spray droplets)
  // or run 8-connected BFS from the torso seed (to drop any adjacent pose entering the crop)
  const inDino = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  if (spec.keepAllNonWhite) {
    for (let i = 0; i < total; i++) {
      if (!whiteMask[i]) inDino[i] = 1;
    }
  } else {
    if (seedIdx >= 0) {
      inDino[seedIdx] = 1;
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
          if (inDino[nIdx] || whiteMask[nIdx]) continue;
          inDino[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }
  }

  // Keep small enclosed speculars/horn highlights (<= 60px), keep limb gaps transparent
  const outside = new Uint8Array(total);
  head = 0;
  tail = 0;
  for (let x = 0; x < w; x++) {
    if (!inDino[x]) {
      outside[x] = 1;
      queue[tail++] = x;
    }
    const bIdx = (h - 1) * w + x;
    if (!inDino[bIdx]) {
      outside[bIdx] = 1;
      queue[tail++] = bIdx;
    }
  }
  for (let y = 1; y < h - 1; y++) {
    const lIdx = y * w;
    if (!inDino[lIdx]) {
      outside[lIdx] = 1;
      queue[tail++] = lIdx;
    }
    const rIdx = y * w + (w - 1);
    if (!inDino[rIdx]) {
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
      if (nIdx >= 0 && !outside[nIdx] && !inDino[nIdx]) {
        outside[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  const holeVisited = new Uint8Array(total);
  const holePixels: number[] = [];
  for (let i = 0; i < total; i++) {
    if (inDino[i] || outside[i] || holeVisited[i]) continue;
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
        if (nIdx >= 0 && !inDino[nIdx] && !outside[nIdx] && !holeVisited[nIdx]) {
          holeVisited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }
    if (holePixels.length <= 60) {
      for (const pIdx of holePixels) {
        inDino[pIdx] = 1;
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
      if (!inDino[idx]) {
        data[o + 3] = 0;
        continue;
      }

      const touchesEmpty =
        (x > 0 && !inDino[idx - 1]) ||
        (x < w - 1 && !inDino[idx + 1]) ||
        (y > 0 && !inDino[idx - w]) ||
        (y < h - 1 && !inDino[idx + w]);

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

  if (spec.flipX) {
    octx.save();
    octx.translate(tightW, 0);
    octx.scale(-1, 1);
    octx.drawImage(work, minX, minY, tightW, tightH, 0, 0, tightW, tightH);
    octx.restore();
  } else {
    octx.drawImage(work, minX, minY, tightW, tightH, 0, 0, tightW, tightH);
  }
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

if (typeof window !== 'undefined') {
  ensureDinoSheetsLoaded();
}
