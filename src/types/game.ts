export type DifficultyTier = 'Hard' | 'Expert' | 'Master' | 'Mythic';

export interface BiomeTheme {
  id: number;
  name: string;
  subtitle: string;
  skyZenith: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  hemiSky: string;
  hemiGround: string;
  platformPrimary: string;
  platformSecondary: string;
  hardPlatformPrimary: string;
  accentColor: string;
  hazardColor: string;
  propType: 'crystal' | 'mesa' | 'spire' | 'forge' | 'arch' | 'pagoda' | 'prism' | 'gear' | 'pillar' | 'star';
}

export interface WorldMeta {
  id: number; // 1..100
  name: string;
  biomeId: number;
  biomeName: string;
  difficulty: DifficultyTier;
  parTimeSec: number;
}

export type PlatformKind =
  | 'solid'
  | 'moving'
  | 'phasing'
  | 'bounce'
  | 'boost'
  | 'checkpoint'
  | 'hardGate'
  | 'finish';

export interface PlatformDef {
  id: string;
  kind: PlatformKind;
  position: [number, number, number];
  size: [number, number, number]; // width (x), height (y), depth (z)
  isHardSection: boolean;
  // Moving platform params
  moveAxis?: 'x' | 'y' | 'z';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  // Phasing platform params
  phaseOffset?: number;
  phasePeriod?: number;
  // Checkpoint index
  checkpointIndex?: number;
}

export interface HazardDef {
  id: string;
  kind: 'lava' | 'sweeper';
  position: [number, number, number];
  size: [number, number, number];
  // Sweeper params
  spinSpeed?: number;
  spinPhase?: number;
  armLength?: number;
}

export interface WorldCourse {
  meta: WorldMeta;
  biome: BiomeTheme;
  spawnPoint: [number, number, number];
  platforms: PlatformDef[];
  hazards: HazardDef[];
  fallResetY: number;
}

export type CharacterId = 'aero' | 'titan' | 'ninja' | 'cyber' | 'astronaut' | 'crown';

export interface PlayerProgress {
  playerId: string;
  name: string;
  color: string;
  characterId: CharacterId;
  trophies: number;
  speed: number;
  level: number;
  currentWorld: number;
  completedWorlds: number[];
}

export interface RemotePlayerState {
  id: string;
  name: string;
  color: string;
  characterId: CharacterId;
  worldId: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  vy: number;
  moving: boolean;
  grounded: boolean;
  flying?: boolean;
  trophies: number;
  speed: number;
  level: number;
}

export interface ProjectedLabel {
  id: string;
  name: string;
  level: number;
  color: string;
  screenX: number;
  screenY: number;
  visible: boolean;
  isLocal?: boolean;
  tag?: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  color: string;
  characterId: CharacterId;
  trophies: number;
  speed: number;
  level: number;
  currentWorld: number;
  online: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  worldId: number;
}

export interface StageCompletionResult {
  worldId: number;
  worldName: string;
  trophiesAwarded: number;
  speedAwarded: number;
  newTrophies: number;
  newSpeed: number;
  newLevel: number;
  isFirstClear: boolean;
}

export interface AdminSettings {
  godMode: boolean;
  noclip: boolean;
  speedMult: number;
  jumpMult: number;
  gravityMult: number;
  playerScale: number;
  rainbowAura: boolean;
}

export type AdminGrantAction = 'plus10' | 'plus100' | 'unlockAll' | 'reset';

