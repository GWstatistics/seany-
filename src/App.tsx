import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Feather,
  Flag,
  Globe,
  RotateCcw,
  Shield,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ProfileModal } from './components/ProfileModal';
import { TouchControls } from './components/TouchControls';
import { VictoryModal } from './components/VictoryModal';
import { WorldsModal } from './components/WorldsModal';
import { soundEngine } from './game/audio';
import { ObbyEngine } from './game/ObbyEngine';
import { getWorldMeta } from './game/worlds';
import { useMultiplayer } from './hooks/useMultiplayer';
import { AdminSettings, ProjectedLabel, StageCompletionResult } from './types/game';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ObbyEngine | null>(null);

  const [bannerText, setBannerText] = useState<string | null>(null);
  const [victoryResult, setVictoryResult] = useState<StageCompletionResult | null>(null);
  const [activeModal, setActiveModal] = useState<'worlds' | 'leaderboard' | 'profile' | 'admin' | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [contextLost, setContextLost] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [adminSettings, setAdminSettings] = useState<AdminSettings>({
    godMode: false,
    noclip: false,
    speedMult: 1,
    jumpMult: 1,
    gravityMult: 1,
    playerScale: 1,
    rainbowAura: false,
  });

  const bannerTimerRef = useRef<number | null>(null);
  const showBanner = useCallback((msg: string, durationMs = 3400) => {
    setBannerText(msg);
    if (bannerTimerRef.current !== null) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerText(null);
    }, durationMs);
  }, []);

  const handleStageRewarded = useCallback((result: StageCompletionResult) => {
    setVictoryResult(result);
  }, []);

  const handleAnnouncement = useCallback(
    (senderName: string, text: string) => {
      showBanner(`[Admin · ${senderName}] ${text}`, 5000);
    },
    [showBanner]
  );

  const {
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
  } = useMultiplayer(handleStageRewarded, handleAnnouncement);

  const worldMeta = useMemo(() => getWorldMeta(player.currentWorld), [player.currentWorld]);

  // Refs for stable engine callbacks
  const completeRef = useRef(completeHardStage);
  completeRef.current = completeHardStage;
  const sendMoveRef = useRef(sendMove);
  sendMoveRef.current = sendMove;
  const showBannerRef = useRef(showBanner);
  showBannerRef.current = showBanner;

  // Mount Three.js ObbyEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new ObbyEngine(
      container,
      player.currentWorld,
      player.characterId,
      player.color,
      player.speed,
      {
        onStageComplete(worldId) {
          completeRef.current(worldId);
        },
        onEnterHardStage() {
          showBannerRef.current('Hard Stage — Clear the gauntlet for +1 Trophy, +1 Speed & Level Up', 4200);
        },
        onCheckpoint(index) {
          showBannerRef.current(`Checkpoint ${index} Saved`, 2200);
        },
        onFlyChange(flying) {
          setIsFlying(flying);
          showBannerRef.current(
            flying ? 'Fly Mode Active — Space Ascend · Shift/C Descend' : 'Fly Mode Off',
            2600
          );
        },
        onPlayerMoveSync(state) {
          sendMoveRef.current(state);
        },
        onLabelsUpdate(labels) {
          setProjectedLabels(labels);
        },
        onContextLost(lost) {
          setContextLost(lost);
        },
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once for WebGL stability
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync world changes into engine
  const prevWorldRef = useRef(player.currentWorld);
  useEffect(() => {
    if (prevWorldRef.current !== player.currentWorld) {
      prevWorldRef.current = player.currentWorld;
      setVictoryResult(null);
      engineRef.current?.loadWorld(player.currentWorld);
      showBanner(`World ${player.currentWorld} · ${getWorldMeta(player.currentWorld).name}`, 2600);
    }
  }, [player.currentWorld, showBanner]);

  // Sync character archetype, suit color, and speed stat into engine
  useEffect(() => {
    engineRef.current?.setPlayerProfile(player.characterId, player.color, player.speed);
  }, [player.characterId, player.color, player.speed]);

  // Sync admin overrides into engine
  useEffect(() => {
    engineRef.current?.setAdminSettings(adminSettings);
  }, [adminSettings]);

  // Sync remote multiplayer players into engine
  useEffect(() => {
    engineRef.current?.syncRemotePlayers(remotePlayers, player.playerId);
  }, [remotePlayers, player.playerId]);

  // Keyboard shortcut H to toggle bottom controls dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
      } else if (e.code === 'Escape') {
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleSelectWorld = (worldId: number) => {
    setVictoryResult(null);
    changeWorld(worldId);
  };

  const handleReplay = () => {
    setVictoryResult(null);
    engineRef.current?.restartWorld();
  };

  const onlineInWorld = remotePlayers.filter((p) => p.worldId === player.currentWorld).length;
  const totalOnline = Math.max(1, remotePlayers.length);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070b14]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* WebGL Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14] text-center p-6">
          <div className="max-w-sm">
            <h2 className="font-display text-xl font-bold text-white">Graphics Context Paused</h2>
            <p className="text-sm text-slate-400 mt-2">
              Your browser paused 3D rendering. Restoring graphics automatically or reload the page.
            </p>
          </div>
        </div>
      )}

      {/* Projected 3D Player Nameplates (Local OWNER + Remote Players) */}
      <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
        {projectedLabels.map((lbl) => {
          if (!lbl.visible) return null;
          if (lbl.isLocal) {
            return (
              <div
                key={lbl.id}
                style={{
                  transform: `translate3d(${lbl.screenX}px, ${lbl.screenY}px, 0) translate(-50%, -100%)`,
                }}
                className="absolute top-0 left-0 flex flex-col items-center whitespace-nowrap"
              >
                <div className="px-2.5 py-0.5 rounded-md bg-[#090e1a]/92 border border-amber-400/75 shadow-lg flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-display text-[11px] font-bold tracking-widest text-amber-300">
                    {lbl.tag || 'OWNER'}
                  </span>
                  <span aria-hidden="true" className="text-slate-600 text-[10px]">·</span>
                  <span className="text-[11px] font-medium text-white">{player.name}</span>
                </div>
              </div>
            );
          }
          return (
            <div
              key={lbl.id}
              style={{
                transform: `translate3d(${lbl.screenX}px, ${lbl.screenY}px, 0) translate(-50%, -100%)`,
              }}
              className="absolute top-0 left-0 px-2 py-0.5 rounded bg-[#090e1a]/85 border border-white/15 text-[11px] font-medium text-white whitespace-nowrap"
            >
              <span className="inline-block w-2 h-2 rounded-xs mr-1.5" style={{ backgroundColor: lbl.color }} />
              <span>{lbl.name}</span>
              <span className="text-slate-400 ml-1.5 font-mono-tabular">Lv.{lbl.level}</span>
            </div>
          );
        })}
      </div>

      {/* Top HUD Bar (Clean, single-row, zero pill clutter, zero backdrop-blur) */}
      <header className="fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-4 px-4 lg:px-6 h-14 bg-[#090e1a]/88 border-b border-white/10">
        {/* Zone 1: Brand & World Context */}
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-lg font-bold tracking-wider text-white whitespace-nowrap shrink-0">
            SEAN
          </span>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 min-w-0">
            <span className="font-mono-tabular font-semibold text-cyan-300 whitespace-nowrap">
              World {worldMeta.id}/100
            </span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="truncate font-medium text-white max-w-[180px]">{worldMeta.name}</span>
            <span aria-hidden="true" className="hidden lg:inline text-slate-500">·</span>
            <span className="hidden lg:inline text-slate-400 whitespace-nowrap">{worldMeta.biomeName}</span>
          </div>
        </div>

        {/* Zone 2: Live Progression Stats (Tabular Numerals) */}
        <div className="flex items-center gap-3 md:gap-5 text-xs font-mono-tabular shrink-0">
          <div className="flex items-center gap-1.5 text-amber-400" title="Trophies">
            <Trophy className="w-3.5 h-3.5" />
            <span className="font-bold">{player.trophies}</span>
            <span className="hidden md:inline text-slate-400 font-sans">Trophies</span>
          </div>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <div className="text-cyan-300" title="Runner Speed">
            <span className="font-bold">{player.speed}</span>
            <span className="ml-1 text-slate-400 font-sans">Speed</span>
          </div>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <div className="text-emerald-300" title="Runner Level">
            <span className="font-bold">Lv.{player.level}</span>
          </div>
          <span aria-hidden="true" className="hidden lg:inline text-slate-600">·</span>
          <div className="hidden lg:block text-slate-300 font-sans">
            {connected ? `${totalOnline} Online` : 'Offline'}
            {onlineInWorld > 1 ? ` (${onlineInWorld} here)` : ''}
          </div>
        </div>

        {/* Zone 3: Functional Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setActiveModal('worlds')}
            className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Worlds</span>
          </button>
          <button
            onClick={() => setActiveModal('leaderboard')}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs transition-colors whitespace-nowrap shrink-0"
          >
            Rankings
          </button>
          <button
            onClick={() => setActiveModal('profile')}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            aria-label="Choose Character"
            title={`Runner: ${player.name}`}
          >
            <User className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Character</span>
          </button>
          <button
            onClick={() => setActiveModal('admin')}
            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 font-semibold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            aria-label="Admin Panel"
            title="Admin Command Panel"
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin</span>
          </button>
          <button
            onClick={toggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0"
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Non-Blocking Event Banner (Checkpoint / Hard Stage Entry) */}
      {bannerText && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-4 py-2 rounded-lg bg-[#090e1a]/92 border border-amber-400/40 text-xs sm:text-sm font-medium text-amber-300 shadow-lg whitespace-nowrap">
          {bannerText}
        </div>
      )}

      {/* Mobile Touch Controls */}
      <TouchControls
        isFlying={isFlying}
        onMove={(x, y) => engineRef.current?.setTouchInput(x, y)}
        onJump={() => engineRef.current?.triggerJump()}
        onToggleFly={() => engineRef.current?.toggleFly()}
        onFlyVertical={(dir) => engineRef.current?.setTouchFlyVertical(dir)}
      />

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        <button
          onClick={() => setDockCollapsed((v) => !v)}
          className="px-3 py-1 rounded-t-lg bg-[#090e1a]/90 border border-b-0 border-white/15 text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Controls (H)' : 'Hide Controls (H)'}</span>
        </button>

        <div className="px-4 py-2.5 rounded-xl bg-[#090e1a]/90 border border-white/10 shadow-xl flex flex-wrap items-center justify-center gap-3 md:gap-5 max-w-[94vw]">
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
            <span>WASD Move</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{isFlying ? 'Space Up / Shift Down' : 'Space Jump'}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>F Fly</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Drag Camera</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleSelectWorld(Math.max(1, player.currentWorld - 1))}
              disabled={player.currentWorld <= 1}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition-colors"
              title="Previous World"
              aria-label="Previous World"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => engineRef.current?.toggleFly()}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isFlying
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
              title="Toggle Fly Mode (F or double-tap Space)"
            >
              <Feather className="w-3.5 h-3.5" />
              <span>{isFlying ? 'Flying' : 'Fly'}</span>
            </button>
            <button
              onClick={() => engineRef.current?.respawnAtCheckpoint()}
              className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-cyan-400" />
              <span>Checkpoint</span>
            </button>
            <button
              onClick={handleReplay}
              className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Restart</span>
            </button>
            <button
              onClick={() => handleSelectWorld(Math.min(100, player.currentWorld + 1))}
              disabled={player.currentWorld >= 100}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition-colors"
              title="Next World"
              aria-label="Next World"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {activeModal === 'worlds' && (
        <WorldsModal
          currentWorld={player.currentWorld}
          completedWorlds={player.completedWorlds}
          worldCounts={worldCounts}
          onSelectWorld={handleSelectWorld}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'leaderboard' && (
        <LeaderboardModal
          selfId={player.playerId}
          leaderboard={leaderboard}
          chat={chat}
          onSendChat={sendChat}
          onJumpToWorld={handleSelectWorld}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          name={player.name}
          color={player.color}
          characterId={player.characterId}
          onSave={updateProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'admin' && (
        <AdminModal
          settings={adminSettings}
          isFlying={isFlying}
          currentWorld={player.currentWorld}
          onUpdateSettings={setAdminSettings}
          onToggleFly={() => engineRef.current?.toggleFly()}
          onTeleport={(target) => engineRef.current?.teleportTo(target)}
          onInstantWin={() => engineRef.current?.instantWinWorld()}
          onSpawnFireworks={() => engineRef.current?.spawnFireworks()}
          onJumpWorld={handleSelectWorld}
          onGrant={sendAdminGrant}
          onAnnounce={sendAdminAnnouncement}
          onClose={() => setActiveModal(null)}
        />
      )}

      {victoryResult && (
        <VictoryModal
          result={victoryResult}
          onNextWorld={() => handleSelectWorld(Math.min(100, victoryResult.worldId + 1))}
          onReplayWorld={handleReplay}
          onOpenWorlds={() => {
            setVictoryResult(null);
            setActiveModal('worlds');
          }}
        />
      )}
    </div>
  );
}
