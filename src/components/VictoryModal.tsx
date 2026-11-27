import React from 'react';
import { ArrowRight, RotateCcw, TrendingUp, Trophy, Zap } from 'lucide-react';
import { StageCompletionResult } from '../types/game';

interface VictoryModalProps {
  result: StageCompletionResult;
  onNextWorld: () => void;
  onReplayWorld: () => void;
  onOpenWorlds: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  result,
  onNextWorld,
  onReplayWorld,
  onOpenWorlds,
}) => {
  const hasNext = result.worldId < 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-md rounded-xl bg-[#0b101d] border border-amber-400/40 shadow-2xl p-6 text-center">
        <div className="text-xs font-semibold text-amber-400 tracking-wide">
          World {result.worldId} · Hard Stage Complete
        </div>
        <h2 className="font-display text-2xl font-bold text-white mt-1">
          {result.worldName}
        </h2>

        {/* Reward Summary Grid */}
        <div className="grid grid-cols-3 gap-3 my-6">
          <div className="p-3 rounded-lg bg-slate-900 border border-white/10">
            <Trophy className="w-5 h-5 text-amber-400 mx-auto mb-1" />
            <div className="font-mono-tabular text-lg font-bold text-amber-400">
              +{result.trophiesAwarded}
            </div>
            <div className="text-xs text-slate-400">Trophy ({result.newTrophies})</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-900 border border-white/10">
            <Zap className="w-5 h-5 text-cyan-400 mx-auto mb-1" />
            <div className="font-mono-tabular text-lg font-bold text-cyan-400">
              +{result.speedAwarded}
            </div>
            <div className="text-xs text-slate-400">Speed ({result.newSpeed})</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-900 border border-white/10">
            <TrendingUp className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <div className="font-mono-tabular text-lg font-bold text-emerald-400">
              Lv.{result.newLevel}
            </div>
            <div className="text-xs text-slate-400">Level Up</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          {hasNext ? (
            <button
              onClick={onNextWorld}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>Next World ({result.worldId + 1})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onOpenWorlds}
              className="w-full sm:flex-1 py-2.5 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              Browse 100 Worlds
            </button>
          )}
          <button
            onClick={onReplayWorld}
            className="w-full sm:w-auto py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
