import {
  ROAD_MIN_Y,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  type SceneryProp,
} from './types';

const BACKDROP_IMAGE_URL =
  '/assets/aistudio/Gemini_Generated_Image_2427ze2427ze2427_180b784f.jpg';

const LAB_BACKDROP_IMAGE_URL =
  '/assets/aistudio/Gemini_Generated_Image_yz5jycyz5jycyz5j_c2d0d582.jpg';

// Full-height 1:1 framing of the 2752x1536 illustrations
// with zero contrast washing or haze so every detail pops cleanly.
const TILE_FULL_WIDTH = 968;
const SEAM_BLEND_WIDTH = 52;
const TILE_STRIDE = TILE_FULL_WIDTH - SEAM_BLEND_WIDTH; // 916px seamless repeating period
const CACHE_SCALE = 2; // 2x supersampled offscreen tile for razor-sharp comic ink lines

interface BackdropCache {
  status: 'loading' | 'ready' | 'error';
  tileCanvas: HTMLCanvasElement | null;
}

const backdropCache: BackdropCache = {
  status: 'loading',
  tileCanvas: null,
};

const labBackdropCache: BackdropCache = {
  status: 'loading',
  tileCanvas: null,
};

/**
 * Copies a clean texture region from `img` onto `targetCtx` with smooth 4-edge
 * alpha feathering so static sample props in the reference artwork vanish seamlessly
 * into the surrounding comic dirt trail and tire tracks.
 */
