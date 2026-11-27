import React, { useRef, useState } from 'react';

interface TouchControlsProps {
  isFlying: boolean;
  onMove: (x: number, y: number) => void;
  onJump: () => void;
  onToggleFly: () => void;
  onFlyVertical: (dir: number) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  isFlying,
  onMove,
  onJump,
  onToggleFly,
  onFlyVertical,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  return (
    <div className="fixed inset-x-0 bottom-20 z-20 px-6 flex items-end justify-between pointer-events-none md:hidden">
      {/* Virtual Thumbstick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          activePointer.current = e.pointerId;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointer.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activePointer.current === e.pointerId) {
            activePointer.current = null;
            setKnob({ x: 0, y: 0 });
            onMove(0, 0);
          }
        }}
        onPointerCancel={() => {
          activePointer.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0);
        }}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-950/65 border border-white/20 flex items-center justify-center touch-none"
      >
        <div
          className="w-11 h-11 rounded-full bg-cyan-400/80 border border-white/50"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Flight / Jump Controls */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onToggleFly();
          }}
          className={`w-14 h-14 rounded-full font-display font-bold text-xs border shadow-lg touch-none ${
            isFlying
              ? 'bg-cyan-400 text-slate-950 border-white'
              : 'bg-slate-900/90 text-slate-200 border-white/25'
          }`}
        >
          FLY
        </button>

        {isFlying ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onFlyVertical(1);
              }}
              onPointerUp={() => onFlyVertical(0)}
              onPointerCancel={() => onFlyVertical(0)}
              onPointerLeave={() => onFlyVertical(0)}
              className="w-16 h-12 rounded-full bg-cyan-400/90 active:bg-cyan-300 text-slate-950 font-display font-bold text-xs border border-white/40 shadow-lg touch-none"
            >
              UP
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onFlyVertical(-1);
              }}
              onPointerUp={() => onFlyVertical(0)}
              onPointerCancel={() => onFlyVertical(0)}
              onPointerLeave={() => onFlyVertical(0)}
              className="w-16 h-12 rounded-full bg-slate-800/95 active:bg-slate-700 text-white font-display font-bold text-xs border border-white/30 shadow-lg touch-none"
            >
              DOWN
            </button>
          </div>
        ) : (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onJump();
            }}
            className="w-20 h-20 rounded-full bg-amber-400/90 active:bg-amber-300 text-slate-950 font-display font-bold text-sm border border-white/40 shadow-lg touch-none"
          >
            JUMP
          </button>
        )}
      </div>
    </div>
  );
};
