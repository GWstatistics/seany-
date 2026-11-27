import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, '.sean-obby-data.json');

type CharacterId = 'aero' | 'titan' | 'ninja' | 'cyber' | 'astronaut' | 'crown';

interface StoredPlayer {
  id: string;
  name: string;
  color: string;
  characterId: CharacterId;
  trophies: number;
  speed: number;
  level: number;
  currentWorld: number;
  completedWorlds: number[];
  bestTimes: Record<number, number>;
  updatedAt: number;
}

interface ActivePlayerState {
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
  flying: boolean;
  trophies: number;
  speed: number;
  level: number;
}

interface ChatRecord {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  worldId: number;
}

const storedPlayers = new Map<string, StoredPlayer>();
const activePlayers = new Map<string, ActivePlayerState>();
const clientSockets = new Map<WebSocket, string>();
const chatHistory: ChatRecord[] = [];

function loadPersistedData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as { players?: StoredPlayer[] };
      if (Array.isArray(parsed.players)) {
        for (const p of parsed.players) {
          if (p && typeof p.id === 'string') {
            storedPlayers.set(p.id, p);
          }
        }
      }
    }
  } catch {
    // Start fresh if file is missing or unreadable
  }
}

let saveTimer: NodeJS.Timeout | null = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const payload = JSON.stringify({ players: Array.from(storedPlayers.values()) });
      fs.writeFileSync(DATA_FILE, payload, 'utf-8');
    } catch {
      // Ignore write errors in read-only environments
    }
  }, 1500);
}

loadPersistedData();

function sanitizeName(raw: unknown, fallback = 'Runner'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[^\w\s-]/g, '').trim().slice(0, 18);
  return cleaned || fallback;
}

function sanitizeColor(raw: unknown, fallback = '#06b6d4'): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) {
    return raw;
  }
  return fallback;
}

const VALID_CHARACTERS = new Set<CharacterId>(['aero', 'titan', 'ninja', 'cyber', 'astronaut', 'crown']);
function sanitizeCharacterId(raw: unknown, fallback: CharacterId = 'aero'): CharacterId {
  if (typeof raw === 'string' && VALID_CHARACTERS.has(raw as CharacterId)) {
    return raw as CharacterId;
  }
  return fallback;
}

function clampWorld(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(100, Math.floor(n)));
}

function getLeaderboard() {
  const onlineIds = new Set(activePlayers.keys());
  return Array.from(storedPlayers.values())
    .sort((a, b) => b.trophies - a.trophies || b.level - a.level || b.updatedAt - a.updatedAt)
    .slice(0, 30)
    .map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      characterId: p.characterId || 'aero',
      trophies: p.trophies,
      speed: p.speed,
      level: p.level,
      currentWorld: p.currentWorld,
      online: onlineIds.has(p.id),
    }));
}

function getWorldCounts(): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const p of activePlayers.values()) {
    counts[p.worldId] = (counts[p.worldId] || 0) + 1;
  }
  return counts;
}

function broadcastAll(payload: unknown) {
  const msg = JSON.stringify(payload);
  for (const ws of clientSockets.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  }
}