function applyFeatheredDirtPatch(
  targetCtx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  srcNormX: number,
  srcNormY: number,
  dstNormX: number,
  dstNormY: number,
  normW: number,
  normH: number,
  fullW: number,
  fullH: number,
  featherPx: number,
  flipX: boolean
): void {
  const srcW = img.naturalWidth || 2752;
  const srcH = img.naturalHeight || 1536;

  const sx = Math.round(srcNormX * srcW);
  const sy = Math.round(srcNormY * srcH);
  const sw = Math.round(normW * srcW);
  const sh = Math.round(normH * srcH);

  const dx = Math.round(dstNormX * fullW);
  const dy = Math.round(dstNormY * fullH);
  const dw = Math.round(normW * fullW);
  const dh = Math.round(normH * fullH);

  const patch = document.createElement('canvas');
  patch.width = dw;
  patch.height = dh;
  const pCtx = patch.getContext('2d');
  if (!pCtx) return;

  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'high';
  pCtx.save();
  if (flipX) {
    pCtx.translate(dw, 0);
    pCtx.scale(-1, 1);
  }
  pCtx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  pCtx.restore();

  // Smoothly feather all 4 edges using destination-out gradients
  const f = Math.min(featherPx, Math.floor(dw * 0.28), Math.floor(dh * 0.28));
  pCtx.globalCompositeOperation = 'destination-out';

  // Left edge
  const leftGrad = pCtx.createLinearGradient(0, 0, f, 0);
  leftGrad.addColorStop(0, 'rgba(0,0,0,1)');
  leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pCtx.fillStyle = leftGrad;
  pCtx.fillRect(0, 0, f, dh);

  // Right edge
  const rightGrad = pCtx.createLinearGradient(dw - f, 0, dw, 0);
  rightGrad.addColorStop(0, 'rgba(0,0,0,0)');
  rightGrad.addColorStop(1, 'rgba(0,0,0,1)');
  pCtx.fillStyle = rightGrad;
  pCtx.fillRect(dw - f, 0, f, dh);

  // Top edge
  const topGrad = pCtx.createLinearGradient(0, 0, 0, f);
  topGrad.addColorStop(0, 'rgba(0,0,0,1)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  pCtx.fillStyle = topGrad;
  pCtx.fillRect(0, 0, dw, f);

  // Bottom edge
  const bottomGrad = pCtx.createLinearGradient(0, dh - f, 0, dh);
  bottomGrad.addColorStop(0, 'rgba(0,0,0,0)');
  bottomGrad.addColorStop(1, 'rgba(0,0,0,1)');
  pCtx.fillStyle = bottomGrad;
  pCtx.fillRect(0, dh - f, dw, f);

  targetCtx.drawImage(patch, dx, dy);
}

/**
 * Draws a crisp 90s comic-book industrial warning beacon fixture mounted on top
 * of a rusted containment fence post (matching the artwork's ink style).
 */
function drawFenceBeaconFixture(
  ctx: CanvasRenderingContext2D,
  cx: number,
  postTopY: number,
  scale: number,
  color: 'red' | 'amber',
  withSpotlight: boolean
): void {
  ctx.save();
  ctx.translate(cx * scale, postTopY * scale);
  ctx.scale(scale, scale);

  // Optional tilted paddock floodlight arm beside the beacon
  if (withSpotlight) {
    ctx.strokeStyle = '#120e0b';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-4, 5);
    ctx.quadraticCurveTo(-18, -8, -28, -5);
    ctx.stroke();
    ctx.strokeStyle = '#6c635a';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.save();
    ctx.translate(-30, -4);
    ctx.rotate(0.42);
    ctx.fillStyle = '#4e4841';
    ctx.strokeStyle = '#110d0a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -5, 22, 10, 2);
    ctx.fill();
    ctx.stroke();
    // Glass lens face
    ctx.fillStyle = '#d7ccb2';
    ctx.fillRect(-10, 2, 18, 3);
    ctx.restore();
  }

  // Dark steel mounting collar on top of the I-beam fence post
  ctx.fillStyle = '#49433d';
  ctx.strokeStyle = '#110d0a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-9, -4, 18, 7, 1.5);
  ctx.fill();
  ctx.stroke();

  // Ribbed industrial warning beacon glass dome
  const domeGrad = ctx.createLinearGradient(-7, -21, 7, -4);
  if (color === 'red') {
    domeGrad.addColorStop(0, '#ff7342');
    domeGrad.addColorStop(0.45, '#d92d1c');
    domeGrad.addColorStop(1, '#6f140d');
  } else {
    domeGrad.addColorStop(0, '#ffe169');
    domeGrad.addColorStop(0.45, '#e58518');
    domeGrad.addColorStop(1, '#7c3c0a');
  }
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.moveTo(-7, -4);
  ctx.lineTo(-6, -15);
  ctx.quadraticCurveTo(0, -24, 6, -15);
  ctx.lineTo(7, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Protective dark wire cage ribs over the beacon dome
  ctx.strokeStyle = '#1d1713';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo(6, -9);
  ctx.moveTo(-5.5, -14);
  ctx.lineTo(5.5, -14);
  ctx.stroke();

  // Bright comic specular highlight on dome
  ctx.fillStyle = 'rgba(255, 248, 220, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-2.3, -14, 1.6, 3.8, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function buildSeamlessBackdropTile(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || 2752;
  const srcH = img.naturalHeight || 1536;

  const fullW = TILE_FULL_WIDTH * CACHE_SCALE;
  const strideW = TILE_STRIDE * CACHE_SCALE;
  const blendW = SEAM_BLEND_WIDTH * CACHE_SCALE;
  const tileH = VIRTUAL_HEIGHT * CACHE_SCALE;

  // Step 1: Render full reference illustration at 100% original crisp color & contrast
  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = fullW;
  rawCanvas.height = tileH;
  const rawCtx = rawCanvas.getContext('2d');
  if (!rawCtx) return rawCanvas;

  rawCtx.imageSmoothingEnabled = true;
  rawCtx.imageSmoothingQuality = 'high';
  rawCtx.drawImage(img, 0, 0, srcW, srcH, 0, 0, fullW, tileH);

  // Step 2: Cleanly patch out the static demo fighter and static demo wooden crate
  // from the reference mockup using matching dirt & tire-track strips right beside them
  // so only the real playable hero, dinosaurs, and breakable crates occupy the road.
  applyFeatheredDirtPatch(
    rawCtx,
    img,
    0.421, // clean breach dirt + tire tracks right next to fighter
    0.57,
    0.322, // covers fighter + ground shadow (0.333..0.414)
    0.57,
    0.102,
    0.248,
    fullW,
    tileH,
    18 * CACHE_SCALE,
    false
  );
  applyFeatheredDirtPatch(
    rawCtx,
    img,
    0.422, // flipped clean dirt + tire tracks so pebbles don't repeat identically
    0.598,
    0.517, // covers static wooden crate + shadow (0.528..0.603)
    0.598,
    0.098,
    0.152,
    fullW,
    tileH,
    16 * CACHE_SCALE,
    true
  );

  // Step 3: Mount comic-inked blinking siren beacons onto the containment fence posts
  // Left breach post (x ≈ 24.0%), Right breach post (x ≈ 51.5%), KEEP OUT post (x ≈ 68.7%)
  drawFenceBeaconFixture(rawCtx, 232, 121, CACHE_SCALE, 'amber', false);
  drawFenceBeaconFixture(rawCtx, 499, 121, CACHE_SCALE, 'red', true);
  drawFenceBeaconFixture(rawCtx, 665, 121, CACHE_SCALE, 'amber', false);

  // Step 4: Assemble seamless horizontal tile of width `strideW`
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = strideW;
  tileCanvas.height = tileH;
  const tCtx = tileCanvas.getContext('2d');
  if (!tCtx) return rawCanvas;

  tCtx.drawImage(rawCanvas, 0, 0, strideW, tileH, 0, 0, strideW, tileH);

  // Step 5: Smooth horizontal cross-fade of right overflow [strideW..fullW] onto left [0..blendW]
  // keeping all signage ("DANGER - HIGH VOLTAGE", "KEEP OUT") 100% readable (no mirroring).
  const seamStrip = document.createElement('canvas');
  seamStrip.width = blendW;
  seamStrip.height = tileH;
  const sCtx = seamStrip.getContext('2d');
  if (sCtx) {
    sCtx.drawImage(rawCanvas, strideW, 0, blendW, tileH, 0, 0, blendW, tileH);
    sCtx.globalCompositeOperation = 'destination-in';
    const maskGrad = sCtx.createLinearGradient(0, 0, blendW, 0);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.55, 'rgba(0,0,0,0.65)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = maskGrad;
    sCtx.fillRect(0, 0, blendW, tileH);
    tCtx.drawImage(seamStrip, 0, 0);
  }

  return tileCanvas;
}

function buildSeamlessLabTile(img: HTMLImageElement): HTMLCanvasElement {
  const srcW = img.naturalWidth || 2752;
  const srcH = img.naturalHeight || 1536;

  const fullW = TILE_FULL_WIDTH * CACHE_SCALE;
  const strideW = TILE_STRIDE * CACHE_SCALE;
  const blendW = SEAM_BLEND_WIDTH * CACHE_SCALE;
  const tileH = VIRTUAL_HEIGHT * CACHE_SCALE;

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = fullW;
  rawCanvas.height = tileH;
  const rawCtx = rawCanvas.getContext('2d');
  if (!rawCtx) return rawCanvas;

  rawCtx.imageSmoothingEnabled = true;
  rawCtx.imageSmoothingQuality = 'high';
  rawCtx.drawImage(img, 0, 0, srcW, srcH, 0, 0, fullW, tileH);

  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = strideW;
  tileCanvas.height = tileH;
  const tCtx = tileCanvas.getContext('2d');
  if (!tCtx) return rawCanvas;

  tCtx.drawImage(rawCanvas, 0, 0, strideW, tileH, 0, 0, strideW, tileH);

  // Smooth horizontal cross-fade of right overflow onto left edge for seamless corridor scrolling
  const seamStrip = document.createElement('canvas');
  seamStrip.width = blendW;
  seamStrip.height = tileH;
  const sCtx = seamStrip.getContext('2d');
  if (sCtx) {
    sCtx.drawImage(rawCanvas, strideW, 0, blendW, tileH, 0, 0, blendW, tileH);
    sCtx.globalCompositeOperation = 'destination-in';
    const maskGrad = sCtx.createLinearGradient(0, 0, blendW, 0);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.55, 'rgba(0,0,0,0.65)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = maskGrad;
    sCtx.fillRect(0, 0, blendW, tileH);
    tCtx.drawImage(seamStrip, 0, 0);
  }

  return tileCanvas;
}

function initBackdropLoader(): void {
  if (typeof window === 'undefined') return;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      backdropCache.tileCanvas = buildSeamlessBackdropTile(img);
      backdropCache.status = 'ready';
    } catch {
      backdropCache.status = 'error';
    }
  };
  img.onerror = () => {
    backdropCache.status = 'error';
  };
  img.src = BACKDROP_IMAGE_URL;

  const labImg = new Image();
  labImg.crossOrigin = 'anonymous';
  labImg.onload = () => {
    try {
      labBackdropCache.tileCanvas = buildSeamlessLabTile(labImg);
      labBackdropCache.status = 'ready';
    } catch {
      labBackdropCache.status = 'error';
    }
  };
  labImg.onerror = () => {
    labBackdropCache.status = 'error';
  };
  labImg.src = LAB_BACKDROP_IMAGE_URL;
}

