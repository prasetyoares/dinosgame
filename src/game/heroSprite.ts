import { sharpenSpriteCanvas } from './spriteSharpen';

export type HeroPoseKey = 'idle' | 'punch' | 'run' | 'kick';
export type HeroWeaponPoseKey = 'pistolIdle' | 'pistolFire' | 'pipeCarry' | 'pipeSwing';

export interface ExtractedHeroPose {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Horizontal anchor ratio (0..1) corresponding to character center / standing foot axis */
  anchorX: number;
  /** Vertical anchor ratio (0..1) corresponding to ground sole contact line */
  anchorY: number;
}

export interface HeroSpriteSheet {
  ready: boolean;
  poses: Record<HeroPoseKey, ExtractedHeroPose>;
  weaponPoses: Record<HeroWeaponPoseKey, ExtractedHeroPose> | null;
  portraitDataUrl: string | null;
}

export const HERO_SHEET_URL =
  '/assets/aistudio/link_plan_produksi_app__3__67bfd730.png';

export const HERO_WEAPON_SHEET_URL =
  '/assets/aistudio/link_plan_produksi_app__2__8f6a71d2.png';

interface CropSpec<K extends string = HeroPoseKey> {
  key: K;
  /** Normalized [0..1] crop region on source sheet */
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  /** Normalized [0..1] seed position on source sheet pointing at the hero's red shirt */
  seedX: number;
  seedY: number;
  /** Horizontal anchor override relative to tight extracted bounds (0..1) */
  anchorX: number;
}

const CROP_SPECS: CropSpec<HeroPoseKey>[] = [
  {
    // Top-left: barehanded guard stance
    key: 'idle',
    sx: 0.08,
    sy: 0.05,
    ex: 0.49,
    ey: 0.50,
    seedX: 0.27,
    seedY: 0.21,
    anchorX: 0.48,
  },
  {
    // Top-right: barehanded straight punch
    key: 'punch',
    sx: 0.50,
    sy: 0.05,
    ex: 0.99,
    ey: 0.50,
    seedX: 0.72,
    seedY: 0.21,
    anchorX: 0.41,
  },
  {
    // Bottom-left: dynamic forward run stride
    key: 'run',
    sx: 0.06,
    sy: 0.50,
    ex: 0.51,
    ey: 0.94,
    seedX: 0.31,
    seedY: 0.63,
    anchorX: 0.52,
  },
  {
    // Bottom-right: high side kick
    key: 'kick',
    sx: 0.50,
    sy: 0.50,
    ex: 0.99,
    ey: 0.95,
    seedX: 0.65,
    seedY: 0.65,
    anchorX: 0.37,
  },
];

const WEAPON_CROP_SPECS: CropSpec<HeroWeaponPoseKey>[] = [
  {
    // Top-left: standing ready holding pistol
    key: 'pistolIdle',
    sx: 0.08,
    sy: 0.05,
    ex: 0.48,
    ey: 0.50,
    seedX: 0.25,
    seedY: 0.20,
    anchorX: 0.48,
  },
  {
    // Top-right: aiming & firing pistol two-handed forward
    key: 'pistolFire',
    sx: 0.48,
    sy: 0.05,
    ex: 0.98,
    ey: 0.50,
    seedX: 0.71,
    seedY: 0.21,
    anchorX: 0.41,
  },
  {
    // Bottom-left: running stride carrying iron pipe across chest
    key: 'pipeCarry',
    sx: 0.05,
    sy: 0.49,
    ex: 0.55,
    ey: 0.92,
    seedX: 0.31,
    seedY: 0.62,
    anchorX: 0.49,
  },
  {
    // Bottom-right: two-handed iron pipe swing / combat stance
    key: 'pipeSwing',
    sx: 0.48,
    sy: 0.50,
    ex: 0.99,
    ey: 0.92,
    seedX: 0.67,
    seedY: 0.65,
    anchorX: 0.41,
  },
];

let cachedSheet: HeroSpriteSheet | null = null;
let cachedWeaponPoses: Record<HeroWeaponPoseKey, ExtractedHeroPose> | null = null;
let loadStarted = false;
const portraitListeners = new Set<(url: string) => void>();

export function onHeroPortraitReady(cb: (url: string) => void): () => void {
  if (cachedSheet?.portraitDataUrl) {
    cb(cachedSheet.portraitDataUrl);
  }
  portraitListeners.add(cb);
  ensureHeroSheetLoaded();
  return () => {
    portraitListeners.delete(cb);
  };
}

