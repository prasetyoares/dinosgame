import {
  ROAD_MAX_Y,
  ROAD_MIN_Y,
  STAGE_WIDTH,
  VIRTUAL_WIDTH,
  type BreakableProp,
  type SceneryProp,
  type WaveZone,
} from './types';

export function createWaveZones(stage: 1 | 2 = 1): WaveZone[] {
  if (stage === 2) {
    return [
      {
        id: 1,
        name: 'Lab 01 · Specimen Hall',
        triggerX: 20,
        lockMinX: 0,
        lockMaxX: 0,
        isBossWave: false,
        spawns: [
          { type: 'soldier', side: 'right', yRatio: 0.45, delay: 0.15 },
          { type: 'soldier', side: 'right', yRatio: 0.78, delay: 0.9 },
          { type: 'punk', side: 'left', yRatio: 0.56, delay: 1.7 },
          { type: 'velociraptor', side: 'right', yRatio: 0.28, delay: 2.3 },
        ],
        activated: false,
        cleared: false,
        spawnElapsed: 0,
        spawnedIndices: new Set(),
        bossReinforced: false,
      },
      {
        id: 2,
        name: 'Lab 02 · Cryo Corridor',
        triggerX: 1020,
        lockMinX: 1020,
        lockMaxX: 1020,
        isBossWave: false,
        spawns: [
          { type: 'soldier', side: 'right', yRatio: 0.36, delay: 0.15 },
          { type: 'dilophosaurus', side: 'right', yRatio: 0.74, delay: 0.55 },
          { type: 'velociraptor', side: 'left', yRatio: 0.5, delay: 1.35 },
          { type: 'soldier', side: 'right', yRatio: 0.62, delay: 2.1 },
          { type: 'dilophosaurus', side: 'right', yRatio: 0.26, delay: 2.7 },
        ],
        activated: false,
        cleared: false,
        spawnElapsed: 0,
        spawnedIndices: new Set(),
        bossReinforced: false,
      },
      {
        id: 3,
        name: 'Lab 03 · Bio-Breach Deck',
        triggerX: 1820,
        lockMinX: 1820,
        lockMaxX: 1820,
        isBossWave: false,
        spawns: [
          { type: 'triceratops', side: 'right', yRatio: 0.6, delay: 0.2 },
          { type: 'soldier', side: 'left', yRatio: 0.3, delay: 0.75 },
          { type: 'pteranodon', side: 'top', yRatio: 0.44, delay: 1.35 },
          { type: 'punk', side: 'right', yRatio: 0.8, delay: 2.15 },
          { type: 'velociraptor', side: 'right', yRatio: 0.32, delay: 2.8 },
        ],
        activated: false,
        cleared: false,
        spawnElapsed: 0,
        spawnedIndices: new Set(),
        bossReinforced: false,
      },
      {
        id: 4,
        name: 'Lab 04 · Mutant Gauntlet',
        triggerX: 2560,
        lockMinX: 2560,
        lockMaxX: 2560,
        isBossWave: false,
        spawns: [
          { type: 'soldier', side: 'right', yRatio: 0.3, delay: 0.1 },
          { type: 'soldier', side: 'left', yRatio: 0.74, delay: 0.65 },
          { type: 'dilophosaurus', side: 'right', yRatio: 0.54, delay: 1.2 },
          { type: 'triceratops', side: 'right', yRatio: 0.68, delay: 1.8 },
          { type: 'pteranodon', side: 'top', yRatio: 0.36, delay: 2.4 },
        ],
        activated: false,
        cleared: false,
        spawnElapsed: 0,
        spawnedIndices: new Set(),
        bossReinforced: false,
      },
      {
        id: 5,
        name: 'Final Boss · Bio-Lab Alpha',
        triggerX: STAGE_WIDTH - VIRTUAL_WIDTH,
        lockMinX: STAGE_WIDTH - VIRTUAL_WIDTH,
        lockMaxX: STAGE_WIDTH - VIRTUAL_WIDTH,
        isBossWave: true,
        spawns: [
          { type: 'trex', side: 'right', yRatio: 0.56, delay: 0.35 },
          { type: 'soldier', side: 'left', yRatio: 0.32, delay: 1.6 },
        ],
        activated: false,
        cleared: false,
        spawnElapsed: 0,
        spawnedIndices: new Set(),
        bossReinforced: false,
      },
    ];
  }

  return [
    {
      id: 1,
      name: 'Sector 01 · Perimeter Ambush',
      triggerX: 20,
      lockMinX: 0,
      lockMaxX: 0,
      isBossWave: false,
      spawns: [
        { type: 'punk', side: 'right', yRatio: 0.44, delay: 0.15 },
        { type: 'punk', side: 'right', yRatio: 0.78, delay: 0.85 },
        { type: 'velociraptor', side: 'right', yRatio: 0.28, delay: 1.8 },
        { type: 'velociraptor', side: 'left', yRatio: 0.56, delay: 2.6 },
      ],
      activated: false,
      cleared: false,
      spawnElapsed: 0,
      spawnedIndices: new Set(),
      bossReinforced: false,
    },
    {
      id: 2,
      name: 'Sector 02 · Venom Junction',
      triggerX: 1020,
      lockMinX: 1020,
      lockMaxX: 1020,
      isBossWave: false,
      spawns: [
        { type: 'punk', side: 'right', yRatio: 0.55, delay: 0.15 },
        { type: 'velociraptor', side: 'right', yRatio: 0.28, delay: 0.45 },
        { type: 'dilophosaurus', side: 'right', yRatio: 0.74, delay: 0.75 },
        { type: 'velociraptor', side: 'left', yRatio: 0.48, delay: 1.6 },
        { type: 'dilophosaurus', side: 'right', yRatio: 0.34, delay: 2.3 },
      ],
      activated: false,
      cleared: false,
      spawnElapsed: 0,
      spawnedIndices: new Set(),
      bossReinforced: false,
    },
    {
      id: 3,
      name: 'Sector 03 · Stampede Strip',
      triggerX: 1820,
      lockMinX: 1820,
      lockMaxX: 1820,
      isBossWave: false,
      spawns: [
        { type: 'triceratops', side: 'right', yRatio: 0.58, delay: 0.2 },
        { type: 'velociraptor', side: 'left', yRatio: 0.25, delay: 0.7 },
        { type: 'pteranodon', side: 'top', yRatio: 0.42, delay: 1.3 },
        { type: 'velociraptor', side: 'right', yRatio: 0.8, delay: 2.3 },
      ],
      activated: false,
      cleared: false,
      spawnElapsed: 0,
      spawnedIndices: new Set(),
      bossReinforced: false,
    },
    {
      id: 4,
      name: 'Sector 04 · Sky & Fang Gauntlet',
      triggerX: 2560,
      lockMinX: 2560,
      lockMaxX: 2560,
      isBossWave: false,
      spawns: [
        { type: 'dilophosaurus', side: 'right', yRatio: 0.25, delay: 0.1 },
        { type: 'triceratops', side: 'right', yRatio: 0.72, delay: 0.5 },
        { type: 'pteranodon', side: 'top', yRatio: 0.38, delay: 1.1 },
        { type: 'pteranodon', side: 'top', yRatio: 0.75, delay: 2.1 },
        { type: 'velociraptor', side: 'left', yRatio: 0.5, delay: 2.6 },
      ],
      activated: false,
      cleared: false,
      spawnElapsed: 0,
      spawnedIndices: new Set(),
      bossReinforced: false,
    },
    {
      id: 5,
      name: 'Final Boss · Crater Terminal',
      triggerX: STAGE_WIDTH - VIRTUAL_WIDTH,
      lockMinX: STAGE_WIDTH - VIRTUAL_WIDTH,
      lockMaxX: STAGE_WIDTH - VIRTUAL_WIDTH,
      isBossWave: true,
      spawns: [
        { type: 'trex', side: 'right', yRatio: 0.56, delay: 0.35 },
      ],
      activated: false,
      cleared: false,
      spawnElapsed: 0,
      spawnedIndices: new Set(),
      bossReinforced: false,
    },
  ];
}