initBackdropLoader();

/**
 * Renders either Stage 1 (Volcanic Jungle & Broken Electric Fence) or
 * Stage 2 (Abandoned Bio-Lab with animated moving dino vapor, bubbles, and steam).
 */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number,
  _scenery: SceneryProp[],
  stage: 1 | 2 = 1
): void {
  if (stage === 2) {
    drawLabBackground(ctx, cameraX, time);
    return;
  }

  if (backdropCache.status === 'ready' && backdropCache.tileCanvas) {
    const firstTile = Math.floor(cameraX / TILE_STRIDE) - 1;
    const lastTile = Math.ceil((cameraX + VIRTUAL_WIDTH) / TILE_STRIDE) + 1;

    // 1. Tile the crisp, full-contrast illustrated backdrop 1:1 with the dirt road
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let idx = firstTile; idx <= lastTile; idx++) {
      const tileX = Math.round(idx * TILE_STRIDE - cameraX);
      if (tileX + TILE_STRIDE < -2 || tileX > VIRTUAL_WIDTH + 2) continue;
      ctx.drawImage(
        backdropCache.tileCanvas,
        0,
        0,
        backdropCache.tileCanvas.width,
        backdropCache.tileCanvas.height,
        tileX,
        0,
        TILE_STRIDE + 1,
        VIRTUAL_HEIGHT
      );
    }
    ctx.restore();

    // 2. Live 60fps atmospheric effects locked to each tile's volcano, beacons & wires
    for (let idx = firstTile; idx <= lastTile; idx++) {
      const tileX = idx * TILE_STRIDE - cameraX;
      if (tileX + TILE_STRIDE < -120 || tileX > VIRTUAL_WIDTH + 120) continue;
      drawTileAtmosphere(ctx, tileX, idx, time);
    }
  } else {
    drawFallbackJungleBackdrop(ctx, cameraX, time);
  }

  // 3. Subtle drifting sunlit jungle motes
  drawJungleDustMotes(ctx, cameraX, time);
}