export function getHeroSpriteSheet(): HeroSpriteSheet | null {
  ensureHeroSheetLoaded();
  return cachedSheet;
}

function ensureHeroSheetLoaded(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      cachedSheet = buildHeroSpriteSheet(img);
      if (cachedWeaponPoses) {
        cachedSheet.weaponPoses = cachedWeaponPoses;
      }
      if (cachedSheet.portraitDataUrl) {
        for (const cb of portraitListeners) {
          cb(cachedSheet.portraitDataUrl);
        }
      }
    } catch {
      cachedSheet = null;
    }
  };
  img.src = HERO_SHEET_URL;

  const weaponImg = new Image();
  weaponImg.crossOrigin = 'anonymous';
  weaponImg.onload = () => {
    try {
      const poses = {} as Record<HeroWeaponPoseKey, ExtractedHeroPose>;
      for (const spec of WEAPON_CROP_SPECS) {
        poses[spec.key] = extractPose(weaponImg, spec);
      }
      cachedWeaponPoses = poses;
      if (cachedSheet) {
        cachedSheet.weaponPoses = poses;
      }
    } catch {
      cachedWeaponPoses = null;
    }
  };
  weaponImg.src = HERO_WEAPON_SHEET_URL;
}

function isWhiteMarginPixel(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 230 && g > 230 && b > 230 && max - min < 20;
}

function isRedShirtPixel(r: number, g: number, b: number): boolean {
  return r > 130 && r - g > 45 && r - b > 45;
}

