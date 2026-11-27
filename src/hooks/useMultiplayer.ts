import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdminGrantAction,
  CharacterId,
  ChatMessage,
  LeaderboardEntry,
  PlayerProgress,
  RemotePlayerState,
  StageCompletionResult,
} from '../types/game';
import { getWorldMeta } from '../game/worlds';

const STORAGE_KEY = 'sean_obby_player_v1';

function getOrCreateLocalPlayer(): PlayerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProgress;
      if (parsed && typeof parsed.playerId === 'string') {
        return {
          ...parsed,
          characterId: parsed.characterId || 'aero',
        };
      }
    }
  } catch {
    // ignore
  }
  const id = `runner_${Math.random().toString(36).slice(2, 10)}`;
  const initial: PlayerProgress = {
    playerId: id,
    name: `Sean-${id.slice(-4).toUpperCase()}`,
    color: '#06b6d4',
    characterId: 'aero',
    trophies: 0,
    speed: 1,
    level: 1,
    currentWorld: 1,
    completedWorlds: [],
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

function saveLocalPlayer(p: PlayerProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function useMultiplayer(
  onStageRewarded: (result: StageCompletionResult) => void,
  onAnnouncement?: (senderName: string, text: string) => void
) {
  const [player, setPlayer] = useState<PlayerProgress>(() => getOrCreateLocalPlayer());
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [worldCounts, setWorldCounts] = useState<Record<number, number>>({});
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef(player);
  playerRef.current = player;

  const rewardCbRef = useRef(onStageRewarded);
  rewardCbRef.current = onStageRewarded;
  const announceCbRef = useRef(onAnnouncement);
  announceCbRef.current = onAnnouncement;

  useEffect(() => {
    let closed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        const cur = playerRef.current;
        ws.send(
          JSON.stringify({
            type: 'join',
            playerId: cur.playerId,
            name: cur.name,
            color: cur.color,
            characterId: cur.characterId,
            worldId: cur.currentWorld,
          })
        );
      };

      ws.onmessage = (ev) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(ev.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        if (data.type === 'init') {
          const srvPlayer = data.player as PlayerProgress | undefined;
          if (srvPlayer) {
            // Merge server & local progression keeping highest earned stats if reconnecting
            const local = playerRef.current;
            const merged: PlayerProgress = {
              ...srvPlayer,
              playerId: (srvPlayer as unknown as { id?: string }).id || local.playerId,
              trophies: Math.max(srvPlayer.trophies, local.trophies),
              speed: Math.max(srvPlayer.speed, local.speed),
              level: Math.max(srvPlayer.level, local.level),
              completedWorlds: Array.from(
                new Set([...(srvPlayer.completedWorlds || []), ...(local.completedWorlds || [])])
              ),
            };
            saveLocalPlayer(merged);
            setPlayer(merged);
          }
          if (Array.isArray(data.players)) setRemotePlayers(data.players as RemotePlayerState[]);
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard as LeaderboardEntry[]);
          if (data.worldCounts) setWorldCounts(data.worldCounts as Record<number, number>);
          if (Array.isArray(data.chat)) setChat(data.chat as ChatMessage[]);
        } else if (data.type === 'players:sync') {
          if (Array.isArray(data.players)) {
            setRemotePlayers(data.players as RemotePlayerState[]);
          }
        } else if (data.type === 'meta:update') {
          if (Array.isArray(data.leaderboard)) setLeaderboard(data.leaderboard as LeaderboardEntry[]);
          if (data.worldCounts) setWorldCounts(data.worldCounts as Record<number, number>);
        } else if (data.type === 'player:sync') {
          const srvPlayer = data.player as PlayerProgress | undefined;
          if (srvPlayer) {
            const next: PlayerProgress = {
              ...playerRef.current,
              ...srvPlayer,
              playerId: (srvPlayer as unknown as { id?: string }).id || playerRef.current.playerId,
            };
            saveLocalPlayer(next);
            setPlayer(next);
          }
        } else if (data.type === 'stage:rewarded') {
          const srvPlayer = data.player as PlayerProgress | undefined;
          const res = data.result as Omit<StageCompletionResult, 'worldName'> | undefined;
          if (srvPlayer) {
            const next: PlayerProgress = {
              ...playerRef.current,
              ...srvPlayer,
              playerId: (srvPlayer as unknown as { id?: string }).id || playerRef.current.playerId,
            };
            saveLocalPlayer(next);
            setPlayer(next);
          }
          if (res) {
            const meta = getWorldMeta(res.worldId);
            rewardCbRef.current({
              ...res,
              worldName: meta.name,
            });
          }
        } else if (data.type === 'chat:message') {
          const msg = data.message as ChatMessage | undefined;
          if (msg) {
            setChat((prev) => [...prev.slice(-49), msg]);
          }
        } else if (data.type === 'admin:announcement') {
          if (typeof data.text === 'string' && typeof data.senderName === 'string') {
            announceCbRef.current?.(data.senderName, data.text);
          }
        }
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
        if (!closed) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer !== null) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  const sendMove = useCallback(
    (pos: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      vy: number;
      moving: boolean;
      grounded: boolean;
      flying: boolean;
    }) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'player:move', ...pos }));
      }
    },
    []
  );

  const changeWorld = useCallback((worldId: number) => {
    const clamped = Math.max(1, Math.min(100, worldId));
    setPlayer((prev) => {
      const next = { ...prev, currentWorld: clamped };
      saveLocalPlayer(next);
      return next;
    });
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'world:change', worldId: clamped }));
    }
  }, []);

  const updateProfile = useCallback((name: string, color: string, characterId: CharacterId) => {
    setPlayer((prev) => {
      const next = { ...prev, name, color, characterId };
      saveLocalPlayer(next);
      return next;
    });
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'profile:update', name, color, characterId }));
    }
  }, []);

  const completeHardStage = useCallback((worldId: number) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'stage:complete', worldId }));
    } else {
      // Offline resilient fallback: still award +1 Trophy, +1 Speed, +1 Level Up
      const prev = playerRef.current;
      const isFirstClear = !prev.completedWorlds.includes(worldId);
      const next: PlayerProgress = {
        ...prev,
        trophies: prev.trophies + 1,
        speed: prev.speed + 1,
        level: prev.level + 1,
        completedWorlds: isFirstClear ? [...prev.completedWorlds, worldId] : prev.completedWorlds,
      };
      saveLocalPlayer(next);
      setPlayer(next);
      rewardCbRef.current({
        worldId,
        worldName: getWorldMeta(worldId).name,
        trophiesAwarded: 1,
        speedAwarded: 1,
        newTrophies: next.trophies,
        newSpeed: next.speed,
        newLevel: next.level,
        isFirstClear,
      });
    }
  }, []);

  const sendChat = useCallback((text: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'chat:send', text }));
    }
  }, []);

  const sendAdminGrant = useCallback((action: AdminGrantAction) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'admin:grant', action }));
    } else {
      setPlayer((prev) => {
        let next = { ...prev };
        if (action === 'plus10') {
          next = { ...prev, trophies: prev.trophies + 10, speed: prev.speed + 10, level: prev.level + 10 };
        } else if (action === 'plus100') {
          next = { ...prev, trophies: prev.trophies + 100, speed: prev.speed + 100, level: prev.level + 100 };
        } else if (action === 'unlockAll') {
          next = { ...prev, completedWorlds: Array.from({ length: 100 }, (_, i) => i + 1) };
        } else if (action === 'reset') {
          next = { ...prev, trophies: 0, speed: 1, level: 1, completedWorlds: [] };
        }
        saveLocalPlayer(next);
        return next;
      });
    }
  }, []);

  const sendAdminAnnouncement = useCallback((text: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'admin:announce', text }));
    } else {
      announceCbRef.current?.(playerRef.current.name, text);
    }
  }, []);

  return {
    player,
    remotePlayers,
    leaderboard,
    worldCounts,
    chat,
    connected,
    sendMove,
    changeWorld,
    updateProfile,
    completeHardStage,
    sendChat,
    sendAdminGrant,
    sendAdminAnnouncement,
  };
}