export function createBreakableProps(stage: 1 | 2 = 1): BreakableProp[] {
  const yAt = (r: number) => ROAD_MIN_Y + (ROAD_MAX_Y - ROAD_MIN_Y) * r;
  let id = 1000;
  const specs: Array<{
    type: 'crate' | 'barrel';
    x: number;
    yRatio: number;
    drop: 'meat' | 'pipe' | 'pistol' | 'none';
  }> =
    stage === 2
      ? [
          { type: 'crate', x: 500, yRatio: 0.24, drop: 'pistol' },
          { type: 'barrel', x: 810, yRatio: 0.8, drop: 'meat' },
          { type: 'crate', x: 1360, yRatio: 0.26, drop: 'pipe' },
          { type: 'barrel', x: 1690, yRatio: 0.72, drop: 'meat' },
          { type: 'crate', x: 2150, yRatio: 0.22, drop: 'pistol' },
          { type: 'barrel', x: 2450, yRatio: 0.82, drop: 'meat' },
          { type: 'crate', x: 2880, yRatio: 0.24, drop: 'pipe' },
          { type: 'barrel', x: 3150, yRatio: 0.74, drop: 'meat' },
          // Stage 2 Boss lab supplies
          { type: 'crate', x: 3440, yRatio: 0.22, drop: 'meat' },
          { type: 'barrel', x: 3980, yRatio: 0.26, drop: 'pistol' },
          { type: 'crate', x: 3580, yRatio: 0.84, drop: 'pipe' },
        ]
      : [
          { type: 'crate', x: 520, yRatio: 0.22, drop: 'pipe' },
          { type: 'barrel', x: 800, yRatio: 0.8, drop: 'meat' },
          { type: 'crate', x: 1380, yRatio: 0.24, drop: 'pistol' },
          { type: 'barrel', x: 1680, yRatio: 0.65, drop: 'meat' },
          { type: 'crate', x: 2140, yRatio: 0.2, drop: 'pipe' },
          { type: 'barrel', x: 2440, yRatio: 0.82, drop: 'meat' },
          { type: 'crate', x: 2880, yRatio: 0.22, drop: 'pistol' },
          { type: 'barrel', x: 3140, yRatio: 0.75, drop: 'meat' },
          // Boss arena crates/barrels
          { type: 'crate', x: 3440, yRatio: 0.2, drop: 'meat' },
          { type: 'barrel', x: 3980, yRatio: 0.24, drop: 'pistol' },
          { type: 'crate', x: 3560, yRatio: 0.86, drop: 'pipe' },
        ];

  return specs.map((s) => ({
    id: id++,
    type: s.type,
    x: s.x,
    y: yAt(s.yRatio),
    hp: s.type === 'barrel' ? 32 : 24,
    maxHp: s.type === 'barrel' ? 32 : 24,
    hitFlash: 0,
    shakeTimer: 0,
    broken: false,
    dropType: s.drop,
  }));
}

export function createSceneryProps(): SceneryProp[] {
  const items: SceneryProp[] = [
    { kind: 'cadillac', x: 180, y: 274, variant: 0 },
    { kind: 'sign', x: 540, y: 266, variant: 0 },
    { kind: 'pillar', x: 820, y: 255, variant: 0 },
    { kind: 'drumFire', x: 1090, y: 284, variant: 0 },
    { kind: 'cadillac', x: 1320, y: 274, variant: 1 },
    { kind: 'palm', x: 1580, y: 268, variant: 0 },
    { kind: 'sign', x: 1920, y: 266, variant: 1 },
    { kind: 'wreck', x: 2220, y: 276, variant: 0 },
    { kind: 'pillar', x: 2560, y: 255, variant: 1 },
    { kind: 'drumFire', x: 2820, y: 284, variant: 1 },
    { kind: 'cadillac', x: 3060, y: 274, variant: 2 },
    { kind: 'palm', x: 3340, y: 268, variant: 1 },
    { kind: 'wreck', x: 3680, y: 276, variant: 1 },
    { kind: 'drumFire', x: 4030, y: 284, variant: 2 },
  ];
  return items;
}
