import {
  BiomeTheme,
  DifficultyTier,
  HazardDef,
  PlatformDef,
  WorldCourse,
  WorldMeta,
} from '../types/game';

export const BIOMES: BiomeTheme[] = [
  {
    id: 1,
    name: 'Emerald Skymeadow',
    subtitle: 'Sunlit floating stone & alpine breeze',
    skyZenith: '#1d4ed8',
    skyHorizon: '#bae6fd',
    fogColor: '#bae6fd',
    fogDensity: 0.0042,
    sunColor: '#fffbeb',
    hemiSky: '#7dd3fc',
    hemiGround: '#14532d',
    platformPrimary: '#10b981',
    platformSecondary: '#e2e8f0',
    hardPlatformPrimary: '#f59e0b',
    accentColor: '#34d399',
    hazardColor: '#ef4444',
    propType: 'crystal',
  },
  {
    id: 2,
    name: 'Sunstone Canyon',
    subtitle: 'Carved sandstone mesas at golden hour',
    skyZenith: '#7c2d12',
    skyHorizon: '#fed7aa',
    fogColor: '#fdba74',
    fogDensity: 0.0048,
    sunColor: '#ffedd5',
    hemiSky: '#fb923c',
    hemiGround: '#451a03',
    platformPrimary: '#d97706',
    platformSecondary: '#fef3c7',
    hardPlatformPrimary: '#dc2626',
    accentColor: '#fbbf24',
    hazardColor: '#ff4500',
    propType: 'mesa',
  },
  {
    id: 3,
    name: 'Frostpeak Spire',
    subtitle: 'Glacial marble ridges above arctic clouds',
    skyZenith: '#0c4a6e',
    skyHorizon: '#e0f2fe',
    fogColor: '#bae6fd',
    fogDensity: 0.0045,
    sunColor: '#f0f9ff',
    hemiSky: '#38bdf8',
    hemiGround: '#1e293b',
    platformPrimary: '#0ea5e9',
    platformSecondary: '#f1f5f9',
    hardPlatformPrimary: '#6366f1',
    accentColor: '#7dd3fc',
    hazardColor: '#f43f5e',
    propType: 'spire',
  },
  {
    id: 4,
    name: 'Obsidian Forge',
    subtitle: 'Basalt bridges over molten caldera vents',
    skyZenith: '#1c1917',
    skyHorizon: '#7f1d1d',
    fogColor: '#450a0a',
    fogDensity: 0.0052,
    sunColor: '#fdba74',
    hemiSky: '#f87171',
    hemiGround: '#1c1917',
    platformPrimary: '#44403c',
    platformSecondary: '#a8a29e',
    hardPlatformPrimary: '#ea580c',
    accentColor: '#fb923c',
    hazardColor: '#ff3b00',
    propType: 'forge',
  },
  {
    id: 5,
    name: 'Azure Archipelago',
    subtitle: 'Cobalt sanctuaries suspended over sea mist',
    skyZenith: '#0f172a',
    skyHorizon: '#67e8f9',
    fogColor: '#a5f3fc',
    fogDensity: 0.0044,
    sunColor: '#ecfeff',
    hemiSky: '#22d3ee',
    hemiGround: '#164e63',
    platformPrimary: '#0284c7',
    platformSecondary: '#e0f2fe',
    hardPlatformPrimary: '#f59e0b',
    accentColor: '#22d3ee',
    hazardColor: '#fb7185',
    propType: 'arch',
  },
  {
    id: 6,
    name: 'Jade Pagoda',
    subtitle: 'Celadon terraces wrapped in mountain cloud',
    skyZenith: '#064e3b',
    skyHorizon: '#d1fae5',
    fogColor: '#a7f3d0',
    fogDensity: 0.0046,
    sunColor: '#fefce8',
    hemiSky: '#6ee7b7',
    hemiGround: '#064e3b',
    platformPrimary: '#059669',
    platformSecondary: '#fef9c3',
    hardPlatformPrimary: '#eab308',
    accentColor: '#34d399',
    hazardColor: '#ef4444',
    propType: 'pagoda',
  },
  {
    id: 7,
    name: 'Amethyst Cavern',
    subtitle: 'Luminous crystal vaults deep beneath the crust',
    skyZenith: '#1e1b4b',
    skyHorizon: '#581c87',
    fogColor: '#3b0764',
    fogDensity: 0.0054,
    sunColor: '#f3e8ff',
    hemiSky: '#c084fc',
    hemiGround: '#1e1b4b',
    platformPrimary: '#7c3aed',
    platformSecondary: '#e9d5ff',
    hardPlatformPrimary: '#ec4899',
    accentColor: '#c084fc',
    hazardColor: '#f43f5e',
    propType: 'prism',
  },
  {
    id: 8,
    name: 'Clockwork Citadel',
    subtitle: 'Brushed brass sky-works and kinetic gears',
    skyZenith: '#1e293b',
    skyHorizon: '#cbd5e1',
    fogColor: '#94a3b8',
    fogDensity: 0.0046,
    sunColor: '#fef3c7',
    hemiSky: '#fde68a',
    hemiGround: '#334155',
    platformPrimary: '#b45309',
    platformSecondary: '#e2e8f0',
    hardPlatformPrimary: '#0f766e',
    accentColor: '#f59e0b',
    hazardColor: '#ef4444',
    propType: 'gear',
  },
  {
    id: 9,
    name: 'Solaris Sanctuary',
    subtitle: 'Ivory marble colonnades under zenith sun',
    skyZenith: '#0369a1',
    skyHorizon: '#fef9c3',
    fogColor: '#fef08a',
    fogDensity: 0.0041,
    sunColor: '#ffffff',
    hemiSky: '#fef08a',
    hemiGround: '#475569',
    platformPrimary: '#ca8a04',
    platformSecondary: '#f8fafc',
    hardPlatformPrimary: '#0284c7',
    accentColor: '#facc15',
    hazardColor: '#dc2626',
    propType: 'pillar',
  },
  {
    id: 10,
    name: 'Astral Apex',
    subtitle: 'Starlit obsidian monoliths at the summit',
    skyZenith: '#020617',
    skyHorizon: '#0f766e',
    fogColor: '#042f2e',
    fogDensity: 0.0048,
    sunColor: '#e0f2fe',
    hemiSky: '#2dd4bf',
    hemiGround: '#020617',
    platformPrimary: '#1e293b',
    platformSecondary: '#99f6e4',
    hardPlatformPrimary: '#f59e0b',
    accentColor: '#2dd4bf',
    hazardColor: '#f43f5e',
    propType: 'star',
  },
];

