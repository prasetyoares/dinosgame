import { drawBackground, drawForegroundFrame } from './background';
import { createBreakableProps, createSceneryProps, createWaveZones } from './level';
import { sound } from './sound';
import {
  drawEnemy,
  drawFloatingTexts,
  drawParticles,
  drawPickup,
  drawPlayer,
  drawProjectile,
  drawProp,
} from './sprites';
import {
  ROAD_MAX_Y,
  ROAD_MIN_Y,
  STAGE_WIDTH,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  type BreakableProp,
  type Enemy,
  type EnemyType,
  type FloatingText,
  type GameMode,
  type HudSnapshot,
  type InputState,
  type Particle,
  type Pickup,
  type PickupType,
  type Player,
  type Projectile,
  type SceneryProp,
  type WaveZone,
} from './types';

const GRAVITY = 1580;
const HIGH_SCORE_KEY = 'jurassic_streets_highscore_v1';

export class BeatEmUpEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderScale = 2;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudSyncTimer = 0;

  private mode: GameMode = 'TITLE';
  private currentStage: 1 | 2 = 1;
  private score = 0;
  private highScore = 0;
  private kills = 0;
  private comboCount = 0;
  private comboResetTimer = 0;

  private cameraX = 0;
  private cameraMinX = 0;
  private cameraMaxX = STAGE_WIDTH - VIRTUAL_WIDTH;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private goArrowTimer = 0;
  private goArrowActive = false;
  private activeWaveIndex = 0;

  private nextEntityId = 1;
  private player!: Player;
  private enemies: Enemy[] = [];
  private props: BreakableProp[] = [];
  private pickups: Pickup[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private waves: WaveZone[] = [];
  private scenery: SceneryProp[] = [];
  private lastHitEnemyId: number | null = null;
  private lastHitEnemyTimer = 0;
  private victoryDelay = 0;
  private gameOverDelay = 0;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private input: InputState = {
    moveX: 0,
    moveY: 0,
    attackBuffered: 0,
    jumpBuffered: 0,
    specialBuffered: 0,
  };

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 2 : 2;
    this.renderScale = Math.min(2.5, Math.max(2, dpr));
    this.canvas.width = Math.round(VIRTUAL_WIDTH * this.renderScale);
    this.canvas.height = Math.round(VIRTUAL_HEIGHT * this.renderScale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    try {
      const saved = localStorage.getItem(HIGH_SCORE_KEY);
      if (saved) this.highScore = Math.max(0, parseInt(saved, 10) || 0);
    } catch {
      // ignore storage errors
    }

    this.scenery = createSceneryProps();
    this.resetWorld('TITLE');
    this.bindEvents();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  public startNewGame(): void {
    this.startStage(1, false);
  }

  public startStage2(): void {
    this.startStage(2, false);
  }

  public continueToNextStage(): void {
    this.startStage(2, true);
  }

  public restartCurrentStage(): void {
    this.startStage(this.currentStage, false);
  }

  private startStage(stage: 1 | 2, preserveRunStats: boolean): void {
    sound.unlock();
    this.currentStage = stage;
    this.resetWorld('PLAYING', preserveRunStats);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.emitHud();
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.currentStage = 1;
    this.resetWorld('TITLE', false);
    this.emitHud();
  }

  public toggleMute(): void {
    sound.setMuted(!sound.muted);
    this.emitHud();
  }

  // Mobile Touch Controls API
  public setTouchMove(dx: number, dy: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, dx));
    this.touchMoveY = Math.max(-1, Math.min(1, dy));
  }

  public triggerAttack(): void {
    sound.unlock();
    if (this.mode !== 'PLAYING') return;
    this.input.attackBuffered = 0.16;
  }

  public triggerJump(): void {
    sound.unlock();
    if (this.mode !== 'PLAYING') return;
    this.input.jumpBuffered = 0.16;
  }

  public triggerSpecial(): void {
    sound.unlock();
    if (this.mode !== 'PLAYING') return;
    this.input.specialBuffered = 0.16;
  }

  private resetWorld(nextMode: GameMode, preserveRunStats = false): void {
    this.mode = nextMode;
    if (!preserveRunStats) {
      this.score = 0;
      this.kills = 0;
    }
    this.comboCount = 0;
    this.comboResetTimer = 0;
    this.cameraX = 0;
    this.cameraMinX = 0;
    this.cameraMaxX = STAGE_WIDTH - VIRTUAL_WIDTH;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.goArrowActive = false;
    this.goArrowTimer = 0;
    this.activeWaveIndex = 0;
    this.nextEntityId = 1;
    this.lastHitEnemyId = null;
    this.lastHitEnemyTimer = 0;
    this.victoryDelay = 0;
    this.gameOverDelay = 0;

    this.player = {
      x: 170,
      y: 410,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: 1,
      hp: 100,
      maxHp: 100,
      state: 'idle',
      stateTimer: 0,
      comboWindow: 0,
      comboStep: 0,
      attackHitIds: new Set(),
      weapon: null,
      invulnTimer: 0,
      specialCooldown: 0,
      hitFlash: 0,
      squashX: 1,
      squashY: 1,
      animTime: 0,
    };

    this.enemies = [];
    this.props = createBreakableProps(this.currentStage);
    this.pickups = [];
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.waves = createWaveZones(this.currentStage);

    this.input.attackBuffered = 0;
    this.input.jumpBuffered = 0;
    this.input.specialBuffered = 0;
    this.keys.clear();
  }

  // Keyboard Listeners
  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key) ||
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
    ) {
      e.preventDefault();
    }

    if (e.repeat) return;
    sound.unlock();

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.mode === 'PLAYING' || this.mode === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.mode === 'TITLE' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startNewGame();
      return;
    }

    if (this.mode === 'STAGE_CLEAR' && (e.code === 'Enter' || e.code === 'Space')) {
      this.continueToNextStage();
      return;
    }

    if (
      (this.mode === 'GAME_OVER' || this.mode === 'VICTORY') &&
      (e.code === 'Enter' || e.code === 'Space')
    ) {
      if (this.mode === 'GAME_OVER') {
        this.restartCurrentStage();
      } else {
        this.startNewGame();
      }
      return;
    }

    this.keys.add(e.code);

    if (this.mode === 'PLAYING') {
      if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'KeyF') {
        this.input.attackBuffered = 0.16;
      } else if (e.code === 'KeyK' || e.code === 'Space' || e.code === 'KeyC') {
        this.input.jumpBuffered = 0.16;
      } else if (e.code === 'KeyL' || e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.input.specialBuffered = 0.16;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    if (this.mode === 'TITLE') {
      // Gentle atmospheric highway camera pan on Title backdrop if visible
      this.cameraX = (this.elapsedTime * 35) % (STAGE_WIDTH - VIRTUAL_WIDTH);
      return;
    }

    if (this.mode === 'PAUSED') return;

    // Camera shake always ticks smoothly even during hitstop!
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Brief tactile hitstop freeze on heavy blows
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Poll unified 8-dir input
    this.pollMovementInput(dt);

    // Update systems
    this.updateWaves(dt);
    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateProps(dt);
    this.updatePickups(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateCamera(dt);

    // Combo decay
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.lastHitEnemyTimer > 0) {
      this.lastHitEnemyTimer -= dt;
      if (this.lastHitEnemyTimer <= 0) {
        this.lastHitEnemyId = null;
      }
    }

    if (this.goArrowActive) {
      this.goArrowTimer += dt;
    }

    // Delayed Stage Clear / Victory transitions for dramatic beat
    if (this.victoryDelay > 0) {
      this.victoryDelay -= dt;
      if (this.victoryDelay <= 0 && this.mode === 'PLAYING') {
        this.mode = this.currentStage === 1 ? 'STAGE_CLEAR' : 'VICTORY';
        sound.playVictory();
        this.saveHighScore();
        this.emitHud();
      }
    }

    if (this.gameOverDelay > 0) {
      this.gameOverDelay -= dt;
      if (this.gameOverDelay <= 0 && this.mode === 'PLAYING') {
        this.mode = 'GAME_OVER';
        sound.playGameOver();
        this.saveHighScore();
        this.emitHud();
      }
    }

    // Throttled HUD snapshot push (~15Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private pollMovementInput(dt: number): void {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) kx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) kx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) ky -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) ky += 1;

    let mx = Math.abs(this.touchMoveX) > 0.12 ? this.touchMoveX : kx;
    let my = Math.abs(this.touchMoveY) > 0.12 ? this.touchMoveY : ky;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    this.input.moveX = mx;
    this.input.moveY = my;

    if (this.input.attackBuffered > 0) this.input.attackBuffered = Math.max(0, this.input.attackBuffered - dt);
    if (this.input.jumpBuffered > 0) this.input.jumpBuffered = Math.max(0, this.input.jumpBuffered - dt);
    if (this.input.specialBuffered > 0) this.input.specialBuffered = Math.max(0, this.input.specialBuffered - dt);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.animTime += dt;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.specialCooldown = Math.max(0, p.specialCooldown - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.comboWindow = Math.max(0, p.comboWindow - dt);

    // Smooth squash-and-stretch settle
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 16);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 16);

    if (p.state === 'dead') {
      this.applyVerticalPhysics(p, dt);
      p.x += p.vx * dt;
      p.vx *= Math.pow(0.05, dt);
      this.clampPlayerBounds();
      return;
    }

    if (p.stateTimer > 0) {
      p.stateTimer -= dt;
    }

    // Handle Special Spin trigger (can interrupt idle, walk, jump, or attack!)
    const canSpecial =
      p.specialCooldown <= 0 &&
      p.state !== 'knockdown' &&
      p.state !== 'getup' &&
      p.state !== 'special';
    if (this.input.specialBuffered > 0 && canSpecial) {
      this.input.specialBuffered = 0;
      this.startPlayerSpecial();
    }

    // State machine
    switch (p.state) {
      case 'idle':
      case 'walk': {
        // Movement (8-dir street belt-scroller)
        const speedX = 250;
        const speedY = 172;
        p.vx = this.input.moveX * speedX;
        p.vy = this.input.moveY * speedY;
        if (Math.abs(this.input.moveX) > 0.1) {
          p.facing = this.input.moveX > 0 ? 1 : -1;
        }
        p.state = Math.hypot(p.vx, p.vy) > 12 ? 'walk' : 'idle';

        // Jump
        if (this.input.jumpBuffered > 0) {
          this.input.jumpBuffered = 0;
          p.state = 'jump';
          p.vz = 560;
          p.squashX = 0.84;
          p.squashY = 1.22;
          sound.playJump();
          this.spawnDust(p.x, p.y, 4);
        } else if (this.input.attackBuffered > 0) {
          this.input.attackBuffered = 0;
          this.startGroundAttack();
        }
        break;
      }

      case 'jump': {
        // Air control
        p.vx = this.input.moveX * 235;
        p.vy = this.input.moveY * 130;
        if (Math.abs(this.input.moveX) > 0.1) {
          p.facing = this.input.moveX > 0 ? 1 : -1;
        }

        // Mid-air Jump Kick!
        if (this.input.attackBuffered > 0 && p.z > 14) {
          this.input.attackBuffered = 0;
          p.state = 'jumpKick';
          p.stateTimer = 0.34;
          p.attackHitIds.clear();
          p.vx = p.facing * 270;
          sound.playSwing();
        }
        break;
      }

      case 'jumpKick': {
        this.performPlayerMeleeCheck(58, 34, 24, true, 'kick', 36);
        if (p.stateTimer <= 0) {
          p.state = 'jump';
        }
        break;
      }

      case 'attack1':
      case 'attack2':
      case 'attack3':
      case 'pipeSwing':
      case 'pistolShot': {
        p.vx *= Math.pow(0.01, dt);
        p.vy *= Math.pow(0.01, dt);

        if (p.state === 'attack1') {
          this.performPlayerMeleeCheck(58, 32, 16, false, 'punch1', 0);
        } else if (p.state === 'attack2') {
          this.performPlayerMeleeCheck(64, 34, 20, false, 'punch2', 0);
        } else if (p.state === 'attack3') {
          this.performPlayerMeleeCheck(70, 38, 30, true, 'uppercut', 44);
        } else if (p.state === 'pipeSwing') {
          this.performPlayerMeleeCheck(92, 42, 36, true, 'pipe', 32);
        }

        // Allow snappy combo follow-up near end of jab/cross
        if (
          (p.state === 'attack1' || p.state === 'attack2') &&
          p.stateTimer < 0.08 &&
          this.input.attackBuffered > 0
        ) {
          this.input.attackBuffered = 0;
          this.startGroundAttack();
          break;
        }

        if (p.stateTimer <= 0) {
          p.state = 'idle';
        }
        break;
      }

      case 'special': {
        // 360-degree invincible cyclone spin kick!
        p.vx = this.input.moveX * 145;
        p.vy = this.input.moveY * 105;
        this.performPlayerSpinCheck();
        if (p.stateTimer <= 0) {
          p.state = p.z > 0 ? 'jump' : 'idle';
        }
        break;
      }

      case 'hurt': {
        p.vx *= Math.pow(0.04, dt);
        p.vy = 0;
        if (p.stateTimer <= 0) {
          p.state = p.z > 0 ? 'jump' : 'idle';
        }
        break;
      }

      case 'knockdown': {
        p.vx *= Math.pow(0.08, dt);
        p.vy = 0;
        if (p.z === 0 && p.stateTimer <= 0) {
          p.state = 'getup';
          p.stateTimer = 0.28;
          p.invulnTimer = 1.1;
        }
        break;
      }

      case 'getup': {
        p.vx = 0;
        p.vy = 0;
        if (p.stateTimer <= 0) {
          p.state = 'idle';
        }
        break;
      }
    }

    // Apply movement & gravity
    const wasAirborne = p.z > 0;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.applyVerticalPhysics(p, dt);

    if (wasAirborne && p.z === 0) {
      p.squashX = 1.18;
      p.squashY = 0.84;
      this.spawnDust(p.x, p.y, 5);
      if (p.state === 'jump' || p.state === 'jumpKick') {
        p.state = 'idle';
      }
    }

    this.clampPlayerBounds();
  }

  private startGroundAttack(): void {
    const p = this.player;
    p.attackHitIds.clear();

    // Weapon attacks take priority when holding Pistol or Iron Pipe
    if (p.weapon?.type === 'pistol') {
      p.state = 'pistolShot';
      p.stateTimer = 0.2;
      p.squashX = 0.92;
      p.squashY = 1.06;
      sound.playGunshot();
      this.addShake(0.09, 4);

      this.projectiles.push({
        id: this.nextEntityId++,
        kind: 'bullet',
        x: p.x + p.facing * 36,
        y: p.y,
        z: 46,
        vx: p.facing * 760,
        vy: 0,
        radius: 16,
        damage: 34,
        fromPlayer: true,
        life: 0.95,
        maxLife: 0.95,
        knockdown: false,
        hitIds: new Set(),
      });

      // Eject brass shell casing particle
      this.particles.push({
        x: p.x + p.facing * 18,
        y: p.y,
        z: 48,
        vx: -p.facing * (70 + Math.random() * 45),
        vy: (Math.random() - 0.5) * 40,
        vz: 180 + Math.random() * 60,
        size: 3.5,
        color: '#facc15',
        life: 0.55,
        maxLife: 0.55,
        shape: 'shell',
        rotation: Math.random() * 6,
        vRot: 14,
        gravity: 900,
      });

      p.weapon.uses -= 1;
      if (p.weapon.uses <= 0) {
        p.weapon = null;
        this.addFloatingText(p.x, p.y, 76, 'EMPTY!', '#f87171', 0.95);
      }
      this.emitHud();
      return;
    }

    if (p.weapon?.type === 'pipe') {
      p.state = 'pipeSwing';
      p.stateTimer = 0.28;
      p.vx = p.facing * 95;
      p.squashX = 1.14;
      p.squashY = 0.9;
      sound.playSwing();
      p.weapon.uses -= 1;
      if (p.weapon.uses <= 0) {
        p.weapon = null;
        this.addFloatingText(p.x, p.y, 76, 'PIPE BROKE!', '#cbd5e1', 0.95);
      }
      this.emitHud();
      return;
    }

    // 3-Hit Barehanded Punch Combo!
    if (p.comboWindow > 0 && p.comboStep === 1) {
      p.comboStep = 2;
      p.state = 'attack2';
      p.stateTimer = 0.22;
      p.comboWindow = 0.44;
      p.vx = p.facing * 85;
      p.squashX = 1.12;
      p.squashY = 0.92;
    } else if (p.comboWindow > 0 && p.comboStep === 2) {
      p.comboStep = 3;
      p.state = 'attack3';
      p.stateTimer = 0.34;
      p.comboWindow = 0;
      p.vx = p.facing * 125;
      p.squashX = 0.88;
      p.squashY = 1.18;
    } else {
      p.comboStep = 1;
      p.state = 'attack1';
      p.stateTimer = 0.19;
      p.comboWindow = 0.42;
      p.vx = p.facing * 50;
      p.squashX = 1.08;
      p.squashY = 0.95;
    }
    sound.playSwing();
  }

  private startPlayerSpecial(): void {
    const p = this.player;
    p.state = 'special';
    p.stateTimer = 0.46;
    p.invulnTimer = 0.56;
    p.specialCooldown = 2.6;
    p.attackHitIds.clear();
    p.squashX = 1.18;
    p.squashY = 0.9;

    // Classic 90s arcade desperation cost if player has comfortable HP
    if (p.hp > 22) {
      p.hp = Math.max(15, p.hp - 8);
    }

    sound.playSpecial();
    this.addShake(0.16, 6);
    this.particles.push({
      x: p.x,
      y: p.y,
      z: 6,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 46,
      color: '#fb923c',
      life: 0.35,
      maxLife: 0.35,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
      gravity: 0,
    });
    this.emitHud();
  }

  private performPlayerMeleeCheck(
    reachX: number,
    laneTolerance: number,
    damage: number,
    knockdown: boolean,
    kind: 'punch1' | 'punch2' | 'uppercut' | 'pipe' | 'kick',
    verticalReachBoost: number
  ): void {
    const p = this.player;
    const hitCenterX = p.x + p.facing * (reachX * 0.52);
    const halfW = reachX * 0.62;

    // Check Enemies
    for (const e of this.enemies) {
      if (e.state === 'dead' || e.invulnTimer > 0) continue;
      if (e.state === 'knockdown' || e.state === 'getup') continue;
      if (p.attackHitIds.has(e.id)) continue;

      const enemyHalfW = e.type === 'trex' ? 62 : e.type === 'triceratops' ? 48 : 30;
      const dx = Math.abs(e.x - hitCenterX);
      const dy = Math.abs(e.y - p.y);
      const dz = Math.abs(e.z - p.z);
      const maxDz = 64 + verticalReachBoost;

      if (dx <= halfW + enemyHalfW && dy <= laneTolerance && dz <= maxDz) {
        p.attackHitIds.add(e.id);
        this.damageEnemy(e, damage, knockdown, p.facing, kind);
      }
    }

    // Check Breakable Crates & Oil Barrels
    for (const prop of this.props) {
      if (prop.broken || p.attackHitIds.has(prop.id)) continue;
      const dx = Math.abs(prop.x - hitCenterX);
      const dy = Math.abs(prop.y - p.y);
      if (dx <= halfW + 26 && dy <= laneTolerance + 6 && p.z < 65) {
        p.attackHitIds.add(prop.id);
        this.damageProp(prop, damage);
      }
    }
  }

  private performPlayerSpinCheck(): void {
    const p = this.player;
    const radiusX = 94;
    const radiusY = 56;

    // Clear nearby enemy acid projectiles!
    for (const proj of this.projectiles) {
      if (proj.fromPlayer || proj.kind === 'shockwave') continue;
      if (Math.abs(proj.x - p.x) < radiusX && Math.abs(proj.y - p.y) < radiusY) {
        proj.life = 0;
        this.spawnSparkBurst(proj.x, proj.y, proj.z, '#a3e635', 6);
      }
    }

    for (const e of this.enemies) {
      if (e.state === 'dead' || e.invulnTimer > 0) continue;
      if (p.attackHitIds.has(e.id)) continue;

      const extra = e.type === 'trex' ? 45 : e.type === 'triceratops' ? 30 : 18;
      if (Math.abs(e.x - p.x) <= radiusX + extra && Math.abs(e.y - p.y) <= radiusY && e.z < 120) {
        p.attackHitIds.add(e.id);
        const dir: 1 | -1 = e.x >= p.x ? 1 : -1;
        this.damageEnemy(e, 34, true, dir, 'special');
      }
    }

    for (const prop of this.props) {
      if (prop.broken || p.attackHitIds.has(prop.id)) continue;
      if (Math.abs(prop.x - p.x) <= radiusX && Math.abs(prop.y - p.y) <= radiusY) {
        p.attackHitIds.add(prop.id);
        this.damageProp(prop, 32);
      }
    }
  }

  private damageEnemy(
    e: Enemy,
    damage: number,
    knockdown: boolean,
    pushDir: 1 | -1,
    kind: string
  ): void {
    e.hp = Math.max(0, e.hp - damage);
    e.hitFlash = 0.12;
    e.squashX = 0.8;
    e.squashY = 1.22;

    this.comboCount += 1;
    this.comboResetTimer = 2.1;
    this.lastHitEnemyId = e.id;
    this.lastHitEnemyTimer = 3.5;

    const comboBonus = Math.min(250, this.comboCount * 15);
    this.addScore(50 + comboBonus);

    // Sound + hitstop + camera shake scaled to impact weight
    const heavy = knockdown || kind === 'pipe' || kind === 'uppercut' || kind === 'special';
    if (kind === 'pipe') {
      sound.playPipeHit();
    } else if (kind === 'bullet') {
      sound.playPunchHit(2);
    } else {
      sound.playPunchHit(kind === 'uppercut' || kind === 'special' ? 3 : kind === 'punch2' ? 2 : 1);
    }

    this.hitstopTimer = heavy ? 0.055 : 0.028;
    this.addShake(heavy ? 0.16 : 0.08, heavy ? 7 : 3.5);

    // Comic impact burst
    const impactZ = Math.max(36, e.z + 36);
    this.particles.push({
      x: e.x - pushDir * 12,
      y: e.y + 4,
      z: impactZ,
      vx: 0,
      vy: 0,
      vz: 0,
      size: heavy ? 26 : 18,
      color: heavy ? '#ff9f1c' : '#ffe66d',
      life: 0.16,
      maxLife: 0.16,
      shape: 'impact',
      rotation: Math.random() * Math.PI,
      vRot: 4,
      gravity: 0,
    });
    this.spawnSparkBurst(e.x, e.y, impactZ, heavy ? '#fb923c' : '#fde047', heavy ? 9 : 5);
    this.addFloatingText(
      e.x,
      e.y,
      impactZ + 26,
      `${damage}`,
      heavy ? '#fde047' : '#ffffff',
      heavy ? 1.15 : 0.92
    );

    if (e.hp <= 0) {
      e.state = 'dead';
      e.deathTimer = 0.72;
      e.vx = pushDir * 240;
      e.vz = 320;
      this.kills += 1;
      this.addScore(e.scoreValue);
      this.addFloatingText(e.x, e.y, e.z + 75, `+${e.scoreValue}`, '#4ade80', 1.2);
      if (e.isBoss) {
        sound.playDinoRoar('trex');
        this.addShake(0.55, 13);
        this.hitstopTimer = 0.11;
        this.victoryDelay = 1.65;
      }
      this.emitHud();
      return;
    }

    // T-Rex boss & charging Triceratops have super armor against light flinch!
    const hasSuperArmor =
      (e.type === 'trex' && (e.state === 'attack' || e.state === 'stomp' || e.state === 'stompWindup' || e.state === 'roar')) ||
      (e.type === 'triceratops' && e.state === 'charge');

    if (e.type === 'trex' && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.state = 'roar';
      e.stateTimer = 0.9;
      e.vx = 0;
      e.vy = 0;
      sound.playDinoRoar('trex');
      this.addShake(0.4, 10);
      this.addFloatingText(e.x, e.y, 140, 'ENRAGED!', '#ef4444', 1.45);
      // Spawn boss phase-2 reinforcements!
      const bossWave = this.waves.find((w) => w.isBossWave);
      if (bossWave && !bossWave.bossReinforced) {
        bossWave.bossReinforced = true;
        if (this.currentStage === 2) {
          this.spawnEnemy('soldier', 'left', 0.42, bossWave.id);
          this.spawnEnemy('velociraptor', 'right', 0.68, bossWave.id);
        } else {
          this.spawnEnemy('velociraptor', 'left', 0.35, bossWave.id);
          this.spawnEnemy('pteranodon', 'top', 0.65, bossWave.id);
        }
      }
      return;
    }

    if (hasSuperArmor) {
      return;
    }

    if (knockdown && e.type !== 'trex') {
      e.state = 'knockdown';
      e.stateTimer = 0.7;
      e.vx = pushDir * 230;
      e.vy = 0;
      e.vz = 290;
    } else if (e.type === 'trex') {
      // Boss briefly recoils only on heavy hits when idle/approaching
      if (heavy) {
        e.state = 'hurt';
        e.stateTimer = 0.16;
        e.vx = pushDir * 70;
      }
    } else {
      e.state = 'hurt';
      e.stateTimer = 0.24;
      e.vx = pushDir * 95;
      e.vy = 0;
      if (e.type === 'pteranodon' && e.z > 20) {
        e.vz = -180; // Knocked down out of the air!
      }
    }
  }

  private damagePlayer(
    damage: number,
    knockdown: boolean,
    pushDir: 1 | -1
  ): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.state === 'dead' || p.state === 'special') return;

    p.hp = Math.max(0, p.hp - damage);
    p.hitFlash = 0.16;
    p.squashX = 0.82;
    p.squashY = 1.2;
    this.comboCount = 0;
    sound.playPlayerHurt();
    this.addShake(knockdown ? 0.24 : 0.13, knockdown ? 9 : 5);
    this.hitstopTimer = knockdown ? 0.05 : 0.025;

    this.spawnSparkBurst(p.x, p.y, p.z + 40, '#ef4444', 8);
    this.addFloatingText(p.x, p.y, p.z + 75, `-${damage}`, '#f87171', 1.1);

    if (p.hp <= 0) {
      p.state = 'dead';
      p.vx = pushDir * 200;
      p.vz = 280;
      this.gameOverDelay = 1.35;
      this.emitHud();
      return;
    }

    if (knockdown) {
      p.state = 'knockdown';
      p.stateTimer = 0.65;
      p.invulnTimer = 1.25;
      p.vx = pushDir * 225;
      p.vz = 280;
    } else {
      p.state = 'hurt';
      p.stateTimer = 0.24;
      p.invulnTimer = 0.55;
      p.vx = pushDir * 110;
    }

    this.emitHud();
  }

  private updateWaves(dt: number): void {
    const activeWave = this.waves.find((w) => w.activated && !w.cleared);

    if (!activeWave) {
      // Check if player walked into the next unactivated wave trigger
      const nextWave = this.waves.find((w) => !w.activated);
      if (nextWave && this.cameraX >= nextWave.triggerX - 24) {
        nextWave.activated = true;
        this.activeWaveIndex = nextWave.id - 1;
        this.cameraMinX = nextWave.lockMinX;
        this.cameraMaxX = nextWave.lockMaxX;
        this.goArrowActive = false;
        this.emitHud();
      }
      return;
    }

    // Spawn scheduled dinosaurs for the active wave
    activeWave.spawnElapsed += dt;
    activeWave.spawns.forEach((sp, idx) => {
      if (!activeWave.spawnedIndices.has(idx) && activeWave.spawnElapsed >= sp.delay) {
        activeWave.spawnedIndices.add(idx);
        this.spawnEnemy(sp.type, sp.side, sp.yRatio, activeWave.id);
      }
    });

    // Check if all enemies in this wave have spawned and been defeated
    const allSpawned = activeWave.spawnedIndices.size >= activeWave.spawns.length;
    const livingEnemies = this.enemies.filter((e) => e.state !== 'dead');
    if (allSpawned && livingEnemies.length === 0) {
      activeWave.cleared = true;
      if (!activeWave.isBossWave) {
        this.cameraMinX = this.cameraX;
        this.cameraMaxX = STAGE_WIDTH - VIRTUAL_WIDTH;
        this.goArrowActive = true;
        this.goArrowTimer = 0;
        sound.playGoChime();
        this.emitHud();
      }
    }
  }

  private spawnEnemy(
    type: EnemyType,
    side: 'left' | 'right' | 'top',
    yRatio: number,
    waveId: number
  ): void {
    const y = ROAD_MIN_Y + (ROAD_MAX_Y - ROAD_MIN_Y) * yRatio;
    let x = this.cameraX + VIRTUAL_WIDTH + 75;
    let z = 0;
    let facing: 1 | -1 = -1;

    if (side === 'left') {
      x = this.cameraX - 75;
      facing = 1;
    } else if (side === 'top') {
      x = this.cameraX + (Math.random() > 0.5 ? VIRTUAL_WIDTH + 60 : -60);
      z = 135;
      facing = x > this.player.x ? -1 : 1;
    }

    const stats: Record<
      EnemyType,
      { name: string; hp: number; score: number; hoverZ: number }
    > = {
      punk: { name: 'ROAD PUNK', hp: 64, score: 300, hoverZ: 0 },
      soldier: { name: 'MERC SOLDIER', hp: 96, score: 450, hoverZ: 0 },
      velociraptor: { name: 'VELOCIRAPTOR', hp: 58, score: 300, hoverZ: 0 },
      dilophosaurus: { name: 'DILOPHOSAURUS', hp: 52, score: 350, hoverZ: 0 },
      triceratops: { name: 'TRICERATOPS', hp: 155, score: 650, hoverZ: 0 },
      pteranodon: { name: 'PTERANODON', hp: 46, score: 400, hoverZ: 118 },
      trex: {
        name: this.currentStage === 2 ? 'BIO-LAB T-REX' : 'APEX T-REX',
        hp: this.currentStage === 2 ? 560 : 500,
        score: this.currentStage === 2 ? 4000 : 3000,
        hoverZ: 0,
      },
    };

    const st = stats[type];
    const enemy: Enemy = {
      id: this.nextEntityId++,
      type,
      name: st.name,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      facing,
      hp: st.hp,
      maxHp: st.hp,
      state: type === 'trex' ? 'enter' : 'approach',
      stateTimer: type === 'trex' ? 1.15 : 0.4,
      aiTimer: 0.4 + Math.random() * 0.6,
      circleDir: Math.random() > 0.5 ? 1 : -1,
      attackCooldown: 0.8 + Math.random() * 0.6,
      hitFlash: 0,
      invulnTimer: 0,
      squashX: 1,
      squashY: 1,
      animTime: Math.random() * 10,
      hasHitPlayer: false,
      deathTimer: 0,
      isBoss: type === 'trex',
      enraged: false,
      targetX: this.player.x,
      targetY: this.player.y,
      hoverZ: st.hoverZ,
      scoreValue: st.score,
      waveId,
    };

    this.enemies.push(enemy);
    if (type === 'trex') {
      sound.playDinoRoar('trex');
      this.addShake(0.5, 9);
    } else if (type === 'pteranodon') {
      sound.playDinoRoar('pteranodon');
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.animTime += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.invulnTimer = Math.max(0, e.invulnTimer - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);
      e.squashX += (1 - e.squashX) * Math.min(1, dt * 14);
      e.squashY += (1 - e.squashY) * Math.min(1, dt * 14);

      if (e.state === 'dead') {
        e.deathTimer -= dt;
        e.x += e.vx * dt;
        e.vx *= Math.pow(0.08, dt);
        this.applyVerticalPhysics(e, dt);
        if (e.deathTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.stateTimer > 0) e.stateTimer -= dt;

      // Common hurt / knockdown / getup recovery
      if (e.state === 'hurt') {
        e.vx *= Math.pow(0.04, dt);
        e.vy = 0;
        e.x += e.vx * dt;
        if (e.type !== 'pteranodon') this.applyVerticalPhysics(e, dt);
        else e.z = Math.max(0, e.z + e.vz * dt);
        if (e.stateTimer <= 0) {
          e.state = 'approach';
          e.attackCooldown = Math.max(e.attackCooldown, 0.35);
        }
        this.clampEnemyBounds(e);
        continue;
      }

      if (e.state === 'knockdown') {
        e.vx *= Math.pow(0.08, dt);
        e.x += e.vx * dt;
        this.applyVerticalPhysics(e, dt);
        if (e.z === 0 && e.stateTimer <= 0) {
          e.state = 'getup';
          e.stateTimer = 0.34;
          e.invulnTimer = 0.35;
        }
        this.clampEnemyBounds(e);
        continue;
      }

      if (e.state === 'getup') {
        if (e.stateTimer <= 0) {
          e.state = 'approach';
        }
        continue;
      }

      // Species-specific enemy AI
      switch (e.type) {
        case 'punk':
          this.updatePunkAI(e, p, dt);
          break;
        case 'soldier':
          this.updateSoldierAI(e, p, dt);
          break;
        case 'velociraptor':
          this.updateRaptorAI(e, p, dt);
          break;
        case 'dilophosaurus':
          this.updateDilophosaurusAI(e, p, dt);
          break;
        case 'triceratops':
          this.updateTriceratopsAI(e, p, dt);
          break;
        case 'pteranodon':
          this.updatePteranodonAI(e, p, dt);
          break;
        case 'trex':
          this.updateTRexAI(e, p, dt);
          break;
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.type !== 'pteranodon') {
        this.applyVerticalPhysics(e, dt);
      }
      this.clampEnemyBounds(e);
    }
  }

  private updateSoldierAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (e.state === 'approach' || e.state === 'circle') {
      e.facing = dx >= 0 ? 1 : -1;
      e.aiTimer -= dt;

      if (e.state === 'approach') {
        const desiredX = p.x + (e.x >= p.x ? 82 : -82);
        const tx = desiredX - e.x;
        const ty = p.y - e.y;
        const len = Math.max(1, Math.hypot(tx, ty));
        e.vx = (tx / len) * 138;
        e.vy = (ty / len) * 105;

        if (absX < 104 && absY < 34) {
          e.state = 'circle';
          e.aiTimer = 0.25 + Math.random() * 0.35;
          e.vx = 0;
          e.vy = 0;
        }
      } else {
        // Heavy knife fighter circles menacingly before lunging in for a slash
        const desiredX = p.x + (e.x >= p.x ? 80 : -80);
        e.vx = Math.max(-84, Math.min(84, (desiredX - e.x) * 2.0));
        e.vy = Math.max(-70, Math.min(70, dy * 2.0));

        if (e.aiTimer <= 0 && e.attackCooldown <= 0 && absX < 108 && absY < 36) {
          e.state = 'windup';
          e.stateTimer = 0.34;
          e.vx = 0;
          e.vy = 0;
          e.squashX = 0.92;
          e.squashY = 1.07;
          sound.playDinoRoar('soldier');
        } else if (absX > 165 || absY > 82) {
          e.state = 'approach';
        }
      }
    } else if (e.state === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = -e.facing * 20;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.28;
        e.hasHitPlayer = false;
        e.vx = e.facing * 215;
        e.vy = 0;
        e.squashX = 1.12;
        e.squashY = 0.92;
      }
    } else if (e.state === 'attack') {
      e.vx *= Math.pow(0.05, dt);
      e.vy = 0;
      if (
        !e.hasHitPlayer &&
        e.stateTimer > 0.06 &&
        Math.abs(e.x + e.facing * 36 - p.x) < 62 &&
        Math.abs(e.y - p.y) < 32 &&
        p.z < 54
      ) {
        e.hasHitPlayer = true;
        this.damagePlayer(13, false, e.facing);
      }
      if (e.stateTimer <= 0) {
        e.state = 'circle';
        e.attackCooldown = 1.15 + Math.random() * 0.45;
        e.aiTimer = 0.5 + Math.random() * 0.35;
      }
    }
  }

  private updatePunkAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (e.state === 'approach' || e.state === 'circle') {
      e.facing = dx >= 0 ? 1 : -1;
      e.aiTimer -= dt;

      if (e.state === 'approach') {
        const desiredX = p.x + (e.x >= p.x ? 76 : -76);
        const tx = desiredX - e.x;
        const ty = p.y - e.y;
        const len = Math.max(1, Math.hypot(tx, ty));
        e.vx = (tx / len) * 145;
        e.vy = (ty / len) * 112;

        if (absX < 96 && absY < 32) {
          e.state = 'circle';
          e.aiTimer = 0.28 + Math.random() * 0.35;
          e.vx = 0;
          e.vy = 0;
        }
      } else {
        // Boxing guard footwork around the player before throwing a heavy straight punch
        const desiredX = p.x + (e.x >= p.x ? 74 : -74);
        e.vx = Math.max(-90, Math.min(90, (desiredX - e.x) * 2.2));
        e.vy = Math.max(-75, Math.min(75, dy * 2.1));

        if (e.aiTimer <= 0 && e.attackCooldown <= 0 && absX < 98 && absY < 34) {
          e.state = 'windup';
          e.stateTimer = 0.28;
          e.vx = 0;
          e.vy = 0;
          e.squashX = 0.94;
          e.squashY = 1.05;
          sound.playDinoRoar('punk');
        } else if (absX > 155 || absY > 75) {
          e.state = 'approach';
        }
      }
    } else if (e.state === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = -e.facing * 24;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.24;
        e.hasHitPlayer = false;
        e.vx = e.facing * 155;
        e.vy = 0;
        e.squashX = 1.08;
        e.squashY = 0.94;
      }
    } else if (e.state === 'attack') {
      e.vx *= Math.pow(0.06, dt);
      e.vy = 0;
      if (
        !e.hasHitPlayer &&
        e.stateTimer > 0.05 &&
        Math.abs(e.x + e.facing * 32 - p.x) < 56 &&
        Math.abs(e.y - p.y) < 30 &&
        p.z < 52
      ) {
        e.hasHitPlayer = true;
        this.damagePlayer(9, false, e.facing);
      }
      if (e.stateTimer <= 0) {
        e.state = 'circle';
        e.attackCooldown = 0.95 + Math.random() * 0.45;
        e.aiTimer = 0.45 + Math.random() * 0.35;
      }
    }
  }

  private updateRaptorAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);

    if (e.state === 'approach' || e.state === 'circle') {
      e.facing = dx >= 0 ? 1 : -1;
      e.aiTimer -= dt;

      if (e.state === 'approach') {
        // Sprint to mid-range circling ring
        const desiredX = p.x + (e.x >= p.x ? 135 : -135);
        const tx = desiredX - e.x;
        const ty = p.y - e.y;
        const len = Math.max(1, Math.hypot(tx, ty));
        e.vx = (tx / len) * 205;
        e.vy = (ty / len) * 145;

        if (dist < 165) {
          e.state = 'circle';
          e.aiTimer = 0.5 + Math.random() * 0.55;
        }
      } else {
        // Fast circling strafe around the hero!
        const orbitX = p.x + (e.x >= p.x ? 115 : -115);
        e.vx = Math.sign(orbitX - e.x) * 125;
        e.vy = e.circleDir * 125 + Math.sign(dy) * 35;
        if (e.y <= ROAD_MIN_Y + 12) e.circleDir = 1;
        if (e.y >= ROAD_MAX_Y - 12) e.circleDir = -1;

        if (e.aiTimer <= 0 && e.attackCooldown <= 0 && Math.abs(dy) < 52) {
          e.state = 'windup';
          e.stateTimer = 0.34;
          e.vx = 0;
          e.vy = 0;
          e.squashX = 1.18;
          e.squashY = 0.82;
          sound.playDinoRoar('velociraptor');
        } else if (dist > 220) {
          e.state = 'approach';
        }
      }
    } else if (e.state === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = 0;
      e.vy = Math.sign(dy) * 40;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.28;
        e.hasHitPlayer = false;
        e.vx = e.facing * 430;
        e.vy = Math.max(-70, Math.min(70, dy * 1.4));
        e.vz = 155;
      }
    } else if (e.state === 'attack') {
      if (!e.hasHitPlayer && Math.abs(e.x - p.x) < 52 && Math.abs(e.y - p.y) < 32 && Math.abs(e.z - p.z) < 54) {
        e.hasHitPlayer = true;
        this.damagePlayer(10, false, e.facing);
      }
      if (e.stateTimer <= 0) {
        e.state = 'circle';
        e.attackCooldown = 1.15 + Math.random() * 0.5;
        e.circleDir = Math.random() > 0.5 ? 1 : -1;
        e.aiTimer = 0.7;
      }
    }
  }

  private updateDilophosaurusAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;

    if (e.state === 'approach' || e.state === 'circle') {
      e.facing = dx >= 0 ? 1 : -1;
      const absX = Math.abs(dx);

      // Stay at preferred ranged distance (230–340px) while aligning Y lane
      if (absX < 185) {
        e.vx = -e.facing * 155;
      } else if (absX > 345) {
        e.vx = e.facing * 155;
      } else {
        e.vx = 0;
      }

      if (Math.abs(dy) > 16) {
        e.vy = Math.sign(dy) * 120;
      } else {
        e.vy = 0;
      }

      // Ready to flare frill and spit green acid!
      if (e.attackCooldown <= 0 && absX >= 145 && absX <= 460 && Math.abs(dy) < 28) {
        e.state = 'windup';
        e.stateTimer = 0.55;
        e.vx = 0;
        e.vy = 0;
        sound.playDinoRoar('dilophosaurus');
      }
    } else if (e.state === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = 0;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.25;
        // Fire green acid spit projectile!
        this.projectiles.push({
          id: this.nextEntityId++,
          kind: 'acid',
          x: e.x + e.facing * 32,
          y: e.y,
          z: 44,
          vx: e.facing * 355,
          vy: 0,
          radius: 15,
          damage: 13,
          fromPlayer: false,
          life: 1.85,
          maxLife: 1.85,
          knockdown: false,
          hitIds: new Set(),
        });
        this.spawnSparkBurst(e.x + e.facing * 34, e.y, 44, '#a3e635', 6);
      }
    } else if (e.state === 'attack') {
      e.vx = 0;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'approach';
        e.attackCooldown = 1.9 + Math.random() * 0.7;
      }
    }
    void dt;
  }

  private updateTriceratopsAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;

    if (e.state === 'approach') {
      e.facing = dx >= 0 ? 1 : -1;
      // Heavy lumbering lane alignment
      const absX = Math.abs(dx);
      e.vx = absX > 250 ? e.facing * 105 : absX < 150 ? -e.facing * 75 : 0;
      e.vy = Math.abs(dy) > 14 ? Math.sign(dy) * 85 : 0;

      if (e.attackCooldown <= 0 && Math.abs(dy) < 26 && absX > 120 && absX < 520) {
        e.state = 'chargeWindup';
        e.stateTimer = 0.85;
        e.vx = 0;
        e.vy = 0;
        sound.playDinoRoar('triceratops');
        this.spawnDust(e.x, e.y, 6);
      }
    } else if (e.state === 'chargeWindup') {
      e.vx = 0;
      e.vy = 0;
      // Paw dust kicks during telegraph
      if (Math.random() < dt * 10) {
        this.spawnDust(e.x - e.facing * 20, e.y, 1);
      }
      if (e.stateTimer <= 0) {
        e.state = 'charge';
        e.stateTimer = 1.05;
        e.hasHitPlayer = false;
        e.vx = e.facing * 435;
        e.vy = 0;
        this.addShake(0.25, 5);
      }
    } else if (e.state === 'charge') {
      if (Math.random() < dt * 18) {
        this.spawnDust(e.x - e.facing * 34, e.y, 1);
      }
      if (!e.hasHitPlayer && Math.abs(e.x - p.x) < 62 && Math.abs(e.y - p.y) < 34 && p.z < 58) {
        e.hasHitPlayer = true;
        this.damagePlayer(20, true, e.facing);
      }
      // Stop charge at screen edge or timer end
      const atEdge =
        (e.facing > 0 && e.x >= this.cameraX + VIRTUAL_WIDTH - 60) ||
        (e.facing < 0 && e.x <= this.cameraX + 60);
      if (e.stateTimer <= 0 || atEdge) {
        e.state = 'approach';
        e.vx = 0;
        e.attackCooldown = 2.1 + Math.random() * 0.6;
        if (atEdge) {
          this.addShake(0.16, 6);
          this.spawnDust(e.x, e.y, 7);
        }
      }
    }
  }

  private updatePteranodonAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;

    if (e.state === 'approach' || e.state === 'circle') {
      // Hover smoothly overhead at altitude ~118px
      e.z += (e.hoverZ - e.z) * Math.min(1, dt * 4.5);
      const hoverX = p.x + (e.x >= p.x ? 190 : -190);
      e.vx = Math.max(-195, Math.min(195, (hoverX - e.x) * 2.2));
      e.vy = Math.max(-110, Math.min(110, (p.y - e.y) * 1.8));
      e.facing = dx >= 0 ? 1 : -1;

      if (e.attackCooldown <= 0 && Math.abs(dx) < 310 && Math.abs(dx) > 100) {
        e.state = 'swoopWindup';
        e.stateTimer = 0.52;
        e.targetX = p.x;
        e.targetY = p.y;
        e.vx = 0;
        e.vy = 0;
        sound.playDinoRoar('pteranodon');
      }
    } else if (e.state === 'swoopWindup') {
      e.facing = e.targetX >= e.x ? 1 : -1;
      e.z += (132 - e.z) * Math.min(1, dt * 5);
      if (e.stateTimer <= 0) {
        e.state = 'swoop';
        e.stateTimer = 0.78;
        e.hasHitPlayer = false;
        const tdx = e.targetX - e.x;
        const tdy = e.targetY - e.y;
        e.vx = Math.sign(tdx || e.facing) * 380;
        e.vy = Math.max(-160, Math.min(160, tdy * 1.6));
      }
    } else if (e.state === 'swoop') {
      // Parabolic U-shaped diagonal dive swoop down to z=28 then climb back up!
      const progress = 1 - e.stateTimer / 0.78;
      const swoopDepth = Math.sin(progress * Math.PI);
      e.z = 128 - swoopDepth * 102;

      if (
        !e.hasHitPlayer &&
        e.z < 64 &&
        Math.abs(e.x - p.x) < 50 &&
        Math.abs(e.y - p.y) < 34 &&
        Math.abs(e.z - p.z) < 52
      ) {
        e.hasHitPlayer = true;
        this.damagePlayer(12, false, e.facing);
      }

      if (e.stateTimer <= 0) {
        e.state = 'approach';
        e.attackCooldown = 1.6 + Math.random() * 0.7;
      }
    }
  }

  private updateTRexAI(e: Enemy, p: Player, dt: number): void {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const absX = Math.abs(dx);
    const speedScale = e.enraged ? 1.24 : 1;

    if (e.state === 'enter') {
      e.facing = -1;
      e.vx = -125;
      e.vy = 0;
      if (e.x <= this.cameraX + VIRTUAL_WIDTH - 170 || e.stateTimer <= 0) {
        e.state = 'roar';
        e.stateTimer = 0.85;
        e.vx = 0;
        sound.playDinoRoar('trex');
        this.addShake(0.45, 10);
      }
      return;
    }

    if (e.state === 'roar') {
      e.vx = 0;
      e.vy = 0;
      e.facing = dx >= 0 ? 1 : -1;
      if (e.stateTimer <= 0) {
        e.state = 'approach';
        e.attackCooldown = 0.7;
      }
      return;
    }

    if (e.state === 'approach') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = absX > 115 ? e.facing * 125 * speedScale : 0;
      e.vy = Math.abs(dy) > 18 ? Math.sign(dy) * 95 * speedScale : 0;

      // Subtle seismic footstep thump
      if (Math.abs(Math.sin(e.animTime * 8)) > 0.97 && Math.hypot(e.vx, e.vy) > 40) {
        this.addShake(0.06, 2.2);
      }

      if (e.attackCooldown <= 0) {
        // Close range -> Jaw Lunge Bite! Mid/far range or 45% chance -> Ground-Stomp Shockwave!
        if (absX < 155 && Math.abs(dy) < 42 && Math.random() < 0.62) {
          e.state = 'windup';
          e.stateTimer = e.enraged ? 0.42 : 0.54;
          e.vx = 0;
          e.vy = 0;
          sound.playDinoRoar('trex');
        } else {
          e.state = 'stompWindup';
          e.stateTimer = e.enraged ? 0.52 : 0.65;
          e.vx = 0;
          e.vy = 0;
        }
      }
    } else if (e.state === 'windup') {
      e.facing = dx >= 0 ? 1 : -1;
      e.vx = 0;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'attack';
        e.stateTimer = 0.34;
        e.hasHitPlayer = false;
        e.vx = e.facing * 260 * speedScale;
      }
    } else if (e.state === 'attack') {
      e.vx *= Math.pow(0.05, dt);
      const biteX = e.x + e.facing * 64;
      if (
        !e.hasHitPlayer &&
        Math.abs(biteX - p.x) < 68 &&
        Math.abs(e.y - p.y) < 40 &&
        p.z < 75
      ) {
        e.hasHitPlayer = true;
        this.damagePlayer(18, true, e.facing);
      }
      if (e.stateTimer <= 0) {
        e.state = 'approach';
        e.attackCooldown = e.enraged ? 1.05 : 1.45;
      }
    } else if (e.state === 'stompWindup') {
      e.vx = 0;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'stomp';
        e.stateTimer = 0.38;
        sound.playShockwave();
        this.addShake(0.35, 11);
        this.spawnDust(e.x, e.y, 12);

        // Emit bidirectional seismic ground shockwaves (player can JUMP over them!)
        const waveSpeed = e.enraged ? 340 : 280;
        for (const dir of [-1, 1] as const) {
          this.projectiles.push({
            id: this.nextEntityId++,
            kind: 'shockwave',
            x: e.x + dir * 32,
            y: e.y,
            z: 0,
            vx: dir * waveSpeed,
            vy: 0,
            radius: 26,
            damage: 16,
            fromPlayer: false,
            life: 1.5,
            maxLife: 1.5,
            knockdown: true,
            hitIds: new Set(),
          });
        }
        // Plus an extra lane wave when enraged!
        if (e.enraged) {
          const laneOffset = p.y > e.y ? 52 : -52;
          const targetLane = Math.max(ROAD_MIN_Y + 12, Math.min(ROAD_MAX_Y - 12, e.y + laneOffset));
          this.projectiles.push({
            id: this.nextEntityId++,
            kind: 'shockwave',
            x: e.x + e.facing * 24,
            y: targetLane,
            z: 0,
            vx: e.facing * waveSpeed,
            vy: 0,
            radius: 24,
            damage: 15,
            fromPlayer: false,
            life: 1.4,
            maxLife: 1.4,
            knockdown: true,
            hitIds: new Set(),
          });
        }
      }
    } else if (e.state === 'stomp') {
      e.vx = 0;
      e.vy = 0;
      if (e.stateTimer <= 0) {
        e.state = 'approach';
        e.attackCooldown = e.enraged ? 1.2 : 1.7;
      }
    }
  }

  private updateProps(dt: number): void {
    for (const prop of this.props) {
      if (prop.broken) continue;
      prop.hitFlash = Math.max(0, prop.hitFlash - dt);
      prop.shakeTimer = Math.max(0, prop.shakeTimer - dt);
    }
  }

  private damageProp(prop: BreakableProp, damage: number): void {
    prop.hp -= damage;
    prop.hitFlash = 0.1;
    prop.shakeTimer = 0.18;
    const isMetal = prop.type === 'barrel';
    sound.playPropBreak(isMetal);
    this.addShake(0.08, 4);

    if (prop.hp <= 0) {
      prop.broken = true;
      this.addScore(100);
      this.hitstopTimer = 0.035;
      this.addShake(0.14, 6);

      // Debris burst
      const debrisColor = isMetal ? '#dc2626' : '#a16207';
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: prop.x + (Math.random() - 0.5) * 20,
          y: prop.y,
          z: 18 + Math.random() * 24,
          vx: (Math.random() - 0.5) * 260,
          vy: (Math.random() - 0.5) * 70,
          vz: 160 + Math.random() * 210,
          size: 5 + Math.random() * 4,
          color: i % 3 === 0 ? '#eab308' : debrisColor,
          life: 0.65,
          maxLife: 0.65,
          shape: isMetal ? 'metal' : 'wood',
          rotation: Math.random() * 6,
          vRot: (Math.random() - 0.5) * 16,
          gravity: 1100,
        });
      }

      if (prop.dropType !== 'none') {
        this.spawnPickup(prop.dropType, prop.x, prop.y);
      }
    }
  }

  private spawnPickup(type: PickupType, x: number, y: number): void {
    this.pickups.push({
      id: this.nextEntityId++,
      type,
      x,
      y,
      z: 24,
      vz: 240,
      lifeTimer: 26,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.lifeTimer -= dt;
      if (item.z > 0 || item.vz !== 0) {
        item.z += item.vz * dt;
        item.vz -= GRAVITY * 0.75 * dt;
        if (item.z <= 0) {
          item.z = 0;
          item.vz = 0;
        }
      }

      // Check hero pickup collision
      if (
        p.state !== 'dead' &&
        Math.abs(p.x - item.x) < 38 &&
        Math.abs(p.y - item.y) < 30 &&
        p.z < 40
      ) {
        sound.playPickup(item.type);
        if (item.type === 'meat') {
          const heal = Math.min(p.maxHp - p.hp, 40);
          p.hp = Math.min(p.maxHp, p.hp + 40);
          this.addScore(150);
          this.addFloatingText(
            item.x,
            item.y,
            58,
            heal > 0 ? `+${heal} HP` : 'FULL HP +150',
            '#4ade80',
            1.15
          );
        } else if (item.type === 'pipe') {
          p.weapon = { type: 'pipe', uses: 10, maxUses: 10 };
          this.addFloatingText(item.x, item.y, 58, 'IRON PIPE!', '#e2e8f0', 1.15);
        } else if (item.type === 'pistol') {
          p.weapon = { type: 'pistol', uses: 8, maxUses: 8 };
          this.addFloatingText(item.x, item.y, 58, 'PISTOL x8!', '#fde047', 1.15);
        }
        this.pickups.splice(i, 1);
        this.emitHud();
        continue;
      }

      if (item.lifeTimer <= 0) {
        this.pickups.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.kind === 'acid' && Math.random() < dt * 20) {
        this.particles.push({
          x: proj.x,
          y: proj.y,
          z: proj.z,
          vx: (Math.random() - 0.5) * 30,
          vy: 0,
          vz: -20,
          size: 3.5,
          color: '#84cc16',
          life: 0.25,
          maxLife: 0.25,
          shape: 'acid',
          rotation: 0,
          vRot: 0,
          gravity: 220,
        });
      }

      if (proj.fromPlayer) {
        let consumed = false;
        for (const e of this.enemies) {
          if (e.state === 'dead' || proj.hitIds.has(e.id)) continue;
          const ew = e.type === 'trex' ? 58 : e.type === 'triceratops' ? 46 : 30;
          if (
            Math.abs(e.x - proj.x) < ew + proj.radius &&
            Math.abs(e.y - proj.y) < 34 &&
            Math.abs(e.z + 32 - proj.z) < 62
          ) {
            proj.hitIds.add(e.id);
            this.damageEnemy(e, proj.damage, false, proj.vx >= 0 ? 1 : -1, 'bullet');
            consumed = true;
            break;
          }
        }
        if (!consumed) {
          for (const prop of this.props) {
            if (prop.broken) continue;
            if (Math.abs(prop.x - proj.x) < 28 && Math.abs(prop.y - proj.y) < 32) {
              this.damageProp(prop, proj.damage);
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
          continue;
        }
      } else {
        // Enemy projectile vs Player
        const laneTol = proj.kind === 'shockwave' ? 38 : 26;
        const zHitsPlayer =
          proj.kind === 'shockwave' ? p.z < 36 : Math.abs(proj.z - (p.z + 38)) < 42;

        if (
          !proj.hitIds.has(-1) &&
          Math.abs(p.x - proj.x) < proj.radius + 20 &&
          Math.abs(p.y - proj.y) < laneTol &&
          zHitsPlayer
        ) {
          proj.hitIds.add(-1);
          this.damagePlayer(proj.damage, proj.knockdown, proj.vx >= 0 ? 1 : -1);
          if (proj.kind === 'acid') {
            this.spawnSparkBurst(proj.x, proj.y, proj.z, '#84cc16', 7);
            this.projectiles.splice(i, 1);
            continue;
          }
        }
      }

      if (
        proj.life <= 0 ||
        proj.x < this.cameraX - 80 ||
        proj.x > this.cameraX + VIRTUAL_WIDTH + 80
      ) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.gravity > 0) {
        pt.vz -= pt.gravity * dt;
        if (pt.z < 0) {
          pt.z = 0;
          pt.vz *= -0.35;
          pt.vx *= 0.65;
        }
      }
      pt.rotation += pt.vRot * dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.z += 42 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    // Classic beat 'em up forward scroll: advance camera when hero walks past 42% of screen width
    const desired = this.player.x - VIRTUAL_WIDTH * 0.42;
    const clampedTarget = Math.max(this.cameraMinX, Math.min(this.cameraMaxX, desired));

    if (clampedTarget > this.cameraX) {
      this.cameraX += (clampedTarget - this.cameraX) * Math.min(1, dt * 6.5);
    } else if (this.cameraX < this.cameraMinX) {
      this.cameraX += (this.cameraMinX - this.cameraX) * Math.min(1, dt * 6.5);
    }

    // Dismiss GO arrow once player makes forward progress toward next sector
    if (this.goArrowActive && this.goArrowTimer > 1.2) {
      const nextWave = this.waves.find((w) => !w.activated);
      if (nextWave && this.cameraX > nextWave.triggerX - 240) {
        this.goArrowActive = false;
      }
    }
  }

  private applyVerticalPhysics(ent: { z: number; vz: number }, dt: number): void {
    if (ent.z > 0 || ent.vz > 0) {
      ent.z += ent.vz * dt;
      ent.vz -= GRAVITY * dt;
      if (ent.z <= 0) {
        ent.z = 0;
        ent.vz = 0;
      }
    }
  }

  private clampPlayerBounds(): void {
    const p = this.player;
    const minX = this.cameraX + 34;
    const maxX = this.cameraX + VIRTUAL_WIDTH - 34;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    p.y = Math.max(ROAD_MIN_Y, Math.min(ROAD_MAX_Y, p.y));
  }

  private clampEnemyBounds(e: Enemy): void {
    e.y = Math.max(ROAD_MIN_Y, Math.min(ROAD_MAX_Y, e.y));
    if (e.state !== 'enter') {
      const pad = e.type === 'trex' ? 75 : 32;
      const minX = this.cameraX - 40;
      const maxX = this.cameraX + VIRTUAL_WIDTH + 40;
      e.x = Math.max(minX - pad, Math.min(maxX + pad, e.x));
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 8,
        z: 2,
        vx: (Math.random() - 0.5) * 85,
        vy: (Math.random() - 0.5) * 25,
        vz: 35 + Math.random() * 55,
        size: 5 + Math.random() * 5,
        color: '#b8a389',
        life: 0.34,
        maxLife: 0.34,
        shape: 'dust',
        rotation: 0,
        vRot: 0,
        gravity: 90,
      });
    }
  }

  private spawnSparkBurst(x: number, y: number, z: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(angle) * speed,
        vy: (Math.random() - 0.5) * 50,
        vz: Math.sin(angle) * speed * 0.7 + 90,
        size: 3 + Math.random() * 3.5,
        color,
        life: 0.28 + Math.random() * 0.14,
        maxLife: 0.42,
        shape: 'spark',
        rotation: 0,
        vRot: 0,
        gravity: 540,
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    scale = 1
  ): void {
    this.floatingTexts.push({
      x,
      y,
      z,
      text,
      color,
      scale,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  private addShake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  private saveHighScore(): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(this.highScore));
    } catch {
      // ignore storage errors
    }
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.isBoss && e.state !== 'dead') || null;
    const activeEnemy =
      this.lastHitEnemyId !== null
        ? this.enemies.find((e) => e.id === this.lastHitEnemyId && !e.isBoss && e.state !== 'dead') || null
        : null;

    const currentWave = this.waves[this.activeWaveIndex] || this.waves[0];

    this.onHudUpdate({
      mode: this.mode,
      stage: this.currentStage,
      stageTitle:
        this.currentStage === 2
          ? 'Stage 2 · Abandoned Bio-Lab'
          : 'Stage 1 · Jungle Perimeter',
      score: this.score,
      highScore: this.highScore,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      weapon: this.player.weapon ? { ...this.player.weapon } : null,
      specialReady: this.player.specialCooldown <= 0,
      comboCount: this.comboCount,
      waveIndex: this.activeWaveIndex + 1,
      totalWaves: this.waves.length,
      waveName: currentWave.name,
      showGoArrow: this.goArrowActive,
      activeEnemy: activeEnemy
        ? {
            name: activeEnemy.name,
            type: activeEnemy.type,
            hp: Math.ceil(activeEnemy.hp),
            maxHp: activeEnemy.maxHp,
          }
        : null,
      boss: boss
        ? {
            name: boss.name,
            hp: Math.ceil(boss.hp),
            maxHp: boss.maxHp,
            enraged: boss.enraged,
          }
        : null,
      stageProgress: Math.min(1, Math.max(0, this.cameraX / (STAGE_WIDTH - VIRTUAL_WIDTH))),
      kills: this.kills,
      muted: sound.muted,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);
    ctx.save();

    // Camera Shake offset
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * Math.min(1, this.shakeTimer / 0.14);
      sx = (Math.random() - 0.5) * mag * 2;
      sy = (Math.random() - 0.5) * mag * 2;
    }
    ctx.translate(sx, sy);

    // 1. Stage-specific backdrop (Stage 1: Volcanic Jungle, Stage 2: Abandoned Bio-Lab)
    drawBackground(ctx, this.cameraX, this.elapsedTime, this.scenery, this.currentStage);

    if (this.mode !== 'TITLE') {
      // 2. 2.5D Belt-Scroller Y-Sorted Entities (lower Y renders in front of higher Y!)
      type RenderItem = { y: number; draw: () => void };
      const drawList: RenderItem[] = [];

      for (const prop of this.props) {
        if (!prop.broken) {
          drawList.push({ y: prop.y, draw: () => drawProp(ctx, prop, this.cameraX) });
        }
      }

      for (const item of this.pickups) {
        drawList.push({
          y: item.y,
          draw: () => drawPickup(ctx, item, this.cameraX, this.elapsedTime),
        });
      }

      drawList.push({
        y: this.player.y,
        draw: () => drawPlayer(ctx, this.player, this.cameraX),
      });

      for (const enemy of this.enemies) {
        drawList.push({
          y: enemy.y,
          draw: () => drawEnemy(ctx, enemy, this.cameraX),
        });
      }

      for (const proj of this.projectiles) {
        drawList.push({
          y: proj.y + 1,
          draw: () => drawProjectile(ctx, proj, this.cameraX),
        });
      }

      // Sort ascending by ground Y coordinate
      drawList.sort((a, b) => a.y - b.y);
      for (const item of drawList) {
        item.draw();
      }

      // 3. Particles & Comic Damage/Pickup Floating Texts
      drawParticles(ctx, this.particles, this.cameraX);
      drawFloatingTexts(ctx, this.floatingTexts, this.cameraX);
    }

    // 4. Subtle Foreground Bottom Frame
    drawForegroundFrame(ctx, this.cameraX, this.currentStage);

    ctx.restore();
  }
}
