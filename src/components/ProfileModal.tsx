import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { User, X } from 'lucide-react';
import { CHARACTER_OPTIONS, createRunnerModel, RunnerCharacter } from '../game/character';
import { CharacterId } from '../types/game';

const SUIT_COLORS = [
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#3b82f6',
  '#f97316',
];

interface ProfileModalProps {
  name: string;
  color: string;
  characterId: CharacterId;
  onSave: (name: string, color: string, characterId: CharacterId) => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  name,
  color,
  characterId,
  onSave,
  onClose,
}) => {
  const [draftName, setDraftName] = useState(name);
  const [draftColor, setDraftColor] = useState(color);
  const [draftCharacter, setDraftCharacter] = useState<CharacterId>(characterId);

  const previewRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<RunnerCharacter | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dragYawRef = useRef(0.35);
  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);

  // Mount live 3D Character Preview Canvas
  useEffect(() => {
    const container = previewRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 260, container.clientHeight || 300);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 260) / (container.clientHeight || 300),
      0.1,
      50
    );
    camera.position.set(0, 1.35, 3.85);
    camera.lookAt(0, 1.0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.8);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-3, 3, -3);
    scene.add(hemi, key, rim);

    // Pedestal disc grounded beneath character
    const plinthGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.14, 32);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.3,
      metalness: 0.75,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.07;
    scene.add(plinth);

    const initialModel = createRunnerModel(draftCharacter, draftColor, false);
    scene.add(initialModel.group);
    runnerRef.current = initialModel;

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!isDraggingRef.current) {
        dragYawRef.current += dt * 0.85;
      }
      if (runnerRef.current) {
        runnerRef.current.group.rotation.y = dragYawRef.current;
        runnerRef.current.updateAnimation(dt, true, true, 1, 0);
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      runnerRef.current?.dispose();
      runnerRef.current = null;
      plinthGeo.dispose();
      plinthMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update 3D preview model when draftCharacter or draftColor changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !runnerRef.current) return;
    if (runnerRef.current.characterId !== draftCharacter) {
      scene.remove(runnerRef.current.group);
      runnerRef.current.dispose();
      const next = createRunnerModel(draftCharacter, draftColor, false);
      next.group.rotation.y = dragYawRef.current;
      scene.add(next.group);
      runnerRef.current = next;
    } else {
      runnerRef.current.setColor(draftColor);
    }
  }, [draftCharacter, draftColor]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 18) || name;
    onSave(cleaned, draftColor, draftCharacter);
    onClose();
  };

  const selectedMeta = CHARACTER_OPTIONS.find((c) => c.id === draftCharacter) || CHARACTER_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl bg-[#0b101d] border border-white/10 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-400" />
              <span>Choose Your Character</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a 3D runner archetype, suit color, and display name
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close Character Selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left: Interactive 3D Character Turntable */}
          <div className="md:col-span-5 bg-[#070b14] border-b md:border-b-0 md:border-r border-white/10 p-5 flex flex-col items-center justify-between">
            <div
              ref={previewRef}
              onPointerDown={(e) => {
                isDraggingRef.current = true;
                lastXRef.current = e.clientX;
              }}
              onPointerMove={(e) => {
                if (!isDraggingRef.current) return;
                dragYawRef.current += (e.clientX - lastXRef.current) * 0.012;
                lastXRef.current = e.clientX;
              }}
              onPointerUp={() => {
                isDraggingRef.current = false;
              }}
              onPointerLeave={() => {
                isDraggingRef.current = false;
              }}
              className="w-full h-64 cursor-grab active:cursor-grabbing"
            />
            <div className="text-center mt-2">
              <div className="font-display text-base font-bold text-white">{selectedMeta.name}</div>
              <div className="text-xs text-slate-400 mt-0.5">{selectedMeta.tagline}</div>
              <div className="text-[11px] text-slate-500 mt-1.5">Drag preview to rotate</div>
            </div>
          </div>

          {/* Right: Character Grid, Colors & Name */}
          <div className="md:col-span-7 p-5 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Character Archetype
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {CHARACTER_OPTIONS.map((char) => {
                  const active = draftCharacter === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => setDraftCharacter(char.id)}
                      className={`text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-cyan-950/60 border-cyan-400 text-white'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-semibold">{char.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                        {char.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Suit Color
              </label>
              <div className="grid grid-cols-8 gap-2">
                {SUIT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraftColor(hex)}
                    className={`h-8 rounded-md border-2 transition-transform ${
                      draftColor === hex
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={18}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors"
              >
                Equip Character
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