function broadcastPlayersSnapshot() {
  const list = Array.from(activePlayers.values());
  const msg = JSON.stringify({ type: 'players:sync', players: list });
  for (const ws of clientSockets.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, online: activePlayers.size, worlds: 100 });
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({ leaderboard: getLeaderboard(), onlineCount: activePlayers.size });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = data.type;

      if (type === 'join') {
        const playerId =
          typeof data.playerId === 'string' && data.playerId.length >= 6 && data.playerId.length <= 64
            ? data.playerId
            : `p_${Math.random().toString(36).slice(2, 10)}`;
        const worldId = clampWorld(data.worldId);
        const existing = storedPlayers.get(playerId);

        const stored: StoredPlayer = existing
          ? {
              ...existing,
              name: sanitizeName(data.name, existing.name),
              color: sanitizeColor(data.color, existing.color),
              characterId: sanitizeCharacterId(data.characterId, existing.characterId || 'aero'),
              currentWorld: worldId,
              updatedAt: Date.now(),
            }
          : {
              id: playerId,
              name: sanitizeName(data.name, `Sean-${playerId.slice(-4).toUpperCase()}`),
              color: sanitizeColor(data.color, '#06b6d4'),
              characterId: sanitizeCharacterId(data.characterId, 'aero'),
              trophies: 0,
              speed: 1,
              level: 1,
              currentWorld: worldId,
              completedWorlds: [],
              bestTimes: {},
              updatedAt: Date.now(),
            };

        storedPlayers.set(playerId, stored);
        scheduleSave();

        clientSockets.set(ws, playerId);
        activePlayers.set(playerId, {
          id: playerId,
          name: stored.name,
          color: stored.color,
          characterId: stored.characterId,
          worldId: stored.currentWorld,
          x: 0,
          y: 1.2,
          z: 1.2,
          yaw: 0,
          vy: 0,
          moving: false,
          grounded: true,
          flying: false,
          trophies: stored.trophies,
          speed: stored.speed,
          level: stored.level,
        });

        ws.send(
          JSON.stringify({
            type: 'init',
            player: stored,
            players: Array.from(activePlayers.values()),
            leaderboard: getLeaderboard(),
            worldCounts: getWorldCounts(),
            chat: chatHistory.slice(-40),
          })
        );

        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
        return;
      }

      const playerId = clientSockets.get(ws);
      if (!playerId) return;
      const active = activePlayers.get(playerId);
      const stored = storedPlayers.get(playerId);
      if (!active || !stored) return;

      if (type === 'player:move') {
        active.x = Number(data.x) || 0;
        active.y = Number(data.y) || 0;
        active.z = Number(data.z) || 0;
        active.yaw = Number(data.yaw) || 0;
        active.vy = Number(data.vy) || 0;
        active.moving = Boolean(data.moving);
        active.grounded = Boolean(data.grounded);
        active.flying = Boolean(data.flying);
        return;
      }

      if (type === 'world:change') {
        const worldId = clampWorld(data.worldId);
        active.worldId = worldId;
        active.x = 0;
        active.y = 1.2;
        active.z = 1.2;
        stored.currentWorld = worldId;
        stored.updatedAt = Date.now();
        scheduleSave();

        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
        return;
      }

      if (type === 'profile:update') {
        const nextName = sanitizeName(data.name, stored.name);
        const nextColor = sanitizeColor(data.color, stored.color);
        const nextCharacter = sanitizeCharacterId(data.characterId, stored.characterId || 'aero');
        stored.name = nextName;
        stored.color = nextColor;
        stored.characterId = nextCharacter;
        stored.updatedAt = Date.now();
        active.name = nextName;
        active.color = nextColor;
        active.characterId = nextCharacter;
        scheduleSave();

        ws.send(JSON.stringify({ type: 'player:sync', player: stored }));
        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
        return;
      }

      if (type === 'stage:complete') {
        const worldId = clampWorld(data.worldId);

        // Authoritative reward: +1 Trophy, +1 Speed, +1 Level Up per Hard Stage completion
        stored.trophies += 1;
        stored.speed += 1;
        stored.level += 1;
        stored.updatedAt = Date.now();

        const isFirstClear = !stored.completedWorlds.includes(worldId);
        if (isFirstClear) {
          stored.completedWorlds.push(worldId);
        }

        active.trophies = stored.trophies;
        active.speed = stored.speed;
        active.level = stored.level;
        scheduleSave();

        ws.send(
          JSON.stringify({
            type: 'stage:rewarded',
            player: stored,
            result: {
              worldId,
              trophiesAwarded: 1,
              speedAwarded: 1,
              newTrophies: stored.trophies,
              newSpeed: stored.speed,
              newLevel: stored.level,
              isFirstClear,
            },
          })
        );

        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
        return;
      }

      if (type === 'admin:grant') {
        const action = data.action;
        if (action === 'plus10') {
          stored.trophies += 10;
          stored.speed += 10;
          stored.level += 10;
        } else if (action === 'plus100') {
          stored.trophies += 100;
          stored.speed += 100;
          stored.level += 100;
        } else if (action === 'unlockAll') {
          stored.completedWorlds = Array.from({ length: 100 }, (_, i) => i + 1);
        } else if (action === 'reset') {
          stored.trophies = 0;
          stored.speed = 1;
          stored.level = 1;
          stored.completedWorlds = [];
        } else {
          return;
        }

        stored.updatedAt = Date.now();
        active.trophies = stored.trophies;
        active.speed = stored.speed;
        active.level = stored.level;
        scheduleSave();

        ws.send(JSON.stringify({ type: 'player:sync', player: stored }));
        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
        return;
      }

      if (type === 'admin:announce') {
        if (typeof data.text !== 'string') return;
        const text = data.text.trim().slice(0, 120);
        if (!text) return;
        broadcastAll({
          type: 'admin:announcement',
          senderName: stored.name,
          text,
        });
        return;
      }

      if (type === 'chat:send') {
        if (typeof data.text !== 'string') return;
        const text = data.text.trim().slice(0, 140);
        if (!text) return;

        const record: ChatRecord = {
          id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: playerId,
          senderName: stored.name,
          senderColor: stored.color,
          text,
          timestamp: Date.now(),
          worldId: active.worldId,
        };
        chatHistory.push(record);
        if (chatHistory.length > 60) chatHistory.shift();

        broadcastAll({ type: 'chat:message', message: record });
      }
    });

    ws.on('close', () => {
      const playerId = clientSockets.get(ws);
      clientSockets.delete(ws);
      if (playerId) {
        // Only remove if no other socket holds this playerId
        const stillConnected = Array.from(clientSockets.values()).includes(playerId);
        if (!stillConnected) {
          activePlayers.delete(playerId);
        }
        broadcastAll({
          type: 'meta:update',
          leaderboard: getLeaderboard(),
          worldCounts: getWorldCounts(),
        });
      }
    });
  });

  // Broadcast live player positions 20 times per second
  setInterval(() => {
    if (activePlayers.size > 0 && clientSockets.size > 0) {
      broadcastPlayersSnapshot();
    }
  }, 50);

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Sean 3D Online Obby running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