function drawLabBackground(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number
): void {
  if (labBackdropCache.status === 'ready' && labBackdropCache.tileCanvas) {
    const firstTile = Math.floor(cameraX / TILE_STRIDE) - 1;
    const lastTile = Math.ceil((cameraX + VIRTUAL_WIDTH) / TILE_STRIDE) + 1;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (let idx = firstTile; idx <= lastTile; idx++) {
      const tileX = Math.round(idx * TILE_STRIDE - cameraX);
      if (tileX + TILE_STRIDE < -2 || tileX > VIRTUAL_WIDTH + 2) continue;
      ctx.drawImage(
        labBackdropCache.tileCanvas,
        0,
        0,
        labBackdropCache.tileCanvas.width,
        labBackdropCache.tileCanvas.height,
        tileX,
        0,
        TILE_STRIDE + 1,
        VIRTUAL_HEIGHT
      );
    }
    ctx.restore();

    // Live 60fps laboratory bio-vapor, moving dino smoke, rising bubbles, pipe steam & LEDs
    for (let idx = firstTile; idx <= lastTile; idx++) {
      const tileX = idx * TILE_STRIDE - cameraX;
      if (tileX + TILE_STRIDE < -140 || tileX > VIRTUAL_WIDTH + 140) continue;
      drawLabTileAtmosphere(ctx, tileX, idx, time);
    }
  } else {
    drawFallbackLabBackdrop(ctx, cameraX, time);
  }

  // Floating bioluminescent lab spores & misty air motes drifting across the corridor
  drawLabBioMotes(ctx, cameraX, time);
}

