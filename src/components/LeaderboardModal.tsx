import React, { useState } from 'react';
import { MessageSquare, Send, Trophy, X } from 'lucide-react';
import { ChatMessage, LeaderboardEntry } from '../types/game';

interface LeaderboardModalProps {
  selfId: string;
  leaderboard: LeaderboardEntry[];
  chat: ChatMessage[];
  onSendChat: (text: string) => void;
  onJumpToWorld: (worldId: number) => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  selfId,
  leaderboard,
  chat,
  onSendChat,
  onJumpToWorld,
  onClose,
}) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setDraft('');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-4xl h-[82vh] flex flex-col rounded-xl bg-[#0b101d] border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white tracking-wide flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span>Online Leaderboard & Live Chat</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time rankings across all 100 Sean Obby worlds
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close Leaderboard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          {/* Left: Leaderboard Table */}
          <div className="md:col-span-7 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto p-5">
            <div className="text-xs font-semibold text-slate-400 pb-2 border-b border-white/10 grid grid-cols-12 gap-2">
              <span className="col-span-1">#</span>
              <span className="col-span-5">Runner</span>
              <span className="col-span-2 text-right">Trophies</span>
              <span className="col-span-2 text-right">Speed</span>
              <span className="col-span-2 text-right">Level</span>
            </div>

            <div className="divide-y divide-white/5">
              {leaderboard.map((entry, idx) => {
                const isSelf = entry.id === selfId;
                return (
                  <div
                    key={entry.id}
                    className={`py-2.5 grid grid-cols-12 gap-2 items-center text-sm ${
                      isSelf ? 'text-cyan-300 font-semibold' : 'text-slate-200'
                    }`}
                  >
                    <span className="col-span-1 font-mono-tabular text-xs text-slate-400">
                      {idx + 1}
                    </span>
                    <div className="col-span-5 min-w-0 flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="truncate">{entry.name}</span>
                      <button
                        onClick={() => {
                          onJumpToWorld(entry.currentWorld);
                          onClose();
                        }}
                        className="text-xs text-slate-400 hover:text-cyan-300 font-mono-tabular shrink-0"
                        title={`Join World ${entry.currentWorld}`}
                      >
                        W{entry.currentWorld}
                      </button>
                    </div>
                    <span className="col-span-2 text-right font-mono-tabular text-amber-400">
                      {entry.trophies}
                    </span>
                    <span className="col-span-2 text-right font-mono-tabular text-cyan-300">
                      {entry.speed}
                    </span>
                    <span className="col-span-2 text-right font-mono-tabular text-emerald-300">
                      Lv.{entry.level}
                    </span>
                  </div>
                );
              })}

              {leaderboard.length === 0 && (
                <div className="py-10 text-center text-sm text-slate-400">
                  No runners recorded yet. Clear a Hard Stage to claim #1!
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Multiplayer Chat */}
          <div className="md:col-span-5 flex flex-col min-h-0 bg-[#080c16]">
            <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-xs font-semibold text-slate-300">
              <MessageSquare className="w-4 h-4 text-cyan-400" />
              <span>Global Runner Chat</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {chat.map((msg) => (
                <div key={msg.id} className="text-xs leading-relaxed">
                  <span className="font-semibold mr-1.5" style={{ color: msg.senderColor }}>
                    {msg.senderName}
                  </span>
                  <span className="text-slate-500 mr-1.5 font-mono-tabular">W{msg.worldId}</span>
                  <span className="text-slate-200 break-words">{msg.text}</span>
                </div>
              ))}
              {chat.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">
                  Say hello to other runners online across the 100 worlds.
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-3 border-t border-white/10 flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={140}
                placeholder="Send a message..."
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-900 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold transition-colors"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
