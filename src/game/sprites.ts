import {
  getDilophosaurusSpriteSheet,
  getPteranodonSpriteSheet,
  getTRexSpriteSheet,
  getTriceratopsSpriteSheet,
  type DilophosaurusPoseKey,
  type ExtractedPose,
  type PteranodonPoseKey,
  type TRexPoseKey,
  type TriceratopsPoseKey,
} from './dinoSprites';
import {
  getHeroSpriteSheet,
  type ExtractedHeroPose,
  type HeroPoseKey,
  type HeroSpriteSheet,
} from './heroSprite';
import { getPropSpriteSheet } from './propSprites';
import { getPunkSpriteSheet } from './punkSprite';
import {
  getRaptorSpriteSheet,
  type ExtractedRaptorPose,
  type RaptorPoseKey,
} from './raptorSprite';
import { getSoldierSpriteSheet } from './soldierSprite';
import type {
  BreakableProp,
  Enemy,
  FloatingText,
  Particle,
  Pickup,
  Player,
  Projectile,
} from './types';

const INK = '#140d0a';

/**
 * Dual-layer grounded contact shadow directly beneath every entity's feet.
 * Shrinks and softens dynamically as altitude z increases.
 */
export function drawShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number
): void {
  const scale = Math.max(0.38, 1 - z / 250);
  const outerAlpha = Math.max(0.12, 0.34 - z / 360);
  const innerAlpha = Math.max(0.18, 0.56 - z / 280);

  ctx.save();
  // Soft outer penumbra
  ctx.fillStyle = `rgba(10, 7, 6, ${outerAlpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, rx * scale * 1.18, ry * scale * 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp grounded core umbra
  ctx.fillStyle = `rgba(8, 5, 4, ${innerAlpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * scale * 0.85, ry * scale * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Helper to create a vertical or angled linear gradient with automatic white flash override.
 */
function makeGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
  flash: boolean
): string | CanvasGradient {
  if (flash) return '#ffffff';
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) {
    g.addColorStop(offset, color);
  }
  return g;
}

/* ============================================================================
 * MAIN HERO ("JACK") — User-Provided 4-Pose Arcade Hero Sheet + Comic Effects
 * ========================================================================== */

function drawUploadedHeroSprite(
  ctx: CanvasRenderingContext2D,
  p: Player,
  sheet: HeroSpriteSheet,
  isSpin: boolean
): void {
  // Back cyclone swirl during Special Spin Attack
  if (isSpin) {
    drawSpinCyclone(ctx, p.animTime, true);
  }

  const weaponPoses = sheet.weaponPoses;
  let pose: ExtractedHeroPose;
  let usingDedicatedWeaponPose = false;

  // Use dedicated Pistol & Iron Pipe poses whenever the hero carries or uses a weapon
  if (
    weaponPoses &&
    p.state !== 'knockdown' &&
    p.state !== 'dead' &&
    p.state !== 'jumpKick' &&
    p.state !== 'special'
  ) {
    if (p.state === 'pistolShot') {
      pose = weaponPoses.pistolFire;
      usingDedicatedWeaponPose = true;
    } else if (p.state === 'pipeSwing') {
      pose = weaponPoses.pipeSwing;
      usingDedicatedWeaponPose = true;
    } else if (p.weapon?.type === 'pistol') {
      pose = weaponPoses.pistolIdle;
      usingDedicatedWeaponPose = true;
    } else if (p.weapon?.type === 'pipe') {
      pose =
        p.state === 'walk' || p.state === 'jump'
          ? weaponPoses.pipeCarry
          : weaponPoses.pipeSwing;
      usingDedicatedWeaponPose = true;
    } else {
      pose = pickBarehandedHeroPose(p, sheet.poses);
    }
  } else {
    pose = pickBarehandedHeroPose(p, sheet.poses);
  }

  const flash = p.hitFlash > 0;
  const targetH = 116;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  // Dynamic procedural motion offsets so sprite feels alive like a 90s CPS-1 fighter
  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;
  let extraScaleX = 1;
  let extraScaleY = 1;

  if (p.state === 'idle') {
    const breath = Math.sin(p.animTime * 4.8);
    extraScaleY = 1 + breath * 0.018;
    extraScaleX = 1 - breath * 0.01;
  } else if (p.state === 'walk') {
    const stride = p.animTime * 14;
    offsetY = -Math.abs(Math.sin(stride)) * 5;
    tilt = Math.sin(stride) * 0.065 + 0.04;
    extraScaleX = 1 + Math.cos(stride * 2) * 0.03;
    extraScaleY = 1 - Math.cos(stride * 2) * 0.025;
  } else if (p.state === 'jump') {
    tilt = -0.1;
  } else if (p.state === 'attack1') {
    offsetX = 7;
    tilt = 0.05;
  } else if (p.state === 'attack2') {
    offsetX = 13;
    tilt = 0.09;
    extraScaleX = 1.05;
  } else if (p.state === 'attack3') {
    offsetX = 10;
    offsetY = -4;
    tilt = -0.08;
    extraScaleX = 1.06;
  } else if (p.state === 'jumpKick') {
    offsetX = 8;
    tilt = 0.1;
  } else if (p.state === 'pipeSwing') {
    offsetX = 12;
    tilt = 0.11;
    extraScaleX = 1.05;
  } else if (p.state === 'pistolShot') {
    offsetX = p.stateTimer > 0.08 ? -4 : 0;
  } else if (p.state === 'hurt') {
    offsetX = -6;
    tilt = -0.16;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);
  ctx.scale(extraScaleX, extraScaleY);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Comic attack motion & weapon FX anchored to fists/boots/barrels
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (p.state === 'attack1') {
    drawComicSlashArc(ctx, 38, -72, 28, -0.55, 0.5, '#ffe07d', '#fffbeb');
  } else if (p.state === 'attack2') {
    drawComicSlashArc(ctx, 44, -72, 36, -0.82, 0.72, '#fb923c', '#fef08a');
  } else if (p.state === 'attack3') {
    drawComicSlashArc(ctx, 38, -58, 46, -1.25, 0.55, '#f97316', '#fffbeb');
  } else if (p.state === 'jumpKick') {
    ctx.save();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(46, -58);
    ctx.lineTo(74, -66);
    ctx.moveTo(42, -46);
    ctx.lineTo(68, -52);
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, -66);
    ctx.lineTo(72, -74);
    ctx.stroke();
    ctx.restore();
  } else if (p.state === 'pipeSwing') {
    if (!usingDedicatedWeaponPose) {
      // Procedural fallback pipe only while weapon sheet loads
      const pipeGrad = makeGrad(
        ctx,
        36,
        -76,
        36,
        -62,
        [
          [0, '#eef5fa'],
          [0.45, '#94a3b8'],
          [1, '#475569'],
        ],
        flash
      );
      ctx.fillStyle = pipeGrad;
      ctx.beginPath();
      ctx.roundRect(36, -73, 52, 9, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = flash ? '#ffffff' : '#64748b';
      ctx.fillRect(82, -74.5, 7, 12);
      ctx.strokeRect(82, -74.5, 7, 12);
    }
    // Crisp metallic comic swing trail sweeping off the iron pipe tip
    const arcX = usingDedicatedWeaponPose ? dx + drawW * 0.76 : 46;
    const arcY = usingDedicatedWeaponPose ? dy + drawH * 0.44 : -68;
    drawComicSlashArc(ctx, arcX, arcY, 52, -1.25, 0.55, '#cbd5e1', '#ffffff');
  } else if (p.state === 'pistolShot') {
    if (!usingDedicatedWeaponPose) {
      drawHeroPistol(ctx, 40, -70, flash);
    }
    // Bright comic muzzle flash aligned directly to the drawn pistol barrel tip
    if (p.stateTimer > 0.08) {
      const mx = usingDedicatedWeaponPose ? dx + drawW + 1 : 62;
      const my = usingDedicatedWeaponPose ? dy + drawH * 0.145 : -69;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(mx, my - 3);
      ctx.lineTo(mx + 24, my - 15);
      ctx.lineTo(mx + 13, my - 4);
      ctx.lineTo(mx + 30, my + 1);
      ctx.lineTo(mx + 12, my + 6);
      ctx.lineTo(mx + 20, my + 15);
      ctx.lineTo(mx, my + 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.moveTo(mx, my - 2);
      ctx.lineTo(mx + 16, my - 5);
      ctx.lineTo(mx + 10, my + 1);
      ctx.lineTo(mx + 16, my + 6);
      ctx.lineTo(mx, my + 3);
      ctx.closePath();
      ctx.fill();
    }
  } else if (
    !usingDedicatedWeaponPose &&
    p.weapon?.type === 'pipe' &&
    p.state !== 'knockdown' &&
    p.state !== 'dead'
  ) {
    // Procedural fallback held pipe while weapon sheet loads
    ctx.save();
    ctx.translate(20, -60);
    ctx.rotate(-0.65);
    const pipeGrad = makeGrad(
      ctx,
      -5,
      -38,
      5,
      4,
      [
        [0, '#f1f5f9'],
        [0.5, '#94a3b8'],
        [1, '#475569'],
      ],
      flash
    );
    ctx.fillStyle = pipeGrad;
    ctx.beginPath();
    ctx.roundRect(-4, -38, 8, 42, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (
    !usingDedicatedWeaponPose &&
    p.weapon?.type === 'pistol' &&
    p.state !== 'knockdown' &&
    p.state !== 'dead'
  ) {
    drawHeroPistol(ctx, 20, -64, flash);
  }

  ctx.restore();

  // Front cyclone swirl during Special Spin Attack
  if (isSpin) {
    drawSpinCyclone(ctx, p.animTime, false);
  }
}

function pickBarehandedHeroPose(
  p: Player,
  poses: Record<HeroPoseKey, ExtractedHeroPose>
): ExtractedHeroPose {
  if (p.state === 'walk' || p.state === 'jump') {
    return poses.run;
  }
  if (
    p.state === 'attack1' ||
    p.state === 'attack2' ||
    p.state === 'pipeSwing' ||
    p.state === 'pistolShot'
  ) {
    return poses.punch;
  }
  if (p.state === 'attack3' || p.state === 'jumpKick' || p.state === 'special') {
    return poses.kick;
  }
  return poses.idle;
}

export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, cameraX: number): void {
  const sx = p.x - cameraX;
  const sy = p.y;

  // Ground shadow anchored directly beneath feet
  drawShadow(ctx, sx, sy, p.z, 28, 10);

  // Invulnerability blink
  if (p.invulnTimer > 0 && p.state !== 'special' && Math.floor(p.invulnTimer * 18) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(sx, sy - p.z);

  const isSpin = p.state === 'special';
  const facing = isSpin
    ? Math.floor(p.animTime * 26) % 2 === 0
      ? 1
      : -1
    : p.facing;

  ctx.scale(facing * p.squashX, p.squashY);

  // Knockdown / dead prone pose
  if (p.state === 'knockdown' || p.state === 'dead') {
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI * 0.48);
  }

  // Render user-provided arcade hero & weapon sprite sheets when loaded
  const sheet = getHeroSpriteSheet();
  if (sheet?.ready) {
    drawUploadedHeroSprite(ctx, p, sheet, isSpin);
    ctx.restore();
    return;
  }

  const isWalking = p.state === 'walk';
  const walkPhase = isWalking ? p.animTime * 13.5 : 0;
  const walkSin = isWalking ? Math.sin(walkPhase) : 0;
  const walkCos = isWalking ? Math.cos(walkPhase) : 0;
  const bob = isWalking
    ? Math.abs(walkCos) * -3.5
    : p.state === 'idle'
      ? Math.sin(p.animTime * 4.5) * 2
      : 0;
  const flash = p.hitFlash > 0;

  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Special Spin Cyclone — back swirl ribbons
  if (isSpin) {
    drawSpinCyclone(ctx, p.animTime, true);
  }

  // Palette gradients
  const skinNear = makeGrad(
    ctx,
    -12,
    -82,
    18,
    -32,
    [
      [0, '#f5c092'],
      [0.45, '#df9762'],
      [1, '#9c5630'],
    ],
    flash
  );
  const skinFar = makeGrad(
    ctx,
    -20,
    -75,
    10,
    -30,
    [
      [0, '#d99665'],
      [1, '#7f4222'],
    ],
    flash
  );
  const cargoNear = makeGrad(
    ctx,
    -14,
    -38,
    16,
    0,
    [
      [0, '#5a6b47'],
      [0.55, '#3e4d30'],
      [1, '#26301d'],
    ],
    flash
  );
  const cargoFar = makeGrad(
    ctx,
    -14,
    -38,
    16,
    0,
    [
      [0, '#3e4c30'],
      [1, '#1f2817'],
    ],
    flash
  );
  const bootGrad = makeGrad(
    ctx,
    0,
    -14,
    0,
    4,
    [
      [0, '#593825'],
      [0.5, '#362115'],
      [1, '#1c100a'],
    ],
    flash
  );
  const tankGrad = makeGrad(
    ctx,
    -14,
    -68,
    16,
    -34,
    [
      [0, '#fbf6ec'],
      [0.6, '#e2d7c5'],
      [1, '#b6a791'],
    ],
    flash
  );
  const vestGrad = makeGrad(
    ctx,
    -18,
    -70,
    18,
    -32,
    [
      [0, '#6c7c52'],
      [0.5, '#465436'],
      [1, '#2a3320'],
    ],
    flash
  );

  // 1. FAR LEG (Cargo pants + laced combat boot)
  ctx.save();
  if (p.state === 'jumpKick') {
    ctx.translate(-9, -34);
    ctx.rotate(0.75);
  } else if (isSpin) {
    ctx.translate(-6, -33);
    ctx.rotate(0.45);
  } else if (p.state === 'jump') {
    ctx.translate(-7, -36);
    ctx.rotate(0.42);
  } else if (p.state === 'attack1' || p.state === 'attack2' || p.state === 'attack3') {
    ctx.translate(-11, -34);
    ctx.rotate(0.32);
  } else {
    ctx.translate(-6 + walkSin * 8, -34 + bob * 0.4);
    ctx.rotate(-walkSin * 0.52);
  }
  drawHeroLeg(ctx, cargoFar, bootGrad, flash, false);
  ctx.restore();

  // 2. FAR ARM (Back guard / counterbalance bicep + fist)
  const torsoTilt =
    p.state === 'attack1'
      ? 0.14
      : p.state === 'attack2' || p.state === 'pipeSwing'
        ? 0.22
        : p.state === 'attack3'
          ? -0.2
          : p.state === 'hurt'
            ? -0.28
            : isWalking
              ? 0.08
              : 0;

  ctx.save();
  ctx.translate(0, -35 + bob);
  ctx.rotate(torsoTilt);

  // Far shoulder & arm
  ctx.save();
  const farArmAngle =
    p.state === 'attack1'
      ? 0.65
      : p.state === 'attack2'
        ? -0.85
        : p.state === 'attack3'
          ? 0.8
          : p.state === 'jumpKick'
            ? 0.9
            : -walkSin * 0.6 + 0.18;
  ctx.translate(-12, -28);
  ctx.rotate(farArmAngle);
  drawMuscularArm(ctx, skinFar, flash, false, false);
  ctx.restore();

  // 3. NEAR LEG (Front cargo leg + pocket + boot — drawn at hip level)
  ctx.restore(); // momentarily leave torso tilt so leg hinges cleanly at hip

  ctx.save();
  if (p.state === 'jumpKick') {
    ctx.translate(7, -35);
    ctx.rotate(-1.42);
  } else if (isSpin) {
    ctx.translate(6, -35);
    ctx.rotate(-1.52);
  } else if (p.state === 'jump') {
    ctx.translate(8, -37);
    ctx.rotate(-0.55);
  } else if (p.state === 'attack1' || p.state === 'attack2') {
    ctx.translate(10, -34);
    ctx.rotate(-0.24);
  } else if (p.state === 'attack3') {
    ctx.translate(8, -35);
    ctx.rotate(-0.18);
  } else {
    ctx.translate(7 - walkSin * 8, -34 + bob * 0.4);
    ctx.rotate(walkSin * 0.52);
  }
  drawHeroLeg(ctx, cargoNear, bootGrad, flash, true);
  ctx.restore();

  // Jump Kick kinetic speed-streaks off the boot
  if (p.state === 'jumpKick') {
    ctx.save();
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(28, -36);
    ctx.lineTo(52, -31);
    ctx.moveTo(24, -24);
    ctx.lineTo(46, -21);
    ctx.stroke();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, -42);
    ctx.lineTo(50, -39);
    ctx.stroke();
    ctx.restore();
  }

  // 4. TORSO, HEAD & FRONT ATTACKING ARM
  ctx.save();
  ctx.translate(0, -35 + bob);
  ctx.rotate(torsoTilt);

  // Tapered muscular torso (white tank top sculpted with bezier curves)
  ctx.fillStyle = tankGrad;
  ctx.beginPath();
  ctx.moveTo(-16, -34);
  ctx.bezierCurveTo(-19, -22, -15, -8, -12, 2);
  ctx.lineTo(13, 2);
  ctx.bezierCurveTo(17, -9, 20, -22, 16, -34);
  ctx.bezierCurveTo(6, -38, -6, -38, -16, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pectoral & abdominal comic ink contour lines on tank
  if (!flash) {
    ctx.strokeStyle = 'rgba(72, 56, 44, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.quadraticCurveTo(3, -18, 12, -22);
    ctx.moveTo(2, -17);
    ctx.lineTo(2, -4);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Sleeveless tactical olive jacket/vest panels with collar lapels
  ctx.fillStyle = vestGrad;
  // Back/left vest panel
  ctx.beginPath();
  ctx.moveTo(-17, -34);
  ctx.bezierCurveTo(-20, -21, -17, -7, -14, 1);
  ctx.lineTo(-4, 1);
  ctx.bezierCurveTo(-5, -12, -5, -24, -7, -35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front/right vest panel
  ctx.beginPath();
  ctx.moveTo(7, -35);
  ctx.bezierCurveTo(6, -22, 6, -10, 5, 1);
  ctx.lineTo(14, 1);
  ctx.bezierCurveTo(18, -9, 20, -22, 17, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Popped rugged jacket collar
  ctx.beginPath();
  ctx.moveTo(-15, -34);
  ctx.lineTo(-10, -42);
  ctx.lineTo(8, -41);
  ctx.lineTo(14, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest pocket & dog tag chain
  if (!flash) {
    ctx.fillStyle = '#334026';
    ctx.fillRect(7, -16, 7, 8);
    ctx.strokeRect(7, -16, 7, 8);
    // Silver dog tag
    ctx.fillStyle = '#d1d5db';
    ctx.beginPath();
    ctx.roundRect(-1, -24, 4, 6, 1);
    ctx.fill();
    ctx.stroke();
  }

  // Heavy utility belt & brass buckle
  ctx.fillStyle = flash ? '#ffffff' : '#3d2415';
  ctx.beginPath();
  ctx.roundRect(-14, -2, 29, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = flash ? '#ffffff' : '#eab308';
  ctx.fillRect(0, -2, 8, 7);
  ctx.strokeRect(0, -2, 8, 7);

  // Muscular Neck
  ctx.fillStyle = skinFar;
  ctx.beginPath();
  ctx.moveTo(-6, -36);
  ctx.lineTo(-5, -45);
  ctx.lineTo(7, -45);
  ctx.lineTo(8, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // HEAD (Chiseled comic profile + fluttering red bandana + spiky hair)
  ctx.save();
  ctx.translate(1, -55);

  // Jaw & face sculpted with bezier curves
  ctx.fillStyle = skinNear;
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.bezierCurveTo(-11, 4, -8, 11, -1, 13);
  ctx.bezierCurveTo(6, 13, 12, 9, 12, 1);
  ctx.bezierCurveTo(13, -5, 11, -11, 4, -12);
  ctx.lineTo(-9, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cheekbone / jaw stubble shadow & fierce expression
  if (!flash) {
    ctx.fillStyle = 'rgba(84, 45, 24, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.quadraticCurveTo(4, 12, 11, 5);
    ctx.lineTo(10, 10);
    ctx.quadraticCurveTo(2, 13, -4, 9);
    ctx.closePath();
    ctx.fill();

    // Nose & clenched grit teeth
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(13, 2);
    ctx.lineTo(9, 3);
    ctx.stroke();

    // Gritted mouth
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(3, 6, 6, 2.5);
    ctx.strokeRect(3, 6, 6, 2.5);

    // Intense brow & eye
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -3, 5, 3);
    ctx.fillStyle = INK;
    ctx.fillRect(6.5, -3, 2.5, 3);
    ctx.beginPath();
    ctx.moveTo(2, -5.5);
    ctx.lineTo(10.5, -3.5);
    ctx.stroke();
    ctx.lineWidth = 2.4;
  }

  // Iconic Red Bandana + Dual Dynamic Fluttering Tails
  const bandanaGrad = makeGrad(
    ctx,
    -12,
    -12,
    12,
    -4,
    [
      [0, '#ef4444'],
      [0.6, '#b91c1c'],
      [1, '#7f1d1d'],
    ],
    flash
  );
  const wave1 = Math.sin(p.animTime * 13) * 4.5;
  const wave2 = Math.cos(p.animTime * 11 + 1.2) * 3.5;

  // Tail 1 (upper)
  ctx.fillStyle = bandanaGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -9);
  ctx.bezierCurveTo(-18, -11 + wave1 * 0.4, -24, -14 + wave1, -31, -8 + wave1);
  ctx.bezierCurveTo(-24, -4 + wave1 * 0.7, -17, -4, -10, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tail 2 (lower)
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.bezierCurveTo(-16, -2 + wave2 * 0.5, -22, 4 + wave2, -27, 2 + wave2);
  ctx.bezierCurveTo(-21, -2 + wave2 * 0.4, -15, -3, -9, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bandana forehead band
  ctx.fillStyle = bandanaGrad;
  ctx.beginPath();
  ctx.moveTo(-11, -10);
  ctx.quadraticCurveTo(1, -12, 12, -9);
  ctx.lineTo(12, -4);
  ctx.quadraticCurveTo(1, -6, -11, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spiky 90s Comic Hair with sunset rim highlight
  const hairGrad = makeGrad(
    ctx,
    -12,
    -24,
    14,
    -8,
    [
      [0, '#453024'],
      [0.45, '#241812'],
      [1, '#120b08'],
    ],
    flash
  );
  ctx.fillStyle = hairGrad;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(-16, -15);
  ctx.lineTo(-8, -14);
  ctx.lineTo(-10, -22);
  ctx.lineTo(-2, -17);
  ctx.lineTo(2, -25);
  ctx.lineTo(7, -17);
  ctx.lineTo(13, -21);
  ctx.lineTo(11, -14);
  ctx.lineTo(15, -13);
  ctx.lineTo(12, -8);
  ctx.quadraticCurveTo(0, -11, -12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // head

  // 5. FRONT ATTACKING / GUARD ARM (Detailed Bicep + Forearm + Clenched Fist!)
  ctx.save();
  ctx.translate(10, -28);

  if (p.state === 'attack1') {
    // Crisp Jab straight forward with clear clenched fist
    ctx.rotate(-0.04);
    drawExtendedPunchArm(ctx, skinNear, flash, 38, 1.0);
    drawComicSlashArc(ctx, 28, -2, 30, -0.58, 0.52, '#ffe07d', '#fffbeb');
  } else if (p.state === 'attack2') {
    // Heavy Cross Hook with broader reach & fiery smear
    ctx.rotate(-0.08);
    drawExtendedPunchArm(ctx, skinNear, flash, 45, 1.12);
    drawComicSlashArc(ctx, 32, -2, 38, -0.82, 0.72, '#fb923c', '#fef08a');
  } else if (p.state === 'attack3') {
    // Rising Dragon Uppercut!
    ctx.rotate(-1.05);
    drawExtendedPunchArm(ctx, skinNear, flash, 46, 1.18);
    ctx.rotate(1.05);
    drawComicSlashArc(ctx, 18, -20, 48, -1.65, 0.28, '#f97316', '#fffbeb');
  } else if (p.state === 'pipeSwing') {
    // Heavy Iron Pipe Smash with metallic gradient & gleaming arc
    ctx.rotate(0.08);
    drawExtendedPunchArm(ctx, skinNear, flash, 26, 0.96);
    const pipeGrad = makeGrad(
      ctx,
      20,
      -8,
      20,
      4,
      [
        [0, '#eef5fa'],
        [0.45, '#94a3b8'],
        [1, '#475569'],
      ],
      flash
    );
    ctx.fillStyle = pipeGrad;
    ctx.beginPath();
    ctx.roundRect(22, -6, 52, 9, 3);
    ctx.fill();
    ctx.stroke();
    // Pipe threaded flange tip
    ctx.fillStyle = flash ? '#ffffff' : '#64748b';
    ctx.fillRect(68, -7.5, 7, 12);
    ctx.strokeRect(68, -7.5, 7, 12);
    drawComicSlashArc(ctx, 34, 0, 56, -1.12, 0.85, '#cbd5e1', '#ffffff');
  } else if (p.state === 'pistolShot') {
    // Aimed 90s Semi-Auto Pistol + Muzzle Flash
    drawExtendedPunchArm(ctx, skinNear, flash, 26, 0.95);
    drawHeroPistol(ctx, 23, -5, flash);
    if (p.stateTimer > 0.08) {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(46, -4);
      ctx.lineTo(70, -16);
      ctx.lineTo(59, -5);
      ctx.lineTo(75, 0);
      ctx.lineTo(58, 5);
      ctx.lineTo(66, 14);
      ctx.lineTo(46, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.moveTo(46, -3);
      ctx.lineTo(62, -6);
      ctx.lineTo(56, 0);
      ctx.lineTo(62, 5);
      ctx.lineTo(46, 2);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Dynamic guard stance (or swinging arm during run)
    const swing = p.state === 'jumpKick' ? -0.95 : walkSin * 0.55 - 0.15;
    ctx.rotate(swing);
    drawMuscularArm(ctx, skinNear, flash, true, true);

    if (p.weapon?.type === 'pipe') {
      ctx.save();
      ctx.translate(4, 21);
      ctx.rotate(-0.95);
      const pipeGrad = makeGrad(
        ctx,
        -5,
        -42,
        5,
        4,
        [
          [0, '#f1f5f9'],
          [0.5, '#94a3b8'],
          [1, '#475569'],
        ],
        flash
      );
      ctx.fillStyle = pipeGrad;
      ctx.beginPath();
      ctx.roundRect(-4.5, -42, 9, 46, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (p.weapon?.type === 'pistol') {
      drawHeroPistol(ctx, 3, 18, flash);
    }
  }

  ctx.restore(); // near arm
  ctx.restore(); // torso

  // Special Spin Cyclone — front swirl ribbons
  if (isSpin) {
    drawSpinCyclone(ctx, p.animTime, false);
  }

  ctx.restore(); // player root
}

function drawHeroLeg(
  ctx: CanvasRenderingContext2D,
  pantsFill: string | CanvasGradient,
  bootFill: string | CanvasGradient,
  flash: boolean,
  isNear: boolean
): void {
  // Muscular cargo pants thigh & calf via bezier curves
  ctx.fillStyle = pantsFill;
  ctx.beginPath();
  ctx.moveTo(-8, -2);
  ctx.bezierCurveTo(-11, 8, -9, 16, -7, 23);
  ctx.lineTo(8, 23);
  ctx.bezierCurveTo(11, 15, 11, 6, 8, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Side cargo pocket & knee fold crease on near leg
  if (isNear && !flash) {
    ctx.fillStyle = '#334026';
    ctx.beginPath();
    ctx.roundRect(-5, 4, 10, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(20, 13, 10, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.quadraticCurveTo(1, 18, 7, 15);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Heavy combat boot with lug sole
  ctx.fillStyle = bootFill;
  ctx.beginPath();
  ctx.moveTo(-7, 21);
  ctx.lineTo(8, 21);
  ctx.bezierCurveTo(11, 25, 16, 26, 17, 32);
  ctx.lineTo(16, 35);
  ctx.lineTo(-8, 35);
  ctx.lineTo(-8, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boot tread sole & laces highlight
  if (!flash) {
    ctx.fillStyle = '#150e0a';
    ctx.fillRect(-8, 32, 24, 3);
    ctx.strokeStyle = '#a88462';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4, 24);
    ctx.lineTo(9, 24);
    ctx.moveTo(5, 27);
    ctx.lineTo(10, 27);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }
}

function drawMuscularArm(
  ctx: CanvasRenderingContext2D,
  skinFill: string | CanvasGradient,
  flash: boolean,
  hasBandage: boolean,
  isNear: boolean
): void {
  // Sculpted deltoid + bicep + forearm
  ctx.fillStyle = skinFill;
  ctx.beginPath();
  ctx.moveTo(-7, -3);
  ctx.bezierCurveTo(-11, 4, -9, 13, -5, 22);
  ctx.lineTo(7, 22);
  ctx.bezierCurveTo(11, 14, 11, 3, 6, -4);
  ctx.bezierCurveTo(2, -7, -4, -7, -7, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Muscle bicep crease line
  if (isNear && !flash) {
    ctx.strokeStyle = 'rgba(110, 56, 26, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5, 8);
    ctx.quadraticCurveTo(2, 11, 7, 7);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Red wrist wrap
  if (hasBandage) {
    ctx.fillStyle = flash ? '#ffffff' : '#c82828';
    ctx.fillRect(-5, 16, 12, 6);
    ctx.strokeRect(-5, 16, 12, 6);
  }

  // Clenched fist with thumb contour
  ctx.fillStyle = skinFill;
  ctx.beginPath();
  ctx.roundRect(-5, 21, 13, 10, 4);
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.beginPath();
    ctx.moveTo(1, 21);
    ctx.lineTo(1, 27);
    ctx.moveTo(5, 21);
    ctx.lineTo(5, 27);
    ctx.stroke();
  }
}

function drawExtendedPunchArm(
  ctx: CanvasRenderingContext2D,
  skinFill: string | CanvasGradient,
  flash: boolean,
  length: number,
  fistScale: number
): void {
  // Bulging deltoid shoulder cap
  ctx.fillStyle = skinFill;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Extended sculpted bicep + forearm
  ctx.beginPath();
  ctx.moveTo(2, -7);
  ctx.bezierCurveTo(length * 0.35, -10, length * 0.65, -7, length - 10, -5);
  ctx.lineTo(length - 10, 6);
  ctx.bezierCurveTo(length * 0.65, 8, length * 0.35, 9, 2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bicep highlight curve
  if (!flash) {
    ctx.strokeStyle = 'rgba(255, 232, 200, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -4);
    ctx.quadraticCurveTo(length * 0.36, -6, length * 0.55, -3);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
  }

  // Red hand wrap at wrist
  ctx.fillStyle = flash ? '#ffffff' : '#d62828';
  ctx.fillRect(length - 15, -6, 8, 12);
  ctx.strokeRect(length - 15, -6, 8, 12);

  // Prominent Clenched Comic Fist (knuckles + tucked thumb)
  ctx.save();
  ctx.translate(length - 7, 0);
  ctx.scale(fistScale, fistScale);
  ctx.fillStyle = skinFill;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.bezierCurveTo(7, -8, 14, -7, 15, -2);
  ctx.bezierCurveTo(16, 4, 13, 8, 6, 8);
  ctx.lineTo(0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Knuckle grooves & thumb lock
  if (!flash) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.lineTo(9, 2);
    ctx.moveTo(12, -5);
    ctx.lineTo(12, 2);
    ctx.moveTo(2, 3);
    ctx.quadraticCurveTo(8, 2, 11, 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeroPistol(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flash: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = flash ? '#ffffff' : '#475569';
  ctx.beginPath();
  ctx.roundRect(0, -4, 21, 7, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
  ctx.fillRect(1, 2, 7, 9);
  ctx.strokeRect(1, 2, 7, 9);
  ctx.restore();
}

function drawComicSlashArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startA: number,
  endA: number,
  outerColor: string,
  innerColor: string
): void {
  ctx.save();
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startA, endA);
  ctx.stroke();
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, startA + 0.14, endA - 0.1);
  ctx.stroke();
  ctx.restore();
}

function drawSpinCyclone(ctx: CanvasRenderingContext2D, time: number, back: boolean): void {
  ctx.save();
  const spin = time * 18;
  ctx.strokeStyle = back ? 'rgba(234, 88, 12, 0.72)' : 'rgba(253, 224, 71, 0.9)';
  ctx.lineWidth = back ? 6 : 4;
  ctx.beginPath();
  ctx.ellipse(0, back ? -46 : -30, back ? 56 : 64, back ? 15 : 19, Math.sin(spin) * 0.12, 0, Math.PI * 2);
  ctx.stroke();

  if (!back) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -34, 52, 12, -0.08, 0.2, 2.5);
    ctx.stroke();
  }
  ctx.restore();
}

/* ============================================================================
 * ENEMY RENDERER DISPATCHER (All 5 Diverse Dinosaurs)
 * ========================================================================== */

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, cameraX: number): void {
  const sx = e.x - cameraX;
  const sy = e.y;

  // Triceratops horizontal charge lane danger telegraph
  if (e.type === 'triceratops' && e.state === 'chargeWindup') {
    const pulse = 0.26 + Math.abs(Math.sin(e.animTime * 18)) * 0.28;
    ctx.save();
    ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
    const dir = e.facing;
    const startX = dir > 0 ? sx : sx - 540;
    ctx.fillRect(startX, sy - 22, 540, 42);
    ctx.strokeStyle = `rgba(253, 224, 71, ${pulse + 0.3})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(startX, sy - 22, 540, 42);
    ctx.restore();
  }

  // T-Rex seismic stomp telegraph ring + radiating ground fissure cracks on stomp impact!
  if (e.type === 'trex' && e.state === 'stompWindup') {
    const prog = Math.min(1, 1 - e.stateTimer / 0.65);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + prog * 0.55})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 42 + prog * 82, 14 + prog * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (e.type === 'trex' && e.state === 'stomp') {
    drawTRexGroundCracks(ctx, sx, sy, e.stateTimer / 0.38);
  }

  // Pteranodon swoop target reticle on asphalt
  if (e.type === 'pteranodon' && e.state === 'swoopWindup') {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(e.targetX - cameraX, e.targetY, 34, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ground shadow scaled to each dinosaur's footprint
  const shadowRx =
    e.type === 'trex'
      ? 78
      : e.type === 'triceratops'
        ? 58
        : e.type === 'pteranodon'
          ? 38
          : e.type === 'soldier'
            ? 34
            : e.type === 'punk'
              ? 28
              : 34;
  const shadowRy = e.type === 'trex' ? 21 : e.type === 'triceratops' ? 16 : 10;
  drawShadow(ctx, sx, sy, e.z, shadowRx, shadowRy);

  // Death blink
  if (e.state === 'dead' && Math.floor(e.deathTimer * 18) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(sx, sy - e.z);
  ctx.scale(e.facing * e.squashX, e.squashY);

  if (e.state === 'knockdown' || e.state === 'dead') {
    ctx.translate(0, -16);
    ctx.rotate(-Math.PI * 0.45);
  }

  const flash = e.hitFlash > 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (e.type) {
    case 'punk':
      drawPunk(ctx, e, flash);
      break;
    case 'soldier':
      drawSoldier(ctx, e, flash);
      break;
    case 'velociraptor':
      drawVelociraptor(ctx, e, flash);
      break;
    case 'dilophosaurus':
      drawDilophosaurus(ctx, e, flash);
      break;
    case 'triceratops':
      drawTriceratops(ctx, e, flash);
      break;
    case 'pteranodon':
      drawPteranodon(ctx, e, flash);
      break;
    case 'trex':
      drawTRex(ctx, e, flash);
      break;
  }

  ctx.restore();

  // World health bar above damaged non-boss enemies
  if (!e.isBoss && e.hp > 0 && e.hp < e.maxHp) {
    const barW = e.type === 'triceratops' ? 66 : e.type === 'soldier' ? 54 : 46;
    const barY =
      sy -
      e.z -
      (e.type === 'triceratops'
        ? 98
        : e.type === 'punk' || e.type === 'soldier'
          ? 124
          : 84);
    ctx.fillStyle = '#140d0a';
    ctx.fillRect(sx - barW / 2 - 1, barY - 1, barW + 2, 7);
    ctx.fillStyle = '#4c1d1d';
    ctx.fillRect(sx - barW / 2, barY, barW, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(sx - barW / 2, barY, barW * Math.max(0, e.hp / e.maxHp), 5);
  }
}

function drawSoldier(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getSoldierSpriteSheet();
  if (sheet?.ready) {
    const moving = Math.hypot(e.vx, e.vy) > 18;
    let pose = sheet.poses.stand;
    if (e.state === 'attack') {
      pose = sheet.poses.slash;
    } else if (e.state === 'windup' || e.state === 'hurt' || e.state === 'knockdown' || e.state === 'dead') {
      pose = sheet.poses.windup;
    } else if (e.state === 'approach' || (e.state === 'circle' && moving)) {
      pose = sheet.poses.charge;
    } else {
      pose = sheet.poses.stand;
    }

    const targetH = 118;
    const drawScale = targetH / pose.height;
    const drawW = pose.width * drawScale;
    const drawH = targetH;

    let offsetX = 0;
    let offsetY = 0;
    let tilt = 0;
    if (e.state === 'approach' || (e.state === 'circle' && moving)) {
      const stride = e.animTime * 10.5;
      offsetY = -Math.abs(Math.sin(stride)) * 4;
      tilt = Math.sin(stride) * 0.045 + 0.04;
    } else if (e.state === 'windup') {
      offsetX = -6;
      tilt = -0.09;
    } else if (e.state === 'attack') {
      offsetX = 12;
      tilt = 0.08;
    } else if (e.state === 'hurt') {
      offsetX = -7;
      tilt = -0.15;
    } else {
      const breath = Math.sin(e.animTime * 4.0);
      offsetY = breath * 1.5;
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.rotate(tilt);
    const dx = -drawW * pose.anchorX;
    const dy = -drawH * pose.anchorY;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

    // Metallic comic blade slash arc during knife lunge
    if (e.state === 'attack') {
      drawComicSlashArc(
        ctx,
        dx + drawW * 0.86,
        dy + drawH * 0.45,
        36,
        -0.95,
        0.7,
        '#e2e8f0',
        '#ffffff'
      );
    }
    ctx.restore();
    return;
  }

  // Instant-load procedural fallback silhouette
  ctx.fillStyle = flash ? '#ffffff' : '#ca8a04';
  ctx.fillRect(-20, -96, 40, 52);
  ctx.strokeRect(-20, -96, 40, 52);
  ctx.fillStyle = flash ? '#ffffff' : '#e2a37a';
  ctx.beginPath();
  ctx.arc(0, -106, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawPunk(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getPunkSpriteSheet();
  if (sheet?.ready) {
    const moving = Math.hypot(e.vx, e.vy) > 18;
    let pose = sheet.poses.guard;
    if (e.state === 'hurt' || e.state === 'knockdown' || e.state === 'dead') {
      pose = sheet.poses.hurt;
    } else if (e.state === 'attack') {
      pose = sheet.poses.punch;
    } else if (e.state === 'approach' || (e.state === 'circle' && moving)) {
      pose = sheet.poses.walk;
    } else {
      pose = sheet.poses.guard;
    }

    const targetH = 116;
    const drawScale = targetH / pose.height;
    const drawW = pose.width * drawScale;
    const drawH = targetH;

    let offsetX = 0;
    let offsetY = 0;
    let tilt = 0;
    if (e.state === 'approach' || (e.state === 'circle' && moving)) {
      const stride = e.animTime * 11.5;
      offsetY = -Math.abs(Math.sin(stride)) * 4.5;
      tilt = Math.sin(stride) * 0.05 + 0.03;
    } else if (e.state === 'windup') {
      offsetX = -6;
      tilt = -0.08;
    } else if (e.state === 'attack') {
      offsetX = 11;
      tilt = 0.06;
    } else if (e.state === 'hurt') {
      offsetX = -5;
      tilt = -0.12;
    } else {
      const breath = Math.sin(e.animTime * 4.4);
      offsetY = breath * 1.4;
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.rotate(tilt);
    const dx = -drawW * pose.anchorX;
    const dy = -drawH * pose.anchorY;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

    if (e.state === 'attack') {
      drawComicSlashArc(ctx, dx + drawW * 0.88, dy + drawH * 0.28, 28, -0.5, 0.5, '#fb923c', '#fffbeb');
    }
    ctx.restore();
    return;
  }

  // Instant-load procedural fallback silhouette
  ctx.fillStyle = flash ? '#ffffff' : '#334155';
  ctx.fillRect(-16, -92, 32, 48);
  ctx.strokeRect(-16, -92, 32, 48);
  ctx.fillStyle = flash ? '#ffffff' : '#e2a37a';
  ctx.beginPath();
  ctx.arc(0, -102, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/* ============================================================================
 * 1. VELOCIRAPTOR — Crouched Aggressive Hunter, Tiger Stripes, Sickle Claw
 * ========================================================================== */

function drawUploadedRaptorSprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  poses: Record<RaptorPoseKey, ExtractedRaptorPose>,
  flash: boolean
): void {
  const moving = Math.hypot(e.vx, e.vy) > 15;

  // Map each gameplay state to its exact matching pose on the 4-pose sheet
  let poseKey: RaptorPoseKey = 'stalk';
  if (e.state === 'hurt' || e.state === 'knockdown' || e.state === 'dead' || e.state === 'getup') {
    poseKey = 'hurt';
  } else if (e.state === 'attack' || e.state === 'windup') {
    poseKey = 'slash';
  } else if (e.state === 'approach' && moving) {
    poseKey = 'leap';
  } else {
    poseKey = 'stalk';
  }

  const pose = poses[poseKey];
  // Proportional height relative to the 108px hero (~86px crouched stalk, ~96px leaping/rearing)
  const targetH = poseKey === 'stalk' ? 84 : poseKey === 'leap' ? 98 : 94;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;
  let extraScaleX = 1;
  let extraScaleY = 1;

  if (e.state === 'approach' && moving) {
    const stride = e.animTime * 15;
    offsetY = -Math.abs(Math.sin(stride)) * 6.5;
    tilt = Math.sin(stride) * 0.075 + 0.04;
    extraScaleX = 1 + Math.cos(stride * 2) * 0.03;
    extraScaleY = 1 - Math.cos(stride * 2) * 0.025;
  } else if (e.state === 'circle' || e.state === 'idle') {
    const prowl = e.animTime * (moving ? 12 : 4.8);
    offsetY = moving ? -Math.abs(Math.sin(prowl)) * 3.5 : 0;
    tilt = moving ? Math.sin(prowl) * 0.05 : 0;
    extraScaleY = 1 + Math.sin(prowl) * 0.02;
  } else if (e.state === 'windup') {
    // Coiled tense crouch telegraph before lunging!
    offsetX = -6 + Math.sin(e.animTime * 48) * 2;
    offsetY = 5;
    tilt = -0.1;
    extraScaleX = 1.07;
    extraScaleY = 0.91;
  } else if (e.state === 'attack') {
    offsetX = 12;
    offsetY = -4;
    tilt = 0.14;
    extraScaleX = 1.06;
  } else if (e.state === 'hurt') {
    offsetX = -6;
    tilt = -0.14;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);
  ctx.scale(extraScaleX, extraScaleY);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Subtle predator attack claw slash smear on lunge
  if (e.state === 'attack' && !flash) {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(34, -46, 26, -0.7, 0.55);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(38, -44, 30, -0.65, 0.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawVelociraptor(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getRaptorSpriteSheet();
  if (sheet?.ready) {
    drawUploadedRaptorSprite(ctx, e, sheet.poses, flash);
    return;
  }

  const moving = Math.hypot(e.vx, e.vy) > 15;
  const run = moving ? Math.sin(e.animTime * 16) : Math.sin(e.animTime * 4) * 0.18;
  const tailWave = Math.sin(e.animTime * 11) * 7;
  const crouch = e.state === 'windup' ? 10 : 0;
  const lunge = e.state === 'attack' ? 15 : 0;
  const jawOpen =
    e.state === 'attack' ? 0.56 : e.state === 'windup' ? 0.36 : 0.08 + Math.abs(run) * 0.06;

  const bodyGrad = makeGrad(
    ctx,
    -15,
    -58,
    18,
    -16,
    [
      [0, '#e38735'],
      [0.52, '#bd5c1d'],
      [1, '#753112'],
    ],
    flash
  );
  const darkHide = makeGrad(
    ctx,
    -15,
    -52,
    10,
    -10,
    [
      [0, '#964716'],
      [1, '#4f200c'],
    ],
    flash
  );
  const bellyGrad = makeGrad(
    ctx,
    0,
    -35,
    0,
    -18,
    [
      [0, '#f3d293'],
      [1, '#c79753'],
    ],
    flash
  );

  // 1. Long Counter-Balancing Undulating Tail (bezierCurveTo)
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-16, -37 + crouch);
  ctx.bezierCurveTo(-40, -44 + crouch + tailWave * 0.4, -64, -42 + tailWave, -86, -34 + tailWave * 1.2);
  ctx.bezierCurveTo(-64, -27 + tailWave * 0.7, -38, -24 + crouch, -14, -23 + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tail tiger stripes
  if (!flash) {
    ctx.strokeStyle = '#3d1c0c';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 4; i++) {
      const tx = -28 - i * 13;
      const ty = -37 + crouch * (1 - i * 0.2) + tailWave * (0.25 + i * 0.2);
      ctx.beginPath();
      ctx.moveTo(tx, ty - 3);
      ctx.lineTo(tx - 4, ty + 6);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // 2. Far Digitigrade Hind Leg
  ctx.save();
  ctx.translate(-8, -26 + crouch);
  ctx.rotate(-run * 0.55);
  drawRaptorLeg(ctx, darkHide, flash);
  ctx.restore();

  // 3. Muscular Crouched Predator Torso
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -32 + crouch);
  ctx.bezierCurveTo(-18, -48 + crouch, 6, -50 + crouch, 22, -38 + crouch);
  ctx.bezierCurveTo(25, -26 + crouch, 12, -18 + crouch, -8, -20 + crouch);
  ctx.bezierCurveTo(-18, -21 + crouch, -24, -25 + crouch, -22, -32 + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pale cream underbelly + reptile tiger stripes along back
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.moveTo(-12, -22 + crouch);
  ctx.bezierCurveTo(-2, -18 + crouch, 14, -20 + crouch, 20, -29 + crouch);
  ctx.bezierCurveTo(10, -27 + crouch, -2, -26 + crouch, -12, -22 + crouch);
  ctx.closePath();
  ctx.fill();

  if (!flash) {
    ctx.fillStyle = '#3d1c0c';
    for (const sx of [-12, -3, 6, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx, -44 + crouch);
      ctx.quadraticCurveTo(sx - 5, -37 + crouch, sx - 2, -30 + crouch);
      ctx.quadraticCurveTo(sx + 2, -36 + crouch, sx + 4, -43 + crouch);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 4. Near Muscular Hind Leg with Razor Curved Sickle Claw
  ctx.save();
  ctx.translate(2, -27 + crouch);
  ctx.rotate(run * 0.62);
  drawRaptorLeg(ctx, bodyGrad, flash);
  ctx.restore();

  // 5. Slashing Hooked Forearms
  ctx.save();
  ctx.translate(16 + lunge * 0.35, -31 + crouch);
  ctx.rotate(e.state === 'attack' ? -0.65 : 0.25 + run * 0.2);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.bezierCurveTo(9, -1, 15, 4, 17, 10);
  ctx.lineTo(11, 13);
  ctx.bezierCurveTo(8, 8, 3, 6, -3, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Razor foreclaws
  ctx.fillStyle = '#f8f1df';
  ctx.beginPath();
  ctx.moveTo(15, 9);
  ctx.lineTo(24, 14);
  ctx.lineTo(14, 13);
  ctx.lineTo(20, 19);
  ctx.lineTo(11, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. S-Curved Muscular Neck & Toothed Raptor Skull
  const hx = 28 + lunge;
  const hy = -53 + crouch;

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(12, -41 + crouch);
  ctx.bezierCurveTo(18, -51 + crouch, 21, hy + 2, hx, hy + 2);
  ctx.lineTo(hx + 4, hy + 16);
  ctx.bezierCurveTo(22, -32 + crouch, 18, -28 + crouch, 12, -26 + crouch);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head + Articulated Hinged Jaw
  ctx.save();
  ctx.translate(hx, hy + 7);

  // Lower jaw hinged open during windup/attack
  ctx.save();
  ctx.translate(2, 5);
  ctx.rotate(jawOpen);
  ctx.fillStyle = darkHide;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.bezierCurveTo(8, -1, 20, -1, 28, 2);
  ctx.bezierCurveTo(22, 8, 8, 8, -4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Lower razor teeth
  ctx.fillStyle = '#fff9eb';
  for (let tx = 6; tx <= 22; tx += 5) {
    ctx.beginPath();
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx + 2, -5.5);
    ctx.lineTo(tx + 4, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Mouth cavity crimson interior
  if (jawOpen > 0.16 && !flash) {
    ctx.fillStyle = '#881322';
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(26, 4);
    ctx.lineTo(20, 13 + jawOpen * 12);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Upper Raptor Snout & Bony Brow Crest
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.bezierCurveTo(-4, -8, 6, -12, 16, -8);
  ctx.bezierCurveTo(25, -6, 32, -3, 33, 4);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper serrated teeth
  ctx.fillStyle = '#fff9eb';
  for (let tx = 8; tx <= 27; tx += 5) {
    ctx.beginPath();
    ctx.moveTo(tx, 4);
    ctx.lineTo(tx + 2, 9.5);
    ctx.lineTo(tx + 4, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Fierce slit eye & nostril
  ctx.fillStyle = e.state === 'windup' ? '#ff3b30' : '#fde047';
  ctx.beginPath();
  ctx.ellipse(9, -3, 3.8, 3.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(9.2, -5.8, 1.6, 5.5);
  ctx.fillRect(25, -2.5, 2.8, 1.8);

  ctx.restore();
}

function drawRaptorLeg(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  flash: boolean
): void {
  // Powerful muscular thigh + reverse-jointed shin
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.bezierCurveTo(-13, 6, -7, 15, -2, 16);
  ctx.lineTo(-7, 23);
  ctx.lineTo(2, 26);
  ctx.lineTo(9, 25);
  ctx.lineTo(4, 15);
  ctx.bezierCurveTo(10, 9, 9, -2, 4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved razor sickle claw raised aggressively!
  ctx.fillStyle = flash ? '#ffffff' : '#f8f0dc';
  ctx.beginPath();
  ctx.moveTo(5, 22);
  ctx.bezierCurveTo(11, 15, 18, 16, 19, 24);
  ctx.bezierCurveTo(15, 21, 11, 21, 8, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/* ============================================================================
 * 2. DILOPHOSAURUS — Vibrant Flaring Venomous Neck Frill & Acid Spit
 * ========================================================================== */

function drawUploadedDilophosaurusSprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  poses: Record<DilophosaurusPoseKey, ExtractedPose>,
  flash: boolean
): void {
  const moving = Math.hypot(e.vx, e.vy) > 12;

  let poseKey: DilophosaurusPoseKey = 'walk';
  if (e.state === 'attack') {
    poseKey = 'spit';
  } else if (
    e.state === 'windup' ||
    e.state === 'hurt' ||
    e.state === 'knockdown' ||
    e.state === 'dead' ||
    e.state === 'getup'
  ) {
    poseKey = 'hurt';
  } else {
    poseKey = 'walk';
  }

  const pose = poses[poseKey];
  const targetH = poseKey === 'spit' ? 106 : poseKey === 'hurt' ? 100 : 94;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;
  let extraScaleX = 1;
  let extraScaleY = 1;

  if (e.state === 'windup') {
    // Shaking neck-frill flare telegraph while charging venom!
    offsetX = -3 + Math.sin(e.animTime * 46) * 2.2;
    tilt = -0.06;
    extraScaleX = 1.05;
  } else if (e.state === 'attack') {
    offsetX = 10;
    tilt = 0.08;
    extraScaleX = 1.04;
  } else if (e.state === 'hurt') {
    offsetX = -6;
    tilt = -0.15;
  } else if (moving) {
    const stride = e.animTime * 12.5;
    offsetY = -Math.abs(Math.sin(stride)) * 5;
    tilt = Math.sin(stride) * 0.06;
  } else {
    const breath = Math.sin(e.animTime * 4.2);
    extraScaleY = 1 + breath * 0.02;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);
  ctx.scale(extraScaleX, extraScaleY);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Pulsing neon-green venom charge glow right inside the open jaws during windup!
  if (e.state === 'windup' && !flash) {
    const pulse = 6 + Math.sin(e.animTime * 30) * 2.4;
    ctx.fillStyle = 'rgba(132, 204, 22, 0.42)';
    ctx.beginPath();
    ctx.arc(28, -76, pulse * 1.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.arc(28, -76, pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawDilophosaurus(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getDilophosaurusSpriteSheet();
  if (sheet?.ready) {
    drawUploadedDilophosaurusSprite(ctx, e, sheet.poses, flash);
    return;
  }

  const moving = Math.hypot(e.vx, e.vy) > 12;
  const step = moving ? Math.sin(e.animTime * 11) : Math.sin(e.animTime * 4) * 0.15;
  const tailSway = Math.sin(e.animTime * 8) * 6;
  const flaring = e.state === 'windup' || e.state === 'attack';

  const bodyGrad = makeGrad(
    ctx,
    -15,
    -68,
    18,
    -15,
    [
      [0, '#3ca374'],
      [0.52, '#216b4d'],
      [1, '#103b2c'],
    ],
    flash
  );
  const darkGrad = makeGrad(
    ctx,
    -10,
    -50,
    10,
    0,
    [
      [0, '#1d5c42'],
      [1, '#0c2b1f'],
    ],
    flash
  );
  const crestGrad = makeGrad(
    ctx,
    12,
    -74,
    28,
    -56,
    [
      [0, '#facc15'],
      [0.45, '#ef4444'],
      [1, '#991b1b'],
    ],
    flash
  );

  // 1. Long Sinuous Tail
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-14, -36);
  ctx.bezierCurveTo(-36, -32 + tailSway * 0.4, -56, -42 + tailSway, -76, -35 + tailSway);
  ctx.bezierCurveTo(-55, -24 + tailSway * 0.6, -34, -20, -12, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Far Leg
  ctx.save();
  ctx.translate(-7, -27);
  ctx.rotate(-step * 0.42);
  drawDiloLeg(ctx, darkGrad);
  ctx.restore();

  // 3. Lithe Reptile Torso
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-19, -32);
  ctx.bezierCurveTo(-16, -49, 4, -52, 18, -39);
  ctx.bezierCurveTo(22, -26, 12, -17, -6, -19);
  ctx.bezierCurveTo(-16, -20, -21, -26, -19, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chartreuse belly highlight & mottled scales
  if (!flash) {
    ctx.fillStyle = '#a7e09b';
    ctx.beginPath();
    ctx.ellipse(2, -23, 13, 5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f3626';
    for (const [mx, my] of [
      [-9, -38],
      [-1, -42],
      [7, -37],
    ]) {
      ctx.beginPath();
      ctx.ellipse(mx, my, 4, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Near Leg
  ctx.save();
  ctx.translate(4, -27);
  ctx.rotate(step * 0.42);
  drawDiloLeg(ctx, bodyGrad);
  ctx.restore();

  // Small clawed forearms
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(13, -34);
  ctx.quadraticCurveTo(22, -31, 25, -24);
  ctx.lineTo(19, -22);
  ctx.quadraticCurveTo(16, -27, 10, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 5. Curved Upright Neck
  const hx = 19;
  const hy = -60;
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(6, -42);
  ctx.bezierCurveTo(9, -53, 12, hy + 2, hx - 2, hy + 2);
  ctx.lineTo(hx + 8, hy + 14);
  ctx.bezierCurveTo(18, -40, 17, -34, 13, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. VIBRANT NECK FRILL — Flares wide open with ribbed membrane when spitting acid!
  ctx.save();
  ctx.translate(hx - 2, hy + 10);
  if (flaring) {
    const tremor = Math.sin(e.animTime * 46) * 2.4;
    const frillGrad = makeGrad(
      ctx,
      -26,
      -26,
      16,
      26,
      [
        [0, '#fde047'],
        [0.35, '#f97316'],
        [0.72, '#dc2626'],
        [1, '#7f1d1d'],
      ],
      flash
    );

    // Back scalloped frill wing
    ctx.fillStyle = frillGrad;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-18, -32 - tremor, -30, -18, -24 - tremor, 0);
    ctx.bezierCurveTo(-30, 18, -16, 32 + tremor, 0, 16);
    ctx.bezierCurveTo(10, 24 + tremor, 20, 12, 16, 0);
    ctx.bezierCurveTo(20, -14, 10, -28 - tremor, 0, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Radial frill cartilage ribs & vivid neon-acid eyespots
    if (!flash) {
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 1.6;
      for (let a = -2.3; a <= 2.3; a += 0.58) {
        ctx.beginPath();
        ctx.moveTo(-2, 4);
        ctx.lineTo(-2 + Math.cos(a) * 20, 4 + Math.sin(a) * 22);
        ctx.stroke();
      }
      ctx.fillStyle = '#a3e635';
      for (const [ex, ey] of [
        [-14, -10],
        [-16, 4],
        [-12, 16],
      ]) {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
    }
  } else {
    // Folded crimson collar ruff when idle/patrolling
    ctx.fillStyle = crestGrad;
    ctx.beginPath();
    ctx.moveTo(-1, -4);
    ctx.bezierCurveTo(-12, -10, -15, 2, -10, 12);
    ctx.lineTo(1, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 7. Head, Twin Parabolic Crests & Dripping Acid Jaw
  ctx.save();
  ctx.translate(hx, hy + 4);

  // Lower jaw opening wide when spitting
  ctx.save();
  ctx.translate(2, 6);
  ctx.rotate(flaring ? 0.52 : 0.08);
  ctx.fillStyle = darkGrad;
  ctx.beginPath();
  ctx.moveTo(-3, -2);
  ctx.lineTo(24, 1);
  ctx.bezierCurveTo(18, 8, 6, 8, -4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Glowing green acid pool inside open mouth
  if (flaring && !flash) {
    const acidR = 6.5 + Math.sin(e.animTime * 32) * 2;
    ctx.fillStyle = 'rgba(132, 204, 22, 0.45)';
    ctx.beginPath();
    ctx.arc(21, 9, acidR * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.arc(20, 9, acidR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twin bright cranial crests
  ctx.fillStyle = crestGrad;
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.bezierCurveTo(2, -16, 14, -15, 19, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper snout
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.bezierCurveTo(-4, -6, 8, -8, 17, -4);
  ctx.bezierCurveTo(24, -2, 29, 1, 29, 6);
  ctx.lineTo(-2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Needle teeth
  ctx.fillStyle = '#fff9eb';
  for (let tx = 8; tx <= 24; tx += 5) {
    ctx.beginPath();
    ctx.moveTo(tx, 6);
    ctx.lineTo(tx + 1.5, 10.5);
    ctx.lineTo(tx + 3, 6);
    ctx.closePath();
    ctx.fill();
  }

  // Eye
  ctx.fillStyle = flaring ? '#a3e635' : '#fde047';
  ctx.beginPath();
  ctx.arc(8, -1, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(8.3, -3.5, 1.5, 4.8);

  ctx.restore();
}

function drawDiloLeg(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.bezierCurveTo(-10, 7, -5, 14, -2, 16);
  ctx.lineTo(-5, 25);
  ctx.lineTo(7, 27);
  ctx.lineTo(4, 16);
  ctx.bezierCurveTo(8, 10, 8, 0, 4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/* ============================================================================
 * 3. TRICERATOPS — Heavy Armored Tank, Wide Scalloped Frill & Three Ivory Horns
 * ========================================================================== */

function drawUploadedTriceratopsSprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  poses: Record<TriceratopsPoseKey, ExtractedPose>,
  flash: boolean
): void {
  const moving = Math.hypot(e.vx, e.vy) > 12;

  let poseKey: TriceratopsPoseKey = 'stand';
  if (e.state === 'hurt' || e.state === 'knockdown' || e.state === 'dead' || e.state === 'getup') {
    poseKey = 'hurt';
  } else if (e.state === 'charge') {
    poseKey = 'charge';
  } else if (e.state === 'chargeWindup') {
    poseKey = 'windup';
  } else {
    poseKey = 'stand';
  }

  const pose = poses[poseKey];
  // Heavy tank scale (~112px tall, massive bulk compared to hero and raptors)
  const targetH = poseKey === 'charge' ? 104 : 114;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;
  let extraScaleX = 1;
  let extraScaleY = 1;

  if (e.state === 'charge') {
    const gallop = e.animTime * 22;
    offsetX = 8;
    offsetY = -Math.abs(Math.sin(gallop)) * 6;
    tilt = Math.sin(gallop) * 0.055 + 0.04;
    extraScaleX = 1.05;
  } else if (e.state === 'chargeWindup') {
    // Pawing & snorting tense telegraph before high-speed charge!
    offsetX = -5 + Math.sin(e.animTime * 42) * 2.5;
    offsetY = -Math.max(0, Math.sin(e.animTime * 15)) * 5;
    tilt = -0.05;
    extraScaleX = 1.04;
    extraScaleY = 0.96;
  } else if (moving) {
    const lumber = e.animTime * 9;
    offsetY = -Math.abs(Math.sin(lumber)) * 3.5;
    tilt = Math.sin(lumber) * 0.035;
  } else if (e.state === 'hurt') {
    offsetX = -6;
    tilt = -0.09;
  } else {
    const breath = Math.sin(e.animTime * 3.8);
    extraScaleY = 1 + breath * 0.016;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);
  ctx.scale(extraScaleX, extraScaleY);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Kinetic charge speed-streaks flashing off the lowered horns during charge!
  if (e.state === 'charge' && !flash) {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(42, -52);
    ctx.lineTo(74, -56);
    ctx.moveTo(38, -36);
    ctx.lineTo(68, -38);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawTriceratops(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getTriceratopsSpriteSheet();
  if (sheet?.ready) {
    drawUploadedTriceratopsSprite(ctx, e, sheet.poses, flash);
    return;
  }

  const charging = e.state === 'charge';
  const windup = e.state === 'chargeWindup';
  const stomp = Math.sin(e.animTime * (charging ? 24 : 8));
  const pawLift = windup ? Math.max(0, Math.sin(e.animTime * 16)) * 9 : 0;
  const headDrop = charging || windup ? 11 : 0;

  const hideGrad = makeGrad(
    ctx,
    -30,
    -74,
    25,
    -15,
    [
      [0, '#be5c3e'],
      [0.48, '#8a3925'],
      [1, '#4f1e13'],
    ],
    flash
  );
  const darkHide = makeGrad(
    ctx,
    -30,
    -60,
    20,
    0,
    [
      [0, '#6e2c1c'],
      [1, '#3b150d'],
    ],
    flash
  );
  const frillGrad = makeGrad(
    ctx,
    -18,
    -36,
    18,
    18,
    [
      [0, '#df7c47'],
      [0.5, '#a84429'],
      [1, '#5e2114'],
    ],
    flash
  );
  const hornGrad = makeGrad(
    ctx,
    0,
    -26,
    46,
    0,
    [
      [0, '#c8b388'],
      [0.5, '#f5ecd7'],
      [1, '#ffffff'],
    ],
    flash
  );

  // 1. Thick Counter-Tail
  const tailBob = Math.sin(e.animTime * 7) * 4;
  ctx.fillStyle = darkHide;
  ctx.beginPath();
  ctx.moveTo(-40, -44);
  ctx.bezierCurveTo(-58, -42, -72, -32 + tailBob, -84, -22 + tailBob);
  ctx.bezierCurveTo(-68, -18 + tailBob, -54, -22, -36, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Far Pillar Legs
  for (const [lx, phase] of [
    [-30, -1],
    [12, 1],
  ]) {
    ctx.save();
    ctx.translate(lx, -30);
    ctx.rotate(stomp * 0.25 * phase);
    drawTrikeLeg(ctx, darkHide, flash);
    ctx.restore();
  }

  // 3. Massive Armored Barrel Torso
  ctx.fillStyle = hideGrad;
  ctx.beginPath();
  ctx.moveTo(-46, -40);
  ctx.bezierCurveTo(-42, -70, -8, -78, 22, -64);
  ctx.bezierCurveTo(36, -54, 38, -32, 24, -20);
  ctx.bezierCurveTo(4, -14, -28, -16, -42, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heavy muscular shoulder & rib folds + dorsal armor bumps
  if (!flash) {
    ctx.strokeStyle = 'rgba(42, 14, 8, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -62);
    ctx.quadraticCurveTo(-22, -45, -14, -32);
    ctx.moveTo(4, -60);
    ctx.quadraticCurveTo(0, -44, 8, -30);
    ctx.stroke();
    // Warm sunlit ridge highlight along spine
    ctx.strokeStyle = 'rgba(248, 180, 120, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, -56);
    ctx.quadraticCurveTo(-8, -70, 18, -60);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // 4. Near Heavy Pillar Legs (front leg paws the ground during charge windup!)
  ctx.save();
  ctx.translate(-22, -29);
  ctx.rotate(-stomp * 0.28);
  drawTrikeLeg(ctx, hideGrad, flash);
  ctx.restore();

  ctx.save();
  ctx.translate(20, -29 - pawLift);
  ctx.rotate(windup ? -0.35 : stomp * 0.32);
  drawTrikeLeg(ctx, hideGrad, flash);
  ctx.restore();

  // 5. WIDE SCALLOPED HEAD SHIELD FRILL & THREE IVORY HORNS
  ctx.save();
  ctx.translate(31, -50 + headDrop);
  ctx.rotate(headDrop * 0.03);

  // Scalloped Armored Shield Crest (bezierCurveTo epoccipital spikes around rim)
  ctx.fillStyle = frillGrad;
  ctx.beginPath();
  ctx.moveTo(-10, 10);
  ctx.bezierCurveTo(-24, 0, -26, -20, -14, -34);
  ctx.quadraticCurveTo(-8, -39, -3, -33);
  ctx.quadraticCurveTo(4, -39, 9, -30);
  ctx.quadraticCurveTo(16, -32, 15, -21);
  ctx.bezierCurveTo(18, -10, 12, 8, -2, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bold frill war-paint markings
  if (!flash) {
    ctx.fillStyle = '#e6a55c';
    ctx.beginPath();
    ctx.ellipse(-9, -15, 5, 8, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Far brow horn (behind snout for 3D depth)
  ctx.fillStyle = flash ? '#ffffff' : '#c7b590';
  ctx.beginPath();
  ctx.moveTo(6, -16);
  ctx.bezierCurveTo(22, -24, 36, -28, 46, -32);
  ctx.bezierCurveTo(34, -20, 22, -13, 10, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heavy Armored Skull & Hooked Beak
  ctx.fillStyle = hideGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.bezierCurveTo(8, -16, 22, -10, 34, -2);
  ctx.bezierCurveTo(38, 4, 36, 12, 28, 15);
  ctx.bezierCurveTo(16, 17, 2, 16, -8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Near Primary Curved Ivory Brow Horn
  ctx.fillStyle = hornGrad;
  ctx.beginPath();
  ctx.moveTo(2, -13);
  ctx.bezierCurveTo(18, -20, 34, -23, 51, -26);
  ctx.bezierCurveTo(37, -13, 22, -6, 7, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Third Ivory Nose Horn
  ctx.fillStyle = hornGrad;
  ctx.beginPath();
  ctx.moveTo(24, -4);
  ctx.bezierCurveTo(30, -12, 36, -15, 40, -18);
  ctx.bezierCurveTo(37, -9, 34, -2, 30, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fierce Brow & Glowing Charge Eye
  ctx.fillStyle = charging || windup ? '#ff2a2a' : '#fde047';
  ctx.beginPath();
  ctx.arc(11, -1, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(5, -6);
  ctx.lineTo(16, -3);
  ctx.stroke();

  ctx.restore();
}

function drawTrikeLeg(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  flash: boolean
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.bezierCurveTo(-13, 8, -12, 20, -10, 30);
  ctx.lineTo(11, 30);
  ctx.bezierCurveTo(13, 20, 13, 7, 10, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Three armored ivory toenails
  if (!flash) {
    ctx.fillStyle = '#e8dcc0';
    for (const tx of [-5, 1, 7]) {
      ctx.beginPath();
      ctx.arc(tx, 29, 3, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
  }
}

/* ============================================================================
 * 4. PTERANODON — Wide Leathery Wingspan, Membrane Folds & Pointed Head Crest
 * ========================================================================== */

function drawUploadedPteranodonSprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  poses: Record<PteranodonPoseKey, ExtractedPose>,
  flash: boolean
): void {
  let poseKey: PteranodonPoseKey = 'hoverUp';
  if (e.state === 'hurt' || e.state === 'knockdown' || e.state === 'dead' || e.state === 'getup') {
    poseKey = 'hurt';
  } else if (e.state === 'swoop') {
    poseKey = 'swoop';
  } else if (e.state === 'swoopWindup') {
    poseKey = 'hoverDown';
  } else {
    // Smooth 2-frame flapping cycle between wings-up and wings-down!
    poseKey = Math.sin(e.animTime * 9.5) >= 0 ? 'hoverUp' : 'hoverDown';
  }

  const pose = poses[poseKey];
  const targetH = poseKey === 'swoop' ? 104 : 112;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;

  if (e.state === 'swoop') {
    offsetX = 6;
    tilt = 0.12;
  } else if (e.state === 'swoopWindup') {
    // Screeching dive lock-on tremble
    offsetY = -6 + Math.sin(e.animTime * 40) * 2;
    tilt = -0.14;
  } else if (e.state === 'hurt') {
    tilt = -0.22;
  } else {
    // Graceful aerial hover bob synced to wingbeats
    offsetY = Math.sin(e.animTime * 9.5) * 6;
    tilt = Math.cos(e.animTime * 9.5) * 0.06;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Diagonal dive-attack wind streaks during swoop!
  if (e.state === 'swoop' && !flash) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 243, 176, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(-16, -34);
    ctx.moveTo(-36, -68);
    ctx.lineTo(-8, -48);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawPteranodon(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getPteranodonSpriteSheet();
  if (sheet?.ready) {
    drawUploadedPteranodonSprite(ctx, e, sheet.poses, flash);
    return;
  }

  const diving = e.state === 'swoop';
  const windup = e.state === 'swoopWindup';
  const flap = diving
    ? -0.45 + Math.sin(e.animTime * 9) * 0.25
    : Math.sin(e.animTime * 13.5);
  const wingTipY = flap * 38;

  const nearWingGrad = makeGrad(
    ctx,
    -50,
    -40,
    18,
    24,
    [
      [0, '#e07a38'],
      [0.52, '#b34320'],
      [1, '#692110'],
    ],
    flash
  );
  const farWingGrad = makeGrad(
    ctx,
    -35,
    -50,
    15,
    10,
    [
      [0, '#96381a'],
      [1, '#4f180b'],
    ],
    flash
  );
  const bodyGrad = makeGrad(
    ctx,
    -15,
    -24,
    18,
    0,
    [
      [0, '#e89d54'],
      [0.6, '#ba6027'],
      [1, '#753312'],
    ],
    flash
  );
  const beakGrad = makeGrad(
    ctx,
    14,
    -22,
    52,
    -6,
    [
      [0, '#f3d185'],
      [0.6, '#d99c43'],
      [1, '#965c1f'],
    ],
    flash
  );

  ctx.save();
  if (diving) ctx.rotate(0.42);
  else if (windup) ctx.rotate(-0.18);

  // 1. Far Sweeping Leathery Wing (bezierCurveTo membrane scallops)
  ctx.fillStyle = farWingGrad;
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.bezierCurveTo(-18, -32 - wingTipY * 0.55, -38, -44 - wingTipY * 0.9, -54, -36 - wingTipY);
  ctx.bezierCurveTo(-36, -24 - wingTipY * 0.5, -22, -20 - wingTipY * 0.3, -10, -18);
  ctx.bezierCurveTo(-2, -20, 6, -22, 12, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Compact Muscular Body & Grasping Talons
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -10);
  ctx.bezierCurveTo(-16, -22, 6, -23, 18, -14);
  ctx.bezierCurveTo(14, -4, -6, -1, -22, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tucked predatory claws (extend down during dive swoop)
  ctx.fillStyle = flash ? '#ffffff' : '#d6a469';
  const talonY = diving ? 5 : -2;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-22, talonY);
  ctx.lineTo(-14, talonY + 3);
  ctx.lineTo(-8, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Pointed Aerodynamic Head Crest & Razor Beak
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(10, -19);
  ctx.bezierCurveTo(-4, -27, -18, -32, -27, -33); // Long sharp crest!
  ctx.bezierCurveTo(-12, -22, 2, -14, 18, -11);
  ctx.lineTo(22, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper Razor Beak
  ctx.fillStyle = beakGrad;
  ctx.beginPath();
  ctx.moveTo(16, -20);
  ctx.bezierCurveTo(30, -17, 44, -14, 54, -10);
  ctx.lineTo(17, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower Beak (opens in a screech on windup / swoop!)
  ctx.save();
  ctx.translate(17, -10);
  ctx.rotate(windup || diving ? 0.34 : 0.04);
  ctx.fillStyle = flash ? '#ffffff' : '#b87c32';
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(34, 1);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Eye
  ctx.fillStyle = windup ? '#ff3b30' : '#fef08a';
  ctx.beginPath();
  ctx.arc(17, -15, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(17.5, -17, 1.3, 4);

  // 4. Near Wide Wing with Folded Membrane Veins & Leading Wing Finger
  ctx.fillStyle = nearWingGrad;
  ctx.beginPath();
  ctx.moveTo(-4, -11);
  // Leading wing bone arm to tip
  ctx.bezierCurveTo(-18, -22 + wingTipY * 0.45, -42, -32 + wingTipY * 0.85, -66, -18 + wingTipY);
  // Scalloped leathery trailing edge folds
  ctx.bezierCurveTo(-48, -6 + wingTipY * 0.65, -36, 4 + wingTipY * 0.45, -24, -4 + wingTipY * 0.3);
  ctx.bezierCurveTo(-16, 4 + wingTipY * 0.2, -6, 2, 6, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Membrane fold shadow veins & warm bone highlight
  if (!flash) {
    ctx.strokeStyle = 'rgba(72, 20, 10, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, -15 + wingTipY * 0.25);
    ctx.quadraticCurveTo(-24, -4 + wingTipY * 0.35, -34, -2 + wingTipY * 0.45);
    ctx.moveTo(-26, -20 + wingTipY * 0.52);
    ctx.quadraticCurveTo(-38, -8 + wingTipY * 0.6, -48, -6 + wingTipY * 0.68);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -13);
    ctx.quadraticCurveTo(-34, -26 + wingTipY * 0.65, -60, -18 + wingTipY * 0.94);
    ctx.stroke();
  }

  ctx.restore();
}

/* ============================================================================
 * 5. APEX T-REX BOSS — Colossal 2x Scale, Dark Dorsal Scales, Huge Fangs, Stomp Cracks
 * ========================================================================== */

function drawUploadedTRexSprite(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  poses: Record<TRexPoseKey, ExtractedPose>,
  flash: boolean
): void {
  const walking = Math.hypot(e.vx, e.vy) > 15;

  let poseKey: TRexPoseKey = 'stand';
  if (e.state === 'roar' || e.state === 'hurt' || e.state === 'dead') {
    poseKey = 'roar';
  } else if (e.state === 'windup' || e.state === 'attack') {
    poseKey = 'bite';
  } else if (e.state === 'stompWindup' || e.state === 'stomp') {
    poseKey = 'stomp';
  } else if (walking && Math.sin(e.animTime * 6.5) > 0.3) {
    // Heavy stomping gait alternates raised leg and planted stance!
    poseKey = 'stomp';
  } else {
    poseKey = 'stand';
  }

  // Enraged crimson-amber heat pulse behind Boss when < 50% HP
  if (e.enraged && !flash) {
    ctx.save();
    const aura = 0.25 + Math.abs(Math.sin(e.animTime * 9)) * 0.28;
    ctx.strokeStyle = `rgba(239, 68, 68, ${aura})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(4, -96, 94, 88, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const pose = poses[poseKey];
  // Colossal Boss scale (~196px tall, ~2x player height!)
  const targetH = poseKey === 'bite' ? 176 : poseKey === 'roar' ? 204 : 196;
  const drawScale = targetH / pose.height;
  const drawW = pose.width * drawScale;
  const drawH = targetH;

  let offsetX = 0;
  let offsetY = 0;
  let tilt = 0;
  let extraScaleX = 1;
  let extraScaleY = 1;

  if (e.state === 'roar') {
    offsetX = Math.sin(e.animTime * 38) * 3;
    tilt = -0.06;
    extraScaleY = 1.03;
  } else if (e.state === 'windup') {
    offsetX = -10 + Math.sin(e.animTime * 36) * 2.5;
    tilt = -0.05;
    extraScaleX = 0.96;
    extraScaleY = 1.04;
  } else if (e.state === 'attack') {
    offsetX = 20;
    offsetY = 6;
    tilt = 0.1;
    extraScaleX = 1.07;
  } else if (e.state === 'stompWindup') {
    // Raises massive clawed leg high before slamming asphalt!
    offsetY = -12;
    tilt = -0.09;
    extraScaleY = 1.04;
  } else if (e.state === 'stomp') {
    offsetY = 6;
    tilt = 0.05;
    extraScaleX = 1.08;
    extraScaleY = 0.92;
  } else if (walking) {
    const march = e.animTime * 6.5;
    offsetY = -Math.abs(Math.sin(march)) * 6;
    tilt = Math.sin(march) * 0.035;
  } else {
    const breath = Math.sin(e.animTime * 3.6);
    extraScaleY = 1 + breath * 0.015;
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.rotate(tilt);
  ctx.scale(extraScaleX, extraScaleY);

  const dx = -drawW * pose.anchorX;
  const dy = -drawH * pose.anchorY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flash ? pose.flashCanvas : pose.canvas, dx, dy, drawW, drawH);

  // Ferocious bite-lunge impact arc when snapping jaws forward!
  if (e.state === 'attack' && !flash) {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(78, -96, 42, -0.75, 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(84, -96, 48, -0.68, 0.62);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawTRex(ctx: CanvasRenderingContext2D, e: Enemy, flash: boolean): void {
  const sheet = getTRexSpriteSheet();
  if (sheet?.ready) {
    drawUploadedTRexSprite(ctx, e, sheet.poses, flash);
    return;
  }

  const walking = Math.hypot(e.vx, e.vy) > 15;
  const stomp = walking ? Math.sin(e.animTime * 8.5) : Math.sin(e.animTime * 3.5) * 0.15;
  const tailSway = Math.sin(e.animTime * 5.8) * 11;
  const roaring = e.state === 'roar' || e.state === 'windup' || e.state === 'attack';
  const raisingFoot = e.state === 'stompWindup';
  const stomping = e.state === 'stomp';
  const breathe = Math.sin(e.animTime * 4) * 2.5;

  // Towering 2x scale gradients (olive-moss with dark dorsal scales & scarred hide)
  const hideGrad = makeGrad(
    ctx,
    -40,
    -175,
    45,
    -35,
    e.enraged
      ? [
          [0, '#6e7f34'],
          [0.45, '#465922'],
          [1, '#233012'],
        ]
      : [
          [0, '#68823c'],
          [0.48, '#3f5724'],
          [1, '#1f2e12'],
        ],
    flash
  );
  const darkHide = makeGrad(
    ctx,
    -40,
    -140,
    25,
    0,
    [
      [0, '#364a1f'],
      [1, '#17210e'],
    ],
    flash
  );
  const bellyGrad = makeGrad(
    ctx,
    0,
    -105,
    20,
    -50,
    [
      [0, '#d8cc8f'],
      [0.6, '#b09e62'],
      [1, '#73653b'],
    ],
    flash
  );
  const dorsalDark = flash ? '#ffffff' : '#1b2611';

  // Enraged heat-aura pulse behind boss
  if (e.enraged && !flash) {
    ctx.save();
    const aura = 0.25 + Math.abs(Math.sin(e.animTime * 9)) * 0.25;
    ctx.strokeStyle = `rgba(239, 68, 68, ${aura})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(4, -92, 86, 84, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 1. Massive Counterbalancing Tail with Dark Dorsal Scale Ridges
  ctx.fillStyle = darkHide;
  ctx.beginPath();
  ctx.moveTo(-30, -98 + breathe);
  ctx.bezierCurveTo(-78, -114 + tailSway * 0.4, -124, -104 + tailSway, -166, -74 + tailSway * 1.25);
  ctx.bezierCurveTo(-124, -56 + tailSway * 0.8, -78, -48 + breathe, -26, -56 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark dorsal scale plates along tail crest
  if (!flash) {
    ctx.fillStyle = dorsalDark;
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const rx = -44 - t * 98;
      const ry = -96 - Math.sin(t * Math.PI) * 8 + tailSway * (0.25 + t * 0.75);
      ctx.beginPath();
      ctx.moveTo(rx - 7, ry + 5);
      ctx.lineTo(rx, ry - 7);
      ctx.lineTo(rx + 8, ry + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 2. Far Colossal Muscular Hind Leg
  ctx.save();
  ctx.translate(-22, -72);
  ctx.rotate(-stomp * 0.26);
  drawTRexLeg(ctx, darkHide, flash);
  ctx.restore();

  // 3. Towering Barrel Torso (2x Hero scale!)
  ctx.fillStyle = hideGrad;
  ctx.beginPath();
  ctx.moveTo(-48, -86 + breathe);
  ctx.bezierCurveTo(-44, -132 + breathe, 4, -148 + breathe, 42, -122 + breathe);
  ctx.bezierCurveTo(60, -102 + breathe, 56, -64 + breathe, 30, -52 + breathe);
  ctx.bezierCurveTo(2, -42 + breathe, -34, -50 + breathe, -48, -86 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plated pale underbelly
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.moveTo(-18, -56 + breathe);
  ctx.bezierCurveTo(10, -45 + breathe, 38, -56 + breathe, 46, -86 + breathe);
  ctx.bezierCurveTo(26, -74 + breathe, 2, -68 + breathe, -18, -56 + breathe);
  ctx.closePath();
  ctx.fill();

  // Dark textured dorsal scale band + osteoderm armor plates along spine!
  if (!flash) {
    ctx.fillStyle = dorsalDark;
    ctx.beginPath();
    ctx.moveTo(-42, -98 + breathe);
    ctx.bezierCurveTo(-24, -132 + breathe, 14, -144 + breathe, 40, -124 + breathe);
    ctx.bezierCurveTo(16, -126 + breathe, -16, -114 + breathe, -36, -86 + breathe);
    ctx.closePath();
    ctx.fill();

    // Spine armor scutes
    for (const [sx, sy] of [
      [-28, -114],
      [-12, -128],
      [6, -135],
      [24, -133],
    ]) {
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy + 6 + breathe);
      ctx.lineTo(sx, sy - 6 + breathe);
      ctx.lineTo(sx + 8, sy + 6 + breathe);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Subtle muscle & scale cross-hatching on torso flank
    ctx.strokeStyle = 'rgba(20, 28, 12, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -106 + breathe);
    ctx.quadraticCurveTo(4, -92 + breathe, 18, -96 + breathe);
    ctx.moveTo(-16, -90 + breathe);
    ctx.quadraticCurveTo(-2, -78 + breathe, 12, -82 + breathe);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // 4. Near Colossal Muscular Hind Leg (lifts high during seismic stomp windup!)
  ctx.save();
  ctx.translate(10, raisingFoot ? -102 : stomping ? -66 : -70);
  ctx.rotate(raisingFoot ? -0.38 : stomping ? 0.08 : stomp * 0.28);
  drawTRexLeg(ctx, hideGrad, flash);
  ctx.restore();

  // 5. Iconic Muscular Tiny Forearms with 2 Sharp Claws
  ctx.save();
  ctx.translate(36, -92 + breathe);
  ctx.rotate(roaring ? -0.35 : 0.1 + stomp * 0.12);
  ctx.fillStyle = darkHide;
  ctx.beginPath();
  ctx.moveTo(-2, -5);
  ctx.bezierCurveTo(12, -4, 20, 2, 22, 10);
  ctx.lineTo(14, 13);
  ctx.bezierCurveTo(10, 8, 4, 6, -4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f5ecd4';
  ctx.beginPath();
  ctx.moveTo(20, 9);
  ctx.lineTo(27, 15);
  ctx.lineTo(16, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Thick Muscular Neck & Colossal Scarred Skull (~185px total height!)
  const headLungeX = e.state === 'attack' ? 32 : e.state === 'windup' ? -14 : 0;
  const headLungeY = e.state === 'attack' ? 18 : e.state === 'roar' ? -14 : 0;

  ctx.fillStyle = hideGrad;
  ctx.beginPath();
  ctx.moveTo(12, -124 + breathe);
  ctx.bezierCurveTo(22, -148 + breathe, 30, -158 + headLungeY, 44 + headLungeX, -154 + headLungeY);
  ctx.lineTo(44 + headLungeX, -118 + headLungeY);
  ctx.bezierCurveTo(38, -104 + breathe, 34, -92 + breathe, 24, -84 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(44 + headLungeX, -142 + headLungeY + breathe);
  if (e.state === 'roar') ctx.rotate(-0.24);
  else if (e.state === 'attack') ctx.rotate(0.2);

  // Articulated Massive Lower Jaw
  ctx.save();
  ctx.translate(-6, 16);
  ctx.rotate(roaring ? 0.56 : 0.08 + Math.abs(stomp) * 0.05);
  ctx.fillStyle = darkHide;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.bezierCurveTo(18, -4, 48, -2, 66, 2);
  ctx.bezierCurveTo(64, 15, 44, 21, 18, 20);
  ctx.bezierCurveTo(2, 19, -10, 14, -10, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower Dagger Fangs
  ctx.fillStyle = '#fff9eb';
  for (let fx = 12; fx <= 56; fx += 10) {
    ctx.beginPath();
    ctx.moveTo(fx, -2);
    ctx.lineTo(fx + 3.5, -13);
    ctx.lineTo(fx + 7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Open Crimson Maw, Arched Tongue & Saliva Strands
  if (roaring && !flash) {
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(58, 12);
    ctx.lineTo(46, 44);
    ctx.lineTo(-6, 28);
    ctx.closePath();
    ctx.fill();
    // Tongue
    ctx.fillStyle = '#c24141';
    ctx.beginPath();
    ctx.moveTo(6, 24);
    ctx.quadraticCurveTo(26, 16, 42, 32);
    ctx.quadraticCurveTo(22, 36, 4, 30);
    ctx.closePath();
    ctx.fill();
    // Saliva strands
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(32, 11);
    ctx.quadraticCurveTo(34, 22, 30, 32);
    ctx.moveTo(46, 12);
    ctx.quadraticCurveTo(48, 24, 42, 36);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // Colossal Sculpted Upper Skull (bezierCurveTo brow boss & heavy snout)
  ctx.fillStyle = hideGrad;
  ctx.beginPath();
  ctx.moveTo(-26, 18);
  ctx.bezierCurveTo(-28, -10, -14, -28, 8, -32); // Heavy brow crest
  ctx.bezierCurveTo(24, -34, 36, -24, 52, -20);
  ctx.bezierCurveTo(68, -16, 76, -6, 74, 10);
  ctx.bezierCurveTo(54, 14, 24, 14, -2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark upper snout scale ridge & deep nostril
  if (!flash) {
    ctx.fillStyle = dorsalDark;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.bezierCurveTo(10, -32, 34, -24, 62, -14);
    ctx.bezierCurveTo(36, -18, 12, -20, -10, -15);
    ctx.closePath();
    ctx.fill();
    // Nostril cavity
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(58, -6, 5, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Upper Curved Ivory Dagger Fangs
  ctx.fillStyle = '#fff9eb';
  for (let fx = 12; fx <= 64; fx += 10) {
    const len = fx === 22 || fx === 52 ? 15 : 11;
    ctx.beginPath();
    ctx.moveTo(fx, 11);
    ctx.lineTo(fx + 3.8, 11 + len);
    ctx.lineTo(fx + 7.5, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Signature Battle X-Scar on Snout (matches T-Rex Boss HUD Portrait!)
  if (!flash) {
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, -13);
    ctx.lineTo(44, -1);
    ctx.moveTo(44, -13);
    ctx.lineTo(32, -1);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // Fierce Glowing Amber / Enraged Crimson Eye under Bony Brow
  ctx.fillStyle = e.enraged ? '#ff2a2a' : '#ffaa1d';
  ctx.beginPath();
  ctx.ellipse(10, -13, 6.2, 5.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(10.5, -17.5, 2.2, 8.8);

  ctx.restore(); // head
}

function drawTRexLeg(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  flash: boolean
): void {
  // Huge muscular thigh + thick sinewy calf + clawed foot
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-20, -12);
  ctx.bezierCurveTo(-28, 10, -20, 32, -8, 42);
  ctx.lineTo(-14, 62);
  ctx.lineTo(-16, 70);
  ctx.lineTo(18, 70);
  ctx.lineTo(10, 56);
  ctx.bezierCurveTo(18, 42, 24, 18, 16, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thigh muscle contour
  if (!flash) {
    ctx.strokeStyle = 'rgba(18, 26, 10, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.quadraticCurveTo(2, 22, 12, 14);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  }

  // Three giant curved ivory talons
  ctx.fillStyle = flash ? '#ffffff' : '#ede2c4';
  for (const [tx, ty] of [
    [13, 62],
    [17, 66],
    [10, 69],
  ]) {
    ctx.beginPath();
    ctx.moveTo(tx - 4, ty - 4);
    ctx.quadraticCurveTo(tx + 10, ty - 2, tx + 14, ty + 4);
    ctx.lineTo(tx - 2, ty + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * Radiating fractured asphalt ground-crack effect directly under T-Rex stomp!
 */
function drawTRexGroundCracks(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  intensity: number
): void {
  const alpha = Math.max(0, Math.min(1, intensity));
  ctx.save();
  ctx.translate(sx + 8, sy);

  // Expanding molten seismic crater ring
  ctx.strokeStyle = `rgba(251, 146, 60, ${alpha * 0.9})`;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 54 + (1 - alpha) * 90, 18 + (1 - alpha) * 28, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Jagged spiderweb asphalt fissure cracks radiating from impact point
  const rays = [
    [-110, -12, -52, -16],
    [-95, 18, -42, 8],
    [-40, 28, -18, 14],
    [115, -10, 58, -14],
    [102, 20, 48, 10],
    [35, -24, 18, -12],
  ];

  // Dark fracture trench
  ctx.strokeStyle = `rgba(12, 8, 6, ${alpha * 0.95})`;
  ctx.lineWidth = 4.5;
  for (const [ex, ey, mx, my] of rays) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Glowing seismic orange inner crack line
  ctx.strokeStyle = `rgba(253, 186, 116, ${alpha * 0.85})`;
  ctx.lineWidth = 1.8;
  for (const [ex, ey, mx, my] of rays) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex * 0.82, ey * 0.82);
    ctx.stroke();
  }

  ctx.restore();
}

/* ============================================================================
 * BREAKABLE PROPS, PICKUPS, PROJECTILES, HIT SPARKS & FLOATING TEXTS
 * ========================================================================== */

export function drawProp(ctx: CanvasRenderingContext2D, prop: BreakableProp, cameraX: number): void {
  if (prop.broken) return;
  const shake = prop.shakeTimer > 0 ? Math.sin(prop.shakeTimer * 85) * 4 : 0;
  const sx = prop.x - cameraX + shake;
  const sy = prop.y;
  const flash = prop.hitFlash > 0;

  const propSheet = getPropSpriteSheet();
  if (propSheet?.ready) {
    const damaged = prop.hp < prop.maxHp;
    const sprite =
      prop.type === 'crate'
        ? damaged
          ? propSheet.sprites.crateDamaged
          : propSheet.sprites.crateIntact
        : damaged
          ? propSheet.sprites.oilBarrelDented
          : propSheet.sprites.oilBarrelIntact;

    const targetH = prop.type === 'crate' ? 64 : 68;
    const drawScale = targetH / sprite.height;
    const drawW = sprite.width * drawScale;
    const drawH = targetH;

    // Subtle soft ground anchor beneath the prop sprite's own comic shadow
    drawShadow(ctx, sx, sy + 1, 0, prop.type === 'crate' ? 28 : 22, 8);

    ctx.save();
    ctx.translate(sx, sy + 5);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      flash ? sprite.flashCanvas : sprite.canvas,
      -drawW * 0.5,
      -drawH,
      drawW,
      drawH
    );
    ctx.restore();
    return;
  }

  drawShadow(ctx, sx, sy, 0, 28, 9);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;

  if (prop.type === 'crate') {
    const frontGrad = makeGrad(
      ctx,
      -23,
      -44,
      23,
      0,
      [
        [0, '#b5783a'],
        [1, '#7a4b1f'],
      ],
      flash
    );
    ctx.fillStyle = frontGrad;
    ctx.fillRect(-23, -44, 46, 44);
    ctx.strokeRect(-23, -44, 46, 44);

    // Top 2.5D face
    ctx.fillStyle = flash ? '#ffffff' : '#cf9453';
    ctx.beginPath();
    ctx.moveTo(-23, -44);
    ctx.lineTo(-15, -52);
    ctx.lineTo(31, -52);
    ctx.lineTo(23, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right 2.5D side
    ctx.fillStyle = flash ? '#ffffff' : '#5e3816';
    ctx.beginPath();
    ctx.moveTo(23, -44);
    ctx.lineTo(31, -52);
    ctx.lineTo(31, -8);
    ctx.lineTo(23, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Diagonal brace planks
    ctx.strokeStyle = flash ? '#ffffff' : '#4d2c10';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -39);
    ctx.lineTo(18, -5);
    ctx.moveTo(18, -39);
    ctx.lineTo(-18, -5);
    ctx.stroke();

    if (prop.hp < prop.maxHp) {
      ctx.strokeStyle = '#1a0e06';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, -44);
      ctx.lineTo(-2, -26);
      ctx.lineTo(8, -16);
      ctx.stroke();
    }
  } else {
    const barrelGrad = makeGrad(
      ctx,
      -19,
      -48,
      19,
      -48,
      [
        [0, '#85221a'],
        [0.35, '#d63e31'],
        [0.7, '#a8281f'],
        [1, '#571410'],
      ],
      flash
    );
    ctx.fillStyle = barrelGrad;
    ctx.beginPath();
    ctx.roundRect(-19, -48, 38, 48, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#ffffff' : '#eab308';
    ctx.fillRect(-19, -31, 38, 12);
    ctx.strokeRect(-19, -31, 38, 12);

    ctx.fillStyle = flash ? '#ffffff' : '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, -47, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!flash) {
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fillRect(-11, -43, 5, 38);
    }
  }

  ctx.restore();
}

export function drawPickup(
  ctx: CanvasRenderingContext2D,
  item: Pickup,
  cameraX: number,
  time: number
): void {
  const sx = item.x - cameraX;
  const sy = item.y;
  const bob = item.z === 0 ? Math.sin(time * 5 + item.bobPhase) * 3 : 0;

  drawShadow(ctx, sx, sy, item.z, 18, 6);

  ctx.save();
  ctx.strokeStyle = `rgba(255, 224, 102, ${0.45 + Math.sin(time * 7 + item.bobPhase) * 0.25})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, 20, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(sx, sy - item.z - 12 + bob);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;

  if (item.type === 'meat') {
    ctx.fillStyle = '#f5f0e1';
    ctx.beginPath();
    ctx.roundRect(-22, -4, 44, 8, 3);
    ctx.fill();
    ctx.stroke();
    const meatGrad = makeGrad(
      ctx,
      -12,
      -12,
      12,
      12,
      [
        [0, '#e67846'],
        [0.5, '#b83f1d'],
        [1, '#6e1f0c'],
      ],
      false
    );
    ctx.fillStyle = meatGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7a57c';
    ctx.beginPath();
    ctx.ellipse(-4, -3, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'pipe') {
    ctx.rotate(-0.35);
    ctx.fillStyle = '#9aa8b4';
    ctx.beginPath();
    ctx.roundRect(-22, -4, 44, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2edf5';
    ctx.fillRect(-18, -2, 34, 2.5);
  } else if (item.type === 'pistol') {
    ctx.fillStyle = '#36414a';
    ctx.fillRect(-14, -7, 26, 8);
    ctx.strokeRect(-14, -7, 26, 8);
    ctx.fillStyle = '#5c4028';
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.lineTo(-4, 1);
    ctx.lineTo(-7, 12);
    ctx.lineTo(-15, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: Projectile,
  cameraX: number
): void {
  const sx = proj.x - cameraX;
  const sy = proj.y;

  ctx.save();
  if (proj.kind === 'acid') {
    drawShadow(ctx, sx, sy, proj.z, 11, 4);
    ctx.translate(sx, sy - proj.z);
    // Glowing outer acid aura
    ctx.fillStyle = 'rgba(132, 204, 22, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#84cc16';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfccb';
    ctx.beginPath();
    ctx.arc(4, -2, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'bullet') {
    ctx.translate(sx, sy - proj.z);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.5)';
    ctx.fillRect(-20, -4, 30, 8);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-12, -2.5, 24, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -1.5, 14, 3);
  } else if (proj.kind === 'shockwave') {
    // T-Rex erupting asphalt fissure shockwave!
    const alpha = Math.max(0, proj.life / proj.maxLife);
    ctx.translate(sx, sy);

    // Ground crack wake beneath shockwave
    ctx.strokeStyle = `rgba(14, 10, 8, ${alpha * 0.9})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(-8, 8);
    ctx.lineTo(10, 2);
    ctx.lineTo(26, 7);
    ctx.stroke();

    // Jagged erupting flame & broken concrete spikes
    const waveGrad = ctx.createLinearGradient(0, -38, 0, 8);
    waveGrad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`);
    waveGrad.addColorStop(0.5, `rgba(249, 115, 22, ${alpha * 0.92})`);
    waveGrad.addColorStop(1, `rgba(153, 27, 27, ${alpha * 0.85})`);
    ctx.fillStyle = waveGrad;
    ctx.strokeStyle = `rgba(20, 13, 10, ${alpha})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-22, 7);
    ctx.lineTo(-10, -28);
    ctx.lineTo(-2, -16);
    ctx.lineTo(8, -38);
    ctx.lineTo(16, -15);
    ctx.lineTo(24, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  cameraX: number
): void {
  for (const pt of particles) {
    const sx = pt.x - cameraX;
    const sy = pt.y - pt.z;
    const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy);
    ctx.rotate(pt.rotation);

    if (pt.shape === 'impact') {
      // Multi-layered 90s Capcom Arcade Hit Spark Flash!
      const pulse = 1 + (1 - alpha) * 0.35;
      ctx.scale(pulse, pulse);

      // Outer kinetic flash ring
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 1.15, 0, Math.PI * 2);
      ctx.stroke();

      // Fiery jagged comic starburst
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? pt.size * 1.32 : pt.size * 0.44;
        const a = (i * Math.PI) / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Blinding white inner star core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? pt.size * 0.72 : pt.size * 0.25;
        const a = (i * Math.PI) / spikes + 0.18;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (pt.shape === 'ring') {
      const expand = 1 + (1 - alpha) * 2.2;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3.2 * alpha;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * expand, pt.size * 0.36 * expand, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'wood' || pt.shape === 'metal' || pt.shape === 'shell') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-pt.size, -pt.size * 0.4, pt.size * 2, pt.size * 0.8);
      ctx.strokeRect(-pt.size, -pt.size * 0.4, pt.size * 2, pt.size * 0.8);
    } else if (pt.shape === 'spark') {
      // Sharp kinetic spark streak
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.9, pt.size * 0.65, Math.atan2(pt.vy - pt.vz, pt.vx), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: FloatingText[],
  cameraX: number
): void {
  for (const ft of texts) {
    const sx = ft.x - cameraX;
    const sy = ft.y - ft.z;
    const alpha = Math.max(0, Math.min(1, ft.life / (ft.maxLife * 0.45)));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy);
    ctx.scale(ft.scale, ft.scale);
    ctx.font = '900 22px "Big Shoulders Display", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    ctx.restore();
  }
}
