export type GameMode = 'TITLE' | 'PLAYING' | 'PAUSED' | 'STAGE_CLEAR' | 'VICTORY' | 'GAME_OVER';

export type WeaponType = 'pipe' | 'pistol';

export interface PlayerWeapon {
  type: WeaponType;
  uses: number;
  maxUses: number;
}

export type PlayerActionState =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'pipeSwing'
  | 'pistolShot'
  | 'jumpKick'
  | 'special'
  | 'hurt'
  | 'knockdown'
  | 'getup'
  | 'dead';

export interface Player {
  x: number;
  y: number; // Depth on road (Y-sorted)
  z: number; // Height above ground
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: PlayerActionState;
  stateTimer: number;
  comboWindow: number;
  comboStep: number;
  attackHitIds: Set<number>;
  weapon: PlayerWeapon | null;
  invulnTimer: number;
  specialCooldown: number;
  hitFlash: number;
  squashX: number;
  squashY: number;
  animTime: number;
}

export type EnemyType =
  | 'punk'
  | 'soldier'
  | 'velociraptor'
  | 'dilophosaurus'
  | 'triceratops'
  | 'pteranodon'
  | 'trex';

export type EnemyActionState =
  | 'enter'
  | 'idle'
  | 'approach'
  | 'circle'
  | 'windup'
  | 'attack'
  | 'chargeWindup'
  | 'charge'
  | 'swoopWindup'
  | 'swoop'
  | 'stompWindup'
  | 'stomp'
  | 'roar'
  | 'hurt'
  | 'knockdown'
  | 'getup'
  | 'dead';

export interface Enemy {
  id: number;
  type: EnemyType;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  state: EnemyActionState;
  stateTimer: number;
  aiTimer: number;
  circleDir: 1 | -1;
  attackCooldown: number;
  hitFlash: number;
  invulnTimer: number;
  squashX: number;
  squashY: number;
  animTime: number;
  hasHitPlayer: boolean;
  deathTimer: number;
  isBoss: boolean;
  enraged: boolean;
  targetX: number;
  targetY: number;
  hoverZ: number;
  scoreValue: number;
  waveId: number;
}

export type PropType = 'crate' | 'barrel';
export type PickupType = 'meat' | 'pipe' | 'pistol';

export interface BreakableProp {
  id: number;
  type: PropType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  shakeTimer: number;
  broken: boolean;
  dropType: PickupType | 'none';
}

export interface Pickup {
  id: number;
  type: PickupType;
  x: number;
  y: number;
  z: number;
  vz: number;
  lifeTimer: number;
  bobPhase: number;
}

export type ProjectileKind = 'acid' | 'bullet' | 'shockwave';

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  maxLife: number;
  knockdown: boolean;
  hitIds: Set<number>;
}

export type ParticleShape =
  | 'spark'
  | 'dust'
  | 'acid'
  | 'wood'
  | 'metal'
  | 'impact'
  | 'ring'
  | 'shell';

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: ParticleShape;
  rotation: number;
  vRot: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface WaveSpawn {
  type: EnemyType;
  side: 'left' | 'right' | 'top';
  yRatio: number; // 0..1 across road depth
  delay: number;
}

export interface WaveZone {
  id: number;
  name: string;
  triggerX: number;
  lockMinX: number;
  lockMaxX: number;
  isBossWave: boolean;
  spawns: WaveSpawn[];
  activated: boolean;
  cleared: boolean;
  spawnElapsed: number;
  spawnedIndices: Set<number>;
  bossReinforced: boolean;
}

export interface SceneryProp {
  kind: 'cadillac' | 'sign' | 'pillar' | 'wreck' | 'palm' | 'drumFire';
  x: number;
  y: number;
  variant: number;
}

export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1
  attackBuffered: number; // >0 seconds remaining
  jumpBuffered: number;
  specialBuffered: number;
}

export interface HudEnemyInfo {
  name: string;
  type: EnemyType;
  hp: number;
  maxHp: number;
}

export interface HudBossInfo {
  name: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: 1 | 2;
  stageTitle: string;
  score: number;
  highScore: number;
  hp: number;
  maxHp: number;
  weapon: PlayerWeapon | null;
  specialReady: boolean;
  comboCount: number;
  waveIndex: number;
  totalWaves: number;
  waveName: string;
  showGoArrow: boolean;
  activeEnemy: HudEnemyInfo | null;
  boss: HudBossInfo | null;
  stageProgress: number; // 0..1
  kills: number;
  muted: boolean;
}

export const VIRTUAL_WIDTH = 960;
export const VIRTUAL_HEIGHT = 540;
export const STAGE_WIDTH = 4200;
export const ROAD_MIN_Y = 308;
export const ROAD_MAX_Y = 500;