const ADJECTIVES = [
  'Emerald', 'Solar', 'Glacial', 'Obsidian', 'Azure', 'Jade', 'Amethyst', 'Brass', 'Ivory', 'Astral',
  'Windward', 'Crimson', 'Cobalt', 'Gilded', 'Silver', 'Iron', 'Sunken', 'Radiant', 'Tempest', 'Apex',
];

const NOUNS = [
  'Stepping Stones', 'Skybridge', 'Pendulum', 'Gauntlet', 'Ascent',
  'Spire', 'Overpass', 'Crosswind', 'Labyrinth', 'Summit',
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDifficultyForWorld(worldId: number): DifficultyTier {
  if (worldId <= 25) return 'Hard';
  if (worldId <= 55) return 'Expert';
  if (worldId <= 85) return 'Master';
  return 'Mythic';
}

export const WORLDS: WorldMeta[] = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1;
  const biomeIndex = Math.floor(index / 10);
  const biome = BIOMES[biomeIndex];
  const worldInBiome = index % 10;
  const adj = ADJECTIVES[(biomeIndex + worldInBiome * 2) % ADJECTIVES.length];
  const noun = NOUNS[worldInBiome % NOUNS.length];
  const name =
    id === 1
      ? 'Meadow Stepping Stones'
      : id === 50
        ? 'Archipelago Crown'
        : id === 100
          ? 'The Astral Crown'
          : `${adj} ${noun}`;

  return {
    id,
    name,
    biomeId: biome.id,
    biomeName: biome.name,
    difficulty: getDifficultyForWorld(id),
    parTimeSec: 28 + Math.floor(id * 0.25),
  };
});

export function getWorldMeta(worldId: number): WorldMeta {
  const clamped = Math.max(1, Math.min(100, worldId));
  return WORLDS[clamped - 1];
}

export function getBiomeForWorld(worldId: number): BiomeTheme {
  const meta = getWorldMeta(worldId);
  return BIOMES[meta.biomeId - 1];
}