function extractPose<K extends string>(
  img: HTMLImageElement,
  spec: CropSpec<K>
): ExtractedHeroPose {
  const srcX = Math.floor(spec.sx * img.naturalWidth);
  const srcY = Math.floor(spec.sy * img.naturalHeight);
  const srcW = Math.max(1, Math.floor((spec.ex - spec.sx) * img.naturalWidth));
  const srcH = Math.max(1, Math.floor((spec.ey - spec.sy) * img.naturalHeight));

  // Extract at full native resolution (up to ~750px) to preserve razor-sharp PNG detail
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

  // Detect whether this PNG already has a native transparent background
  const hasNativeAlpha =
    data[3] < 20 ||
    data[(w - 1) * 4 + 3] < 20 ||
    data[(h - 1) * w * 4 + 3] < 20 ||
    data[(total - 1) * 4 + 3] < 20;

  // 1. Classify background pixels (native alpha channel for transparent PNGs, white fallback otherwise)
  const bgMask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    if (hasNativeAlpha) {
      if (data[o + 3] < 16) bgMask[i] = 1;
    } else if (isWhiteMarginPixel(data[o], data[o + 1], data[o + 2])) {
      bgMask[i] = 1;
    }
  }

  // 2. Locate seed pixel inside the hero's red shirt near (spec.seedX, spec.seedY)
  const targetSeedX = Math.min(
    w - 1,
    Math.max(0, Math.round(((spec.seedX - spec.sx) / (spec.ex - spec.sx)) * w))
  );
  const targetSeedY = Math.min(
    h - 1,
    Math.max(0, Math.round(((spec.seedY - spec.sy) / (spec.ey - spec.sy)) * h))
  );

  let seedIdx = -1;
  const searchRadius = Math.round(56 * workScale);
  outerRed: for (let r = 0; r <= searchRadius; r += 2) {
    for (let dy = -r; dy <= r; dy += 2) {
      for (let dx = -r; dx <= r; dx += 2) {
        const px = targetSeedX + dx;
        const py = targetSeedY + dy;
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const idx = py * w + px;
        if (bgMask[idx]) continue;
        const o = idx * 4;
        if (isRedShirtPixel(data[o], data[o + 1], data[o + 2])) {
          seedIdx = idx;
          break outerRed;
        }
      }
    }
  }

  if (seedIdx === -1) {
    outerAny: for (let r = 0; r <= 80; r += 2) {
      for (let dy = -r; dy <= r; dy += 2) {
        for (let dx = -r; dx <= r; dx += 2) {
          const px = targetSeedX + dx;
          const py = targetSeedY + dy;
          if (px < 0 || px >= w || py < 0 || py >= h) continue;
          const idx = py * w + px;
          if (!bgMask[idx]) {
            seedIdx = idx;
            break outerAny;
          }
        }
      }
    }
  }

  // 3. 8-connected BFS flood fill through foreground pixels to isolate ONLY this hero + weapon
  const inHero = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  if (seedIdx >= 0) {
    inHero[seedIdx] = 1;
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
        if (inHero[nIdx] || bgMask[nIdx]) continue;
        inHero[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  // For opaque white-background sheets only, preserve tiny enclosed speculars/eye-whites
  if (!hasNativeAlpha) {
    const outside = new Uint8Array(total);
    head = 0;
    tail = 0;
    for (let x = 0; x < w; x++) {
      if (!inHero[x]) {
        outside[x] = 1;
        queue[tail++] = x;
      }
      const bIdx = (h - 1) * w + x;
      if (!inHero[bIdx]) {
        outside[bIdx] = 1;
        queue[tail++] = bIdx;
      }
    }
    for (let y = 1; y < h - 1; y++) {
      const lIdx = y * w;
      if (!inHero[lIdx]) {
        outside[lIdx] = 1;
        queue[tail++] = lIdx;
      }
      const rIdx = y * w + (w - 1);
      if (!inHero[rIdx]) {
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
        if (nIdx >= 0 && !outside[nIdx] && !inHero[nIdx]) {
          outside[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }

    const holeVisited = new Uint8Array(total);
    const holePixels: number[] = [];
    for (let i = 0; i < total; i++) {
      if (inHero[i] || outside[i] || holeVisited[i]) continue;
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
          if (nIdx >= 0 && !inHero[nIdx] && !outside[nIdx] && !holeVisited[nIdx]) {
            holeVisited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }
      if (holePixels.length <= 65) {
        for (const pIdx of holePixels) {
          inHero[pIdx] = 1;
        }
      }
    }
  }

  // 4. Apply mask (preserving native PNG anti-aliased edges cleanly!) & find tight bbox
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      if (!inHero[idx]) {
        data[o + 3] = 0;
        continue;
      }

      if (!hasNativeAlpha) {
        const touchesEmpty =
          (x > 0 && !inHero[idx - 1]) ||
          (x < w - 1 && !inHero[idx + 1]) ||
          (y > 0 && !inHero[idx - w]) ||
          (y < h - 1 && !inHero[idx + w]);

        if (touchesEmpty) {
          const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
          if (lum > 185) {
            data[o + 3] = Math.round(Math.max(0, ((235 - lum) / 50) * 180));
          }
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
  sharpenSpriteCanvas(out, 0.36);

  // Matching pure-white hit-flash silhouette canvas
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
    anchorY: 0.975,
  };
}

function buildPortraitDataUrl(idlePose: ExtractedHeroPose): string | null {
  try {
    const size = 128;
    const pc = document.createElement('canvas');
    pc.width = size;
    pc.height = size;
    const pctx = pc.getContext('2d');
    if (!pctx) return null;

    // 90s Arcade steel/sunset backdrop behind hero bust
    const bg = pctx.createRadialGradient(
      size * 0.5,
      size * 0.42,
      10,
      size * 0.5,
      size * 0.5,
      size * 0.72
    );
    bg.addColorStop(0, '#5a3228');
    bg.addColorStop(0.55, '#2b1c19');
    bg.addColorStop(1, '#140f0e');
    pctx.fillStyle = bg;
    pctx.fillRect(0, 0, size, size);

    // Crop upper bust (head + red collar) cleanly from the transparent idle pose
    const cropW = idlePose.width * 0.62;
    const cropH = cropW;
    const cropX = idlePose.width * 0.22;
    const cropY = 0;

    pctx.imageSmoothingEnabled = true;
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(
      idlePose.canvas,
      cropX,
      cropY,
      cropW,
      Math.min(idlePose.height, cropH),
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

function buildHeroSpriteSheet(img: HTMLImageElement): HeroSpriteSheet {
  const poses = {} as Record<HeroPoseKey, ExtractedHeroPose>;
  for (const spec of CROP_SPECS) {
    poses[spec.key] = extractPose(img, spec);
  }
  const portraitDataUrl = buildPortraitDataUrl(poses.idle);
  return {
    ready: true,
    poses,
    weaponPoses: cachedWeaponPoses,
    portraitDataUrl,
  };
}

if (typeof window !== 'undefined') {
  ensureHeroSheetLoaded();
}
