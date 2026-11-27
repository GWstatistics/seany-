import React, { useState } from 'react';
import {
  Compass,
  Feather,
  Flame,
  Megaphone,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { AdminGrantAction, AdminSettings } from '../types/game';

interface AdminModalProps {
  settings: AdminSettings;
  isFlying: boolean;
  currentWorld: number;
  onUpdateSettings: (next: AdminSettings) => void;
  onToggleFly: () => void;
  onTeleport: (target: 'start' | 'checkpoint' | 'hardGate' | 'finish') => void;
  onInstantWin: () => void;
  onSpawnFireworks: () => void;
  onJumpWorld: (worldId: number) => void;
  onGrant: (action: AdminGrantAction) => void;
  onAnnounce: (text: string) => void;
  onClose: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  settings,
  isFlying,
  currentWorld,
  onUpdateSettings,
  onToggleFly,
  onTeleport,
  onInstantWin,
  onSpawnFireworks,
  onJumpWorld,
  onGrant,
  onAnnounce,
  onClose,
}) => {
  const [worldInput, setWorldInput] = useState(String(currentWorld));
  const [announceText, setAnnounceText] = useState('');

  const toggle = (key: 'godMode' | 'noclip' | 'rainbowAura') => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  const handleWorldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(1, Math.min(100, parseInt(worldInput, 10) || 1));
    onJumpWorld(num);
    onClose();
  };

  const handleAnnounceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = announceText.trim();
    if (!trimmed) return;
    onAnnounce(trimmed);
    setAnnounceText('');
  };

  const handleResetPhysics = () => {
    onUpdateSettings({
      godMode: false,
      noclip: false,
      speedMult: 1,
      jumpMult: 1,
      gravityMult: 1,
      playerScale: 1,
      rainbowAura: false,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl bg-[#0b101d] border border-amber-400/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white tracking-wide flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-amber-400" />
              <span>Admin Command Panel</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Overpowered physics overrides, instant teleports, stat grants, and server announcements
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleResetPhysics}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Physics</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close Admin Panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Column 1: Overpowered Toggles & Physics Sliders */}
          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-amber-400 mb-2.5 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Power Toggles</span>
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => toggle('godMode')}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    settings.godMode
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold">God Mode</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {settings.godMode ? 'Active · Invincible' : 'Immune to lava & void'}
                  </div>
                </button>

                <button
                  onClick={() => toggle('noclip')}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    settings.noclip
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold">Noclip</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {settings.noclip ? 'Active · Phase walls' : 'Walk through blocks'}
                  </div>
                </button>

                <button
                  onClick={onToggleFly}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    isFlying
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Feather className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Fly Mode</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {isFlying ? 'Active · Soaring' : 'Free 3D flight'}
                  </div>
                </button>

                <button
                  onClick={() => toggle('rainbowAura')}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    settings.rainbowAura
                      ? 'bg-emerald-500/20 border-emerald-400 text-white'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Prism Aura</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {settings.rainbowAura ? 'Active · Cycling' : 'Rainbow world & suit'}
                  </div>
                </button>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 p-4 rounded-lg bg-slate-900/60 border border-white/10">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">Speed Multiplier</span>
                  <span className="font-mono-tabular text-cyan-300 font-semibold">
                    {settings.speedMult.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={settings.speedMult}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, speedMult: parseFloat(e.target.value) })
                  }
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">Mega Jump Power</span>
                  <span className="font-mono-tabular text-amber-300 font-semibold">
                    {settings.jumpMult.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.25}
                  value={settings.jumpMult}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, jumpMult: parseFloat(e.target.value) })
                  }
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">Gravity Scale</span>
                  <span className="font-mono-tabular text-emerald-300 font-semibold">
                    {settings.gravityMult.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={2}
                  step={0.05}
                  value={settings.gravityMult}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, gravityMult: parseFloat(e.target.value) })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">Character Size</span>
                  <span className="font-mono-tabular text-slate-200 font-semibold">
                    {settings.playerScale.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={3}
                  step={0.2}
                  value={settings.playerScale}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, playerScale: parseFloat(e.target.value) })
                  }
                  className="w-full accent-slate-300"
                />
              </div>
            </div>
          </div>

          {/* Column 2: Instant Teleports, Stat Grants & Global Announcement */}
          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-cyan-300 mb-2.5 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>Instant Teleports & Stage Actions</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onTeleport('finish');
                    onClose();
                  }}
                  className="px-3 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors"
                >
                  Warp to Finish
                </button>
                <button
                  onClick={() => {
                    onInstantWin();
                    onClose();
                  }}
                  className="px-3 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-xs transition-colors"
                >
                  Instant Clear World
                </button>
                <button
                  onClick={() => {
                    onTeleport('hardGate');
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors"
                >
                  Warp to Hard Stage
                </button>
                <button
                  onClick={() => {
                    onTeleport('start');
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors"
                >
                  Warp to Start
                </button>
                <button
                  onClick={onSpawnFireworks}
                  className="col-span-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Launch Trophy Fireworks</span>
                </button>
              </div>

              <form onSubmit={handleWorldSubmit} className="mt-2.5 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={worldInput}
                  onChange={(e) => setWorldInput(e.target.value)}
                  className="w-24 px-3 py-1.5 text-xs font-mono-tabular rounded-lg bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors"
                >
                  Jump to World (1–100)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpWorld(100);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs transition-colors"
                >
                  W100
                </button>
              </form>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-emerald-300 mb-2.5 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" />
                <span>Server Progression Grants</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onGrant('plus10')}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition-colors"
                >
                  +10 Trophies / Spd / Lv
                </button>
                <button
                  onClick={() => onGrant('plus100')}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition-colors"
                >
                  +100 Trophies / Spd / Lv
                </button>
                <button
                  onClick={() => onGrant('unlockAll')}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-medium transition-colors"
                >
                  Unlock All 100 Worlds
                </button>
                <button
                  onClick={() => onGrant('reset')}
                  className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-red-950/60 border border-red-500/30 text-red-300 text-xs font-medium transition-colors"
                >
                  Reset Stats to Lv.1
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Megaphone className="w-3.5 h-3.5 text-amber-400" />
                <span>Global Server Announcement</span>
              </h3>
              <form onSubmit={handleAnnounceSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={announceText}
                  onChange={(e) => setAnnounceText(e.target.value)}
                  maxLength={120}
                  placeholder="Broadcast banner to all players..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-900 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap"
                >
                  Broadcast
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