/**
 * Generates a deterministic, mathematically solvable 3D obstacle course
 * for any World (1..100). Every world ends with a clearly marked Hard Stage
 * gauntlet and Finish Trophy Altar.
 */
export function generateWorldCourse(worldId: number): WorldCourse {
  const meta = getWorldMeta(worldId);
  const biome = getBiomeForWorld(worldId);
  const rand = mulberry32(worldId * 7919 + 4241);

  const platforms: PlatformDef[] = [];
  const hazards: HazardDef[] = [];

  // Scale challenge subtly from World 1 to World 100 while staying 100% solvable at Speed 1
  const tierFactor = (worldId - 1) / 99; // 0..1

  let curX = 0;
  let curY = 0;
  let curZ = 0;
  let platCounter = 0;
  let hazardCounter = 0;

  const nextId = (prefix: string) => `${prefix}_${++platCounter}`;
  const nextHazId = () => `haz_${++hazardCounter}`;

  // 1. Start Plaza
  platforms.push({
    id: nextId('start'),
    kind: 'solid',
    position: [0, 0, 0],
    size: [9, 1.4, 9],
    isHardSection: false,
  });

  curZ -= 4.5;

  // 2. Section 1: Approach Run (5–7 varied platforms)
  const approachCount = 5 + (worldId % 3);
  for (let i = 0; i < approachCount; i++) {
    const gap = 2.6 + rand() * (1.2 + tierFactor * 0.8); // 2.6..4.6 (always comfortable)
    const width = 4.2 - tierFactor * 0.8 + rand() * 1.1; // 3.4..5.3
    const depth = 4.2 + rand() * 1.4;
    const dx = (rand() - 0.5) * 3.8;
    const dy = (rand() - 0.25) * 1.3; // mostly flat or gentle climb

    curX = Math.max(-9, Math.min(9, curX + dx));
    curY += Math.max(-1.0, Math.min(1.4, dy));
    curZ -= gap + depth * 0.5;

    const roll = rand();
    let kind: PlatformDef['kind'] = 'solid';
    if (i === 2 && roll > 0.35) {
      kind = 'boost';
    } else if (i >= 3 && roll > 0.65) {
      kind = 'moving';
    }

    platforms.push({
      id: nextId('app'),
      kind,
      position: [curX, curY, curZ],
      size: [width, 1.0, depth],
      isHardSection: false,
      moveAxis: kind === 'moving' ? (rand() > 0.5 ? 'x' : 'y') : undefined,
      moveRange: kind === 'moving' ? 2.4 + rand() * 1.2 : undefined,
      moveSpeed: kind === 'moving' ? 1.2 + tierFactor * 0.7 : undefined,
      movePhase: rand() * Math.PI * 2,
    });

    // Optional lava strip on wide solid platform
    if (kind === 'solid' && depth > 4.6 && rand() > 0.55) {
      hazards.push({
        id: nextHazId(),
        kind: 'lava',
        position: [curX, curY + 0.54, curZ],
        size: [width * 0.92, 0.14, 0.95],
      });
    }

    curZ -= depth * 0.5;
  }

  // 3. Mid-Course Checkpoint & Hard Stage Entry Gate
  const gateGap = 3.0;
  const gateDepth = 7.5;
  curX *= 0.4;
  curY += 0.4;
  curZ -= gateGap + gateDepth * 0.5;

  platforms.push({
    id: nextId('cp1'),
    kind: 'checkpoint',
    position: [curX, curY, curZ],
    size: [7.5, 1.2, gateDepth],
    isHardSection: false,
    checkpointIndex: 1,
  });

  // Hard Stage Archway Gate at the front edge of the checkpoint plaza
  platforms.push({
    id: nextId('hardgate'),
    kind: 'hardGate',
    position: [curX, curY + 0.6, curZ - gateDepth * 0.42],
    size: [7.2, 0.2, 0.6],
    isHardSection: true,
  });

  curZ -= gateDepth * 0.5;

  // 4. Section 2: HARD STAGE GAUNTLET (7–10 high-skill obstacles)
  const hardCount = 7 + Math.min(4, Math.floor(worldId / 25));
  for (let i = 0; i < hardCount; i++) {
    const patternRoll = (i + worldId) % 5;
    const gap = 3.1 + rand() * (1.3 + tierFactor * 0.9); // max ~5.3 (guaranteed jumpable at Speed 1!)
    let width = 3.2 - tierFactor * 0.65 + rand() * 0.8;
    let depth = 3.8 + rand() * 1.4;
    let dy = 0.25 + rand() * 0.85;
    let dx = (rand() - 0.5) * 4.2;

    let kind: PlatformDef['kind'] = 'solid';

    if (patternRoll === 0) {
      // Moving bridge
      kind = 'moving';
      width = 3.1;
      depth = 3.6;
      dy = 0.3;
    } else if (patternRoll === 1) {
      // Sweeper hazard platform
      kind = 'solid';
      width = 4.6;
      depth = 5.4;
      dx *= 0.5;
    } else if (patternRoll === 2) {
      // Narrow balance beam or phasing tile
      if (rand() > 0.45) {
        kind = 'phasing';
        width = 3.0;
        depth = 3.4;
      } else {
        kind = 'solid';
        width = 1.65 - tierFactor * 0.25; // sleek narrow beam
        depth = 6.2;
        dx *= 0.35;
      }
    } else if (patternRoll === 3) {
      // Bounce pad launch onto elevated platform
      kind = 'bounce';
      width = 3.2;
      depth = 3.2;
      dy = 0.0;
    } else {
      // Lava hurdle platform
      kind = 'solid';
      width = 4.2;
      depth = 5.6;
    }

    // If previous platform was a bounce pad, place this one higher up!
    const prevPlat = platforms[platforms.length - 1];
    if (prevPlat && prevPlat.kind === 'bounce') {
      dy = 3.4; // bounce pad lifts vy=19.5 -> apex ~6.3 units, so +3.4 is effortless and thrilling
      width = Math.max(width, 4.0);
      depth = Math.max(depth, 4.4);
    }

    curX = Math.max(-10, Math.min(10, curX + dx));
    curY += dy;
    curZ -= gap + depth * 0.5;

    const platId = nextId('hard');
    platforms.push({
      id: platId,
      kind,
      position: [curX, curY, curZ],
      size: [width, 0.95, depth],
      isHardSection: true,
      moveAxis: kind === 'moving' ? (i % 2 === 0 ? 'x' : 'z') : undefined,
      moveRange: kind === 'moving' ? (i % 2 === 0 ? 3.2 + tierFactor * 1.2 : 2.0) : undefined,
      moveSpeed: kind === 'moving' ? 1.55 + tierFactor * 1.05 : undefined,
      movePhase: rand() * Math.PI * 2,
      phaseOffset: kind === 'phasing' ? rand() * 3.0 : undefined,
      phasePeriod: kind === 'phasing' ? 4.2 - tierFactor * 0.6 : undefined,
    });

    // Add Hard Stage hazards
    if (patternRoll === 1 && kind === 'solid') {
      hazards.push({
        id: nextHazId(),
        kind: 'sweeper',
        position: [curX, curY + 0.85, curZ],
        size: [0.4, 0.4, width * 0.96],
        spinSpeed: (1.7 + tierFactor * 1.35) * (rand() > 0.5 ? 1 : -1),
        spinPhase: rand() * Math.PI * 2,
        armLength: width * 0.95,
      });
    } else if (patternRoll === 4 && kind === 'solid') {
      // Double lava hurdles on longer platform
      hazards.push({
        id: nextHazId(),
        kind: 'lava',
        position: [curX, curY + 0.52, curZ - 1.1],
        size: [width * 0.94, 0.14, 0.85],
      });
      hazards.push({
        id: nextHazId(),
        kind: 'lava',
        position: [curX, curY + 0.52, curZ + 1.1],
        size: [width * 0.94, 0.14, 0.85],
      });
    }

    curZ -= depth * 0.5;
  }

  // 5. Final Victory Plaza & Trophy Portal
  const finishGap = 3.2;
  const finishSize = 10.0;
  curX *= 0.35;
  curY += 0.5;
  curZ -= finishGap + finishSize * 0.5;

  platforms.push({
    id: nextId('finish'),
    kind: 'finish',
    position: [curX, curY, curZ],
    size: [finishSize, 1.5, finishSize],
    isHardSection: true,
  });

  // Compute lowest Y for fall respawn
  let minY = 0;
  for (const p of platforms) {
    if (p.position[1] < minY) minY = p.position[1];
  }

  return {
    meta,
    biome,
    spawnPoint: [0, 1.2, 1.2],
    platforms,
    hazards,
    fallResetY: minY - 14,
  };
}
