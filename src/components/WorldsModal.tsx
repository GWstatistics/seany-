import React, { useMemo, useState } from 'react';
import { Check, Globe, Search, Users, X } from 'lucide-react';
import { BIOMES, WORLDS } from '../game/worlds';

interface WorldsModalProps {
  currentWorld: number;
  completedWorlds: number[];
  worldCounts: Record<number, number>;
  onSelectWorld: (worldId: number) => void;
  onClose: () => void;
}

export const WorldsModal: React.FC<WorldsModalProps> = ({
  currentWorld,
  completedWorlds,
  worldCounts,
  onSelectWorld,
  onClose,
}) => {
  const [selectedBiome, setSelectedBiome] = useState<number>(0); // 0 = All 100 Worlds
  const [search, setSearch] = useState('');

  const filteredWorlds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORLDS.filter((w) => {
      if (selectedBiome !== 0 && w.biomeId !== selectedBiome) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.biomeName.toLowerCase().includes(q) ||
        String(w.id) === q
      );
    });
  }, [selectedBiome, search]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl bg-[#0b101d] border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white tracking-wide flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-cyan-400" />
              <span>100 Worlds Atlas</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {completedWorlds.length} / 100 Worlds Cleared · Complete any Hard Stage for +1 Trophy, +1 Speed & Level Up
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search world # or name..."
                className="pl-9 pr-3 py-1.5 w-52 text-sm rounded-lg bg-slate-900 border border-white/10 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close Worlds Atlas"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Biome Filter Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-3 border-b border-white/10 overflow-x-auto bg-[#080c16]">
          <button
            onClick={() => setSelectedBiome(0)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              selectedBiome === 0
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            All 100 Worlds
          </button>
          {BIOMES.map((biome) => (
            <button
              key={biome.id}
              onClick={() => setSelectedBiome(biome.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                selectedBiome === biome.id
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {(biome.id - 1) * 10 + 1}–{biome.id * 10} · {biome.name}
            </button>
          ))}
        </div>

        {/* Worlds Grid */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredWorlds.map((w) => {
            const isCurrent = w.id === currentWorld;
            const isDone = completedWorlds.includes(w.id);
            const playersHere = worldCounts[w.id] || 0;
            const biome = BIOMES[w.biomeId - 1];

            return (
              <button
                key={w.id}
                onClick={() => {
                  onSelectWorld(w.id);
                  onClose();
                }}
                className={`text-left p-3.5 rounded-lg border transition-colors flex flex-col justify-between gap-2 ${
                  isCurrent
                    ? 'bg-cyan-950/50 border-cyan-400'
                    : 'bg-slate-900/70 border-white/10 hover:border-white/25 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: biome.platformPrimary }}
                      />
                      <span>World {String(w.id).padStart(3, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-400">{w.difficulty}</span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate mt-1">
                      {w.name}
                    </div>
                  </div>
                  {isDone && (
                    <span className="text-emerald-400 shrink-0" title="Hard Stage Cleared">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-white/5 font-mono-tabular">
                  <span className="truncate">{w.biomeName}</span>
                  {playersHere > 0 && (
                    <span className="flex items-center gap-1 text-emerald-300 shrink-0">
                      <Users className="w-3 h-3" />
                      {playersHere}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
          {filteredWorlds.length === 0 && (
            <div className="col-span-full py-12 text-center text-sm text-slate-400">
              No worlds match "{search}".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