function drawLabTileAtmosphere(
  ctx: CanvasRenderingContext2D,
  tileX: number,
  tileIdx: number,
  time: number
): void {
  // Exact landmark positions inside the 968x540 abandoned laboratory illustration:
  const mainTankX = tileX + 615; // Main glowing dino incubation tank center (0.635 * 968)
  const mainTankTop = 172;
  const mainTankBottom = 310;
  const leftTankX = tileX + 528;
  const brokenTank1X = tileX + 728;
  const brokenTank2X = tileX + 814;
  const keypadX = tileX + 680;
  const keypadY = 244;
  const consoleX = tileX + 634;
  const consoleY = 328;
  const pipeLeakX = tileX + 454;
  const pipeLeakY = 242;

  // --- A. Golden Sunlight Shafts Streaming Through Collapsed Jungle Ceiling ---
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sunPulse = 0.78 + 0.22 * Math.sin(time * 0.9 + tileIdx * 1.1);
  const shaftGrad = ctx.createLinearGradient(
    tileX + 260,
    0,
    tileX + 365,
    315
  );
  shaftGrad.addColorStop(0, `rgba(255, 244, 185, ${0.14 * sunPulse})`);
  shaftGrad.addColorStop(0.6, `rgba(210, 238, 175, ${0.07 * sunPulse})`);
  shaftGrad.addColorStop(1, 'rgba(180, 235, 195, 0)');
  ctx.fillStyle = shaftGrad;
  ctx.beginPath();
  ctx.moveTo(tileX + 195, 0);
  ctx.lineTo(tileX + 335, 0);
  ctx.lineTo(tileX + 430, 320);
  ctx.lineTo(tileX + 255, 320);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- B. Bioluminescent Dino Incubation Tank Pulse & Moving Swirling Dino Vapor ---
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const tankPulse = 0.7 + 0.3 * Math.sin(time * 2.4 + tileIdx * 1.3);
  const tankGlow = ctx.createRadialGradient(
    mainTankX,
    244,
    12,
    mainTankX,
    244,
    92
  );
  tankGlow.addColorStop(0, `rgba(92, 255, 214, ${0.26 * tankPulse})`);
  tankGlow.addColorStop(0.5, `rgba(38, 214, 168, ${0.14 * tankPulse})`);
  tankGlow.addColorStop(1, 'rgba(16, 160, 130, 0)');
  ctx.fillStyle = tankGlow;
  ctx.beginPath();
  ctx.arc(mainTankX, 244, 92, 0, Math.PI * 2);
  ctx.fill();

  // Rising glowing oxygen bubbles inside main dino tank & left tank
  for (let i = 0; i < 10; i++) {
    const t = (time * (0.28 + (i % 3) * 0.08) + i * 0.11 + tileIdx * 0.19) % 1;
    const bx =
      mainTankX -
      30 +
      ((i * 19) % 60) +
      Math.sin(time * 3.1 + i * 1.7) * 5;
    const by = mainTankBottom - t * (mainTankBottom - mainTankTop);
    const br = 1.6 + (i % 3) * 1.1;
    const alpha = Math.sin(t * Math.PI) * 0.65;
    ctx.strokeStyle = `rgba(195, 255, 242, ${alpha})`;
    ctx.fillStyle = `rgba(130, 255, 224, ${alpha * 0.4})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.22 + i * 0.25 + tileIdx * 0.31) % 1;
    const bx = leftTankX - 10 + ((i * 9) % 22) + Math.sin(time * 2.5 + i) * 3;
    const by = 298 - t * 104;
    ctx.fillStyle = `rgba(145, 245, 220, ${Math.sin(t * Math.PI) * 0.4})`;
    ctx.beginPath();
    ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // --- C. Moving Swirling Dino Bio-Smoke / Cryo Vapor ("Asap Dino Bergerak") ---
  // Animated emerald-cyan vapor clouds drifting around the dino tank, pouring from
  // the cracked specimen tubes, and curling gently across the laboratory corridor!
  ctx.save();
  const vaporEmitters: Array<{ x: number; y: number; spreadX: number; rise: number; tint: string }> = [
    { x: mainTankX, y: 278, spreadX: 46, rise: 112, tint: '104, 255, 208' },
    { x: brokenTank1X, y: 292, spreadX: 62, rise: 108, tint: '132, 245, 226' },
    { x: brokenTank2X, y: 312, spreadX: 74, rise: 96, tint: '115, 238, 225' },
  ];

  for (let eIdx = 0; eIdx < vaporEmitters.length; eIdx++) {
    const em = vaporEmitters[eIdx];
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.17 + i * 0.166 + eIdx * 0.23 + tileIdx * 0.13) % 1;
      const sway = Math.sin(time * 1.4 + i * 1.9 + eIdx) * 18;
      const driftX = -t * em.spreadX + sway;
      const px = em.x + driftX;
      const py = em.y - t * em.rise;
      const rx = 20 + t * 34;
      const ry = 12 + t * 20;
      const alpha = Math.sin(t * Math.PI) * 0.22;

      const puffGrad = ctx.createRadialGradient(px, py, 2, px, py, rx);
      puffGrad.addColorStop(0, `rgba(${em.tint}, ${alpha})`);
      puffGrad.addColorStop(0.55, `rgba(${em.tint}, ${alpha * 0.45})`);
      puffGrad.addColorStop(1, `rgba(${em.tint}, 0)`);
      ctx.fillStyle = puffGrad;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, Math.sin(time + i) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Low-lying creeping cryo dino mist gliding across the glowing lab floor puddles
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.13 + i * 0.2 + tileIdx * 0.17) % 1;
    const mx = tileX + 860 - t * 260;
    const my = 352 + Math.sin(time * 1.2 + i * 2.1) * 10 + (i % 2) * 14;
    const mr = 42 + Math.sin(t * Math.PI) * 28;
    const alpha = Math.sin(t * Math.PI) * 0.16;
    const mistGrad = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
    mistGrad.addColorStop(0, `rgba(148, 250, 228, ${alpha})`);
    mistGrad.addColorStop(0.6, `rgba(105, 220, 205, ${alpha * 0.45})`);
    mistGrad.addColorStop(1, 'rgba(90, 200, 190, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(mx, my, mr * 1.45, mr * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hissing white-cyan steam jet puffing intermittently from the rusted pipe joint
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.42 + i * 0.25 + tileIdx * 0.19) % 1;
    const sx = pipeLeakX - t * 34 + Math.sin(time * 3 + i) * 4;
    const sy = pipeLeakY - t * 36;
    const sr = 6 + t * 18;
    const alpha = Math.sin(t * Math.PI) * 0.24;
    ctx.fillStyle = `rgba(218, 245, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // --- D. Blinking Lab Keypad, Tank Monitor & Flickering Broken CRT Terminals ---
  drawBlinkingBeaconGlow(
    ctx,
    keypadX,
    keypadY,
    time * 4.6 + tileIdx * 1.5,
    'red',
    18
  );

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const screenPulse = 0.65 + 0.35 * Math.sin(time * 3.8 + tileIdx);
  const consoleGlow = ctx.createRadialGradient(consoleX, consoleY, 2, consoleX, consoleY, 26);
  consoleGlow.addColorStop(0, `rgba(110, 255, 190, ${0.55 * screenPulse})`);
  consoleGlow.addColorStop(1, 'rgba(40, 200, 140, 0)');
  ctx.fillStyle = consoleGlow;
  ctx.beginPath();
  ctx.arc(consoleX, consoleY, 26, 0, Math.PI * 2);
  ctx.fill();

  // Subtle flickering CRT monitors on left desk
  const crtFlicker = Math.sin(time * 17 + tileIdx * 2.3) * Math.sin(time * 5.1);
  if (crtFlicker > -0.15) {
    const ca = 0.18 + Math.max(0, crtFlicker) * 0.16;
    ctx.fillStyle = `rgba(120, 238, 218, ${ca})`;
    ctx.beginPath();
    ctx.arc(tileX + 290, 298, 16, 0, Math.PI * 2);
    ctx.arc(tileX + 362, 304, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLabBioMotes(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number
): void {
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const worldX = (i * 179 + time * (11 + (i % 3) * 4)) % (VIRTUAL_WIDTH + 80);
    const sx =
      (((worldX - cameraX * 0.32) % (VIRTUAL_WIDTH + 80)) + VIRTUAL_WIDTH + 80) %
        (VIRTUAL_WIDTH + 80) -
      40;
    const sy = 90 + ((i * 63) % 340) + Math.sin(time * 1.4 + i * 1.7) * 12;
    const alpha = 0.18 + 0.16 * Math.sin(time * 2.6 + i);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(126, 255, 220, ${alpha})`
        : `rgba(225, 248, 196, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFallbackLabBackdrop(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number
): void {
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 325);
  wallGrad.addColorStop(0, '#2a3533');
  wallGrad.addColorStop(0.55, '#46544f');
  wallGrad.addColorStop(1, '#313d3a');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, 325);

  const tankX = 615 - ((cameraX * 0.4) % 960);
  ctx.fillStyle = '#2dd4bf';
  ctx.globalAlpha = 0.45 + 0.15 * Math.sin(time * 2.4);
  ctx.fillRect(tankX - 42, 165, 84, 145);
  ctx.globalAlpha = 1;

  const floorGrad = ctx.createLinearGradient(0, 325, 0, VIRTUAL_HEIGHT);
  floorGrad.addColorStop(0, '#7e867c');
  floorGrad.addColorStop(0.55, '#9ea59a');
  floorGrad.addColorStop(1, '#687066');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 325, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 325);
}

function drawTileAtmosphere(
  ctx: CanvasRenderingContext2D,
  tileX: number,
  tileIdx: number,
  time: number
): void {
  // Exact landmark coordinates in the 968x540 full-height illustration:
  const volcanoX = tileX + 452; // 0.467 * 968
  const volcanoY = 86;          // 0.160 * 540

  const leftBeaconX = tileX + 232;
  const leftBeaconY = 109;
  const rightBeaconX = tileX + 499;
  const rightBeaconY = 109;
  const farBeaconX = tileX + 665;
  const farBeaconY = 109;
  const spotlightX = tileX + 468;
  const spotlightY = 117;

  const panelLedX = tileX + 140;
  const panelLedY = 273;

  // --- A. Active Volcano Fire Glow, Rising Smoke Plume & Glowing Lava Embers ---
  ctx.save();
  const firePulse = 0.68 + 0.32 * Math.sin(time * 3.6 + tileIdx * 1.4);
  ctx.globalCompositeOperation = 'lighter';
  const craterGlow = ctx.createRadialGradient(
    volcanoX,
    volcanoY,
    4,
    volcanoX,
    volcanoY,
    58
  );
  craterGlow.addColorStop(0, `rgba(255, 210, 92, ${0.55 * firePulse})`);
  craterGlow.addColorStop(0.38, `rgba(255, 102, 24, ${0.38 * firePulse})`);
  craterGlow.addColorStop(1, 'rgba(220, 40, 10, 0)');
  ctx.fillStyle = craterGlow;
  ctx.beginPath();
  ctx.arc(volcanoX, volcanoY, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Billowing dark volcanic smoke puffs rising up-right from the erupting crater
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.19 + i * 0.167 + tileIdx * 0.13) % 1;
    const px = volcanoX + 6 + t * 76 + Math.sin(time * 1.3 + i * 1.9) * 7;
    const py = volcanoY - 8 - t * 92;
    const pr = 13 + t * 30;
    const alpha = Math.sin(t * Math.PI) * 0.34;
    ctx.fillStyle = `rgba(38, 30, 28, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rising glowing orange-gold lava sparks / volcanic embers
  for (let i = 0; i < 8; i++) {
    const t = (time * 0.36 + i * 0.125 + tileIdx * 0.27) % 1;
    const ex = volcanoX - 12 + ((i * 17) % 26) + t * 44 + Math.sin(time * 4.5 + i) * 5;
    const ey = volcanoY - 3 - t * 86;
    const alpha = (1 - t) * 0.92;
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(255, 222, 102, ${alpha})`
        : `rgba(255, 112, 32, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.5 + (1 - t) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // --- B. Blinking Warning Lights ("lampu kedip-kedip") on Fence Posts & Panel ---
  // Main right breach red siren beacon (bright rhythmic emergency strobe)
  drawBlinkingBeaconGlow(
    ctx,
    rightBeaconX,
    rightBeaconY,
    time * 5.8 + tileIdx * 1.7,
    'red',
    46
  );

  // Left breach amber warning beacon (alternating phase)
  drawBlinkingBeaconGlow(
    ctx,
    leftBeaconX,
    leftBeaconY,
    time * 5.8 + Math.PI + tileIdx * 1.7,
    'amber',
    38
  );

  // Far-right KEEP OUT post amber caution beacon
  drawBlinkingBeaconGlow(
    ctx,
    farBeaconX,
    farBeaconY,
    time * 4.4 + 1.1 + tileIdx * 2.1,
    'amber',
    34
  );

  // Small blinking red fault LED on the rusted electrical control box
  drawBlinkingBeaconGlow(
    ctx,
    panelLedX,
    panelLedY,
    time * 7.5 + tileIdx * 0.9,
    'red',
    14
  );

  // Flickering dusty floodlight beam next to the right breach beacon
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lampFlicker = Math.sin(time * 21 + tileIdx * 2.9) * Math.sin(time * 6.7);
  if (lampFlicker > -0.3) {
    const beamAlpha = lampFlicker > 0.25 ? 0.14 : 0.06;
    const beamGrad = ctx.createLinearGradient(
      spotlightX,
      spotlightY,
      spotlightX - 70,
      spotlightY + 135
    );
    beamGrad.addColorStop(0, `rgba(255, 242, 198, ${beamAlpha * 1.7})`);
    beamGrad.addColorStop(1, 'rgba(255, 242, 198, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(spotlightX - 6, spotlightY + 2);
    ctx.lineTo(spotlightX + 8, spotlightY + 7);
    ctx.lineTo(spotlightX - 32, spotlightY + 145);
    ctx.lineTo(spotlightX - 102, spotlightY + 124);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // --- C. Crackling High-Voltage Electric Sparks on Snapped Wires & Control Box ---
  const sparkPoints: Array<[number, number, number]> = [
    [tileX + 296, 167, 0.0],   // Left breach snapped high-voltage wire
    [tileX + 442, 178, 1.25],  // Right breach snapped high-voltage wire
    [tileX + 148, 296, 2.3],   // Open live wires hanging from electrical box
  ];
  for (let i = 0; i < sparkPoints.length; i++) {
    const [sx, sy, phase] = sparkPoints[i];
    const cycle = (time * 1.5 + phase + tileIdx * 0.71) % 3.0;
    if (cycle < 0.24) {
      drawElectricSpark(
        ctx,
        sx,
        sy,
        time * 30 + i * 9 + tileIdx * 4,
        1 - cycle / 0.24
      );
    }
  }
}

function drawBlinkingBeaconGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  color: 'red' | 'amber',
  maxRadius: number
): void {
  // Sharp emergency strobe blink curve (bright flash + quick dim rest)
  const wave = 0.5 + 0.5 * Math.sin(phase);
  const pulse = Math.pow(wave, 2.4);
  if (pulse < 0.04) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const r = maxRadius * (0.55 + 0.45 * pulse);
  const glow = ctx.createRadialGradient(x, y, 1.5, x, y, r);
  if (color === 'red') {
    glow.addColorStop(0, `rgba(255, 240, 200, ${0.88 * pulse})`);
    glow.addColorStop(0.28, `rgba(255, 68, 28, ${0.68 * pulse})`);
    glow.addColorStop(0.65, `rgba(235, 24, 14, ${0.26 * pulse})`);
    glow.addColorStop(1, 'rgba(220, 10, 10, 0)');
  } else {
    glow.addColorStop(0, `rgba(255, 250, 210, ${0.84 * pulse})`);
    glow.addColorStop(0.3, `rgba(255, 168, 36, ${0.62 * pulse})`);
    glow.addColorStop(0.68, `rgba(240, 112, 16, ${0.22 * pulse})`);
    glow.addColorStop(1, 'rgba(220, 90, 10, 0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp horizontal comic lens flare streak at peak blink
  if (pulse > 0.65 && maxRadius >= 30) {
    const flareA = (pulse - 0.65) / 0.35;
    ctx.strokeStyle =
      color === 'red'
        ? `rgba(255, 195, 165, ${0.65 * flareA})`
        : `rgba(255, 232, 165, ${0.6 * flareA})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - maxRadius * 0.72, y);
    ctx.lineTo(x + maxRadius * 0.72, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawElectricSpark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  seed: number,
  intensity: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Bright cyan-white electric arc glow
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 24);
  glow.addColorStop(0, `rgba(240, 253, 255, ${0.98 * intensity})`);
  glow.addColorStop(0.4, `rgba(68, 212, 255, ${0.62 * intensity})`);
  glow.addColorStop(1, 'rgba(25, 140, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.fill();

  // Jagged comic lightning bolts
  ctx.strokeStyle = `rgba(220, 248, 255, ${0.96 * intensity})`;
  ctx.lineWidth = 1.9;
  for (let b = 0; b < 3; b++) {
    const angle = (seed * 1.7 + b * 2.15) % (Math.PI * 2);
    const midX = x + Math.cos(angle) * 10 + Math.sin(seed + b) * 4;
    const midY = y + Math.sin(angle) * 10 + Math.cos(seed + b) * 4;
    const endX = x + Math.cos(angle + 0.28) * 19;
    const endY = y + Math.sin(angle + 0.28) * 19;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(midX, midY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }

  // Hot falling electric sparks
  ctx.fillStyle = `rgba(255, 244, 175, ${0.92 * intensity})`;
  for (let s = 0; s < 4; s++) {
    const dx = Math.sin(seed * 3.1 + s * 4.2) * 15;
    const dy = (1 - intensity) * 24 + s * 4.5;
    ctx.fillRect(x + dx, y + dy, 2.3, 2.3);
  }
  ctx.restore();
}

function drawJungleDustMotes(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number
): void {
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const worldX = (i * 191 + time * (9 + (i % 3) * 4)) % (VIRTUAL_WIDTH + 80);
    const sx =
      (((worldX - cameraX * 0.3) % (VIRTUAL_WIDTH + 80)) + VIRTUAL_WIDTH + 80) %
        (VIRTUAL_WIDTH + 80) -
      40;
    const sy = 150 + ((i * 71) % 310) + Math.sin(time * 1.2 + i * 1.8) * 10;
    const alpha = 0.14 + 0.12 * Math.sin(time * 2.2 + i);
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(255, 218, 138, ${alpha})`
        : `rgba(226, 245, 190, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFallbackJungleBackdrop(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  time: number
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 310);
  skyGrad.addColorStop(0, '#5a707e');
  skyGrad.addColorStop(0.5, '#a8b7be');
  skyGrad.addColorStop(1, '#4f6d3b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, 320);

  const volcX = 452 - ((cameraX * 0.15) % 960);
  ctx.fillStyle = '#5c534c';
  ctx.beginPath();
  ctx.moveTo(volcX - 150, 275);
  ctx.lineTo(volcX - 24, 86);
  ctx.lineTo(volcX + 24, 86);
  ctx.lineTo(volcX + 160, 275);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ff6d1f';
  ctx.fillRect(volcX - 18, 82, 36, 8);

  for (let i = 0; i < 4; i++) {
    const t = (time * 0.2 + i * 0.25) % 1;
    ctx.fillStyle = `rgba(45, 38, 35, ${(1 - t) * 0.45})`;
    ctx.beginPath();
    ctx.arc(volcX + t * 54, 80 - t * 65, 16 + t * 24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#264220';
  ctx.fillRect(0, 218, VIRTUAL_WIDTH, 92);

  ctx.fillStyle = '#8b8273';
  ctx.fillRect(0, 298, VIRTUAL_WIDTH, 24);

  const trailGrad = ctx.createLinearGradient(0, ROAD_MIN_Y, 0, VIRTUAL_HEIGHT);
  trailGrad.addColorStop(0, '#a6825a');
  trailGrad.addColorStop(0.55, '#c49d70');
  trailGrad.addColorStop(1, '#856444');
  ctx.fillStyle = trailGrad;
  ctx.fillRect(0, 322, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 322);
}

/**
 * Draws subtle comic-inked foreground tropical ferns along the very bottom edge
 * scrolling at 1.16x parallax to match the foreground foliage in the reference scene.
 */
export function drawForegroundFrame(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  stage: 1 | 2 = 1
): void {
  // Stage 2 concrete bio-lab stays clean and open at the foreground floor edge
  if (stage === 2) return;

  const fgStep = 340;
  const fgScroll = cameraX * 1.16;
  const firstFg = Math.floor(fgScroll / fgStep) - 1;
  const sway = Math.sin(
    (typeof performance !== 'undefined' ? performance.now() : 0) * 0.0017
  );

  ctx.save();
  for (let i = firstFg; i < firstFg + 6; i++) {
    const sx = i * fgStep - fgScroll;
    const clusterSway = sway * (i % 2 === 0 ? 3.2 : -3.2);

    const blades: Array<{ dx: number; h: number; tilt: number; fill: string }> = [
      { dx: 0, h: 26, tilt: -0.5, fill: '#1b3a18' },
      { dx: 20, h: 32, tilt: -0.14, fill: '#2c5b22' },
      { dx: 40, h: 24, tilt: 0.36, fill: '#22491c' },
    ];

    for (const blade of blades) {
      ctx.save();
      ctx.translate(sx + blade.dx, VIRTUAL_HEIGHT + 4);
      ctx.rotate(blade.tilt + clusterSway * 0.012);
      ctx.fillStyle = blade.fill;
      ctx.strokeStyle = '#0c150a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(-7, -blade.h * 0.65, 0, -blade.h);
      ctx.quadraticCurveTo(8, -blade.h * 0.65, 9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#4e8a38';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, -blade.h * 0.76);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
