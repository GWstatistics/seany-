import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AdminSettings, CharacterId, ProjectedLabel, RemotePlayerState, WorldCourse } from '../types/game';
import { soundEngine } from './audio';
import { createRunnerModel, RunnerCharacter } from './character';
import { createContactShadowTexture } from './textures';
import { buildWorldScene, BuiltWorldScene, RuntimePlatform } from './worldBuilder';
import { generateWorldCourse } from './worlds';

const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _platDelta = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

interface Particle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface RemoteRunnerEntry {
  model: RunnerCharacter;
  targetPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  targetYaw: number;
  currentYaw: number;
  moving: boolean;
  grounded: boolean;
  flying: boolean;
  name: string;
  level: number;
  color: string;
}

export interface ObbyEngineCallbacks {
  onStageComplete: (worldId: number) => void;
  onEnterHardStage: () => void;
  onCheckpoint: (index: number) => void;
  onFlyChange: (flying: boolean) => void;
  onPlayerMoveSync: (state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    vy: number;
    moving: boolean;
    grounded: boolean;
    flying: boolean;
  }) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onContextLost: (lost: boolean) => void;
}

export class ObbyEngine {
  private container: HTMLElement;
  private callbacks: ObbyEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private anisotropy: number;

  private playerModel: RunnerCharacter;
  private shadowDisc: THREE.Mesh;
  private shadowMat: THREE.MeshBasicMaterial;
  private shadowTex: THREE.CanvasTexture;

  private worldScene: BuiltWorldScene | null = null;
  private currentCourse: WorldCourse;

  // Physics & player state
  private playerPos = new THREE.Vector3(0, 1.2, 1.2);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerYaw = 0;
  private grounded = false;
  private standingPlatform: RuntimePlatform | null = null;
  private respawnPoint = new THREE.Vector3(0, 1.5, 1.2);
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private boostTimer = 0;
  private speedStat = 1;
  private basePlayerColor = '#06b6d4';
  private admin: AdminSettings = {
    godMode: false,
    noclip: false,
    speedMult: 1,
    jumpMult: 1,
    gravityMult: 1,
    playerScale: 1,
    rainbowAura: false,
  };
  private isFlying = false;
  private lastSpaceTapTime = 0;
  private flyTrailAccum = 0;
  private stageFinished = false;
  private enteredHardStage = false;
  private invulnTimer = 0;

  // Camera orbit state
  private camYaw = 0;
  private camPitch = 0.42;
  private camDist = 10.5;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFlyY = 0;

  // Particles (burst pool)
  private burstParticles: Particle[] = [];
  private burstGeo: THREE.BufferGeometry;
  private burstPositions: Float32Array;
  private burstPoints: THREE.Points;

  // Remote multiplayer players
  private remoteRunners = new Map<string, RemoteRunnerEntry>();

  // Loop timing
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private totalTime = 0;
  private lastSyncTime = 0;

  constructor(
    container: HTMLElement,
    initialWorldId: number,
    characterId: CharacterId,
    playerColor: string,
    speedStat: number,
    callbacks: ObbyEngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.speedStat = speedStat;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.1, 450);

    // Mandatory Studio RoomEnvironment for crisp PBR metals & visors
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Local Player 3D Rig
    this.basePlayerColor = playerColor;
    this.playerModel = createRunnerModel(characterId, playerColor, !this.isSoftwareGl);
    this.playerModel.setSpeedGlow(this.speedStat);
    this.scene.add(this.playerModel.group);

    // Contact Grounding Drop-Shadow Disc
    this.shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.5, 1.5);
    shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    this.shadowDisc = new THREE.Mesh(shadowGeo, this.shadowMat);
    this.scene.add(this.shadowDisc);

    // Particle burst system
    const maxBurst = 120;
    this.burstPositions = new Float32Array(maxBurst * 3);
    this.burstGeo = new THREE.BufferGeometry();
    this.burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.28,
      transparent: true,
      opacity: 0.9,
    });
    this.burstPoints = new THREE.Points(this.burstGeo, burstMat);
    this.burstPoints.frustumCulled = false;
    this.scene.add(this.burstPoints);

    // Load initial world
    this.currentCourse = generateWorldCourse(initialWorldId);
    this.loadWorld(initialWorldId);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.startLoop();
  }

  public loadWorld(worldId: number) {
    if (this.worldScene) {
      this.scene.remove(this.worldScene.root);
      this.worldScene.dispose();
      this.worldScene = null;
    }

    this.currentCourse = generateWorldCourse(worldId);
    this.scene.fog = new THREE.FogExp2(
      this.currentCourse.biome.fogColor,
      this.currentCourse.biome.fogDensity
    );
    this.scene.background = new THREE.Color(this.currentCourse.biome.skyHorizon);

    this.worldScene = buildWorldScene(this.currentCourse, this.anisotropy, this.isSoftwareGl);
    this.scene.add(this.worldScene.root);

    this.respawnPoint.set(...this.currentCourse.spawnPoint);
    this.playerPos.copy(this.respawnPoint);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = 0;
    this.camYaw = 0;
    this.camPitch = 0.4;
    this.grounded = false;
    this.standingPlatform = null;
    this.boostTimer = 0;
    this.stageFinished = false;
    this.enteredHardStage = false;
    this.invulnTimer = 0.25;
  }

  public setPlayerProfile(characterId: CharacterId, color: string, speedStat: number) {
    this.basePlayerColor = color;
    if (this.playerModel.characterId !== characterId) {
      this.scene.remove(this.playerModel.group);
      this.playerModel.dispose();
      this.playerModel = createRunnerModel(characterId, color, !this.isSoftwareGl);
      this.playerModel.group.position.copy(this.playerPos);
      this.playerModel.group.rotation.y = this.playerYaw;
      this.playerModel.group.scale.setScalar(this.admin.playerScale);
      this.scene.add(this.playerModel.group);
    } else {
      this.playerModel.setColor(color);
    }
    this.speedStat = speedStat;
    this.playerModel.setSpeedGlow(speedStat);
  }

  public setAdminSettings(next: AdminSettings) {
    const wasRainbow = this.admin.rainbowAura;
    this.admin = { ...next };
    this.playerModel.group.scale.setScalar(next.playerScale);
    if (wasRainbow && !next.rainbowAura) {
      this.playerModel.setColor(this.basePlayerColor);
      if (this.worldScene) {
        this.worldScene.keyLight.color.set(this.currentCourse.biome.sunColor);
      }
    }
  }

  public teleportTo(target: 'start' | 'checkpoint' | 'hardGate' | 'finish') {
    if (target === 'start') {
      this.playerPos.set(...this.currentCourse.spawnPoint);
    } else if (this.worldScene) {
      const match = this.worldScene.platforms.find((p) => p.def.kind === target);
      if (match) {
        if (target === 'finish') {
          // Place player cleanly on the front edge of the finish plaza facing the Trophy Portal
          this.playerPos.set(
            match.currentPos.x,
            match.currentPos.y + match.halfSize.y + 0.5,
            match.currentPos.z + match.halfSize.z * 0.55
          );
        } else if (target === 'hardGate') {
          this.playerPos.set(match.currentPos.x, match.currentPos.y + 0.5, match.currentPos.z + 2.5);
        } else {
          this.playerPos.set(
            match.currentPos.x,
            match.currentPos.y + match.halfSize.y + 0.5,
            match.currentPos.z
          );
        }
      }
    }
    this.playerVel.set(0, 0, 0);
    this.grounded = false;
    this.standingPlatform = null;
    soundEngine.playBoost();
    this.spawnBurst(this.playerPos, 24, 9);
  }

  public spawnFireworks() {
    soundEngine.playHardStageClear();
    this.spawnBurst(this.playerPos, 75, 16);
  }

  public instantWinWorld() {
    if (this.stageFinished) return;
    this.stageFinished = true;
    soundEngine.playHardStageClear();
    this.spawnBurst(this.playerPos, 65, 14);
    this.callbacks.onStageComplete(this.currentCourse.meta.id);
  }

  public respawnAtCheckpoint() {
    this.playerPos.copy(this.respawnPoint);
    this.playerVel.set(0, 0, 0);
    this.grounded = false;
    this.standingPlatform = null;
    this.boostTimer = 0;
    this.invulnTimer = 0.25;
  }

  public restartWorld() {
    this.loadWorld(this.currentCourse.meta.id);
  }

  public setTouchInput(moveX: number, moveY: number) {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
  }

  public setTouchFlyVertical(dir: number) {
    this.touchFlyY = dir;
  }

  public toggleFly(forceState?: boolean) {
    const next = forceState !== undefined ? forceState : !this.isFlying;
    if (next === this.isFlying) return;
    this.isFlying = next;
    if (this.isFlying) {
      this.grounded = false;
      this.standingPlatform = null;
      this.playerVel.y = Math.max(4.5, this.playerVel.y);
      soundEngine.playBoost();
      this.spawnBurst(this.playerPos, 14, 6);
    }
    this.callbacks.onFlyChange(this.isFlying);
  }

  public triggerJump() {
    this.jumpBufferTimer = 0.14;
  }

  public syncRemotePlayers(players: RemotePlayerState[], selfId: string) {
    const activeIds = new Set<string>();

    for (const p of players) {
      if (p.id === selfId || p.worldId !== this.currentCourse.meta.id) continue;
      activeIds.add(p.id);

      const charId: CharacterId = p.characterId || 'aero';
      let entry = this.remoteRunners.get(p.id);
      if (!entry) {
        const model = createRunnerModel(charId, p.color, false);
        model.setSpeedGlow(p.speed);
        model.group.position.set(p.x, p.y, p.z);
        this.scene.add(model.group);

        entry = {
          model,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          currentPos: new THREE.Vector3(p.x, p.y, p.z),
          targetYaw: p.yaw,
          currentYaw: p.yaw,
          moving: p.moving,
          grounded: p.grounded,
          flying: Boolean(p.flying),
          name: p.name,
          level: p.level,
          color: p.color,
        };
        this.remoteRunners.set(p.id, entry);
      } else {
        if (entry.model.characterId !== charId) {
          this.scene.remove(entry.model.group);
          entry.model.dispose();
          entry.model = createRunnerModel(charId, p.color, false);
          entry.model.group.position.copy(entry.currentPos);
          entry.model.group.rotation.y = entry.currentYaw;
          this.scene.add(entry.model.group);
        }
        entry.targetPos.set(p.x, p.y, p.z);
        entry.targetYaw = p.yaw;
        entry.moving = p.moving;
        entry.grounded = p.grounded;
        entry.flying = Boolean(p.flying);
        entry.level = p.level;
        if (entry.name !== p.name) entry.name = p.name;
        if (entry.color !== p.color) {
          entry.color = p.color;
          entry.model.setColor(p.color);
        }
        entry.model.setSpeedGlow(p.speed);
      }
    }

    // Remove players who left this world or disconnected
    for (const [id, entry] of this.remoteRunners.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.model.group);
        entry.model.dispose();
        this.remoteRunners.delete(id);
      }
    }
  }

  private spawnBurst(origin: THREE.Vector3, count: number, speed = 7) {
    for (let i = 0; i < count; i++) {
      if (this.burstParticles.length >= 120) this.burstParticles.shift();
      const theta = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.burstParticles.push({
        pos: origin.clone().add(new THREE.Vector3(0, 0.5, 0)),
        vel: new THREE.Vector3(Math.cos(theta) * spd, up * spd, Math.sin(theta) * spd),
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onWebglLost);
    dom.addEventListener('webglcontextrestored', this.onWebglRestored);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private onWebglLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onWebglRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    // Ignore typing in chat or name inputs
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.keys.add(e.code);
    if (e.code === 'KeyF' && !e.repeat) {
      this.toggleFly();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        const now = performance.now();
        if (now - this.lastSpaceTapTime < 280) {
          this.toggleFly();
          this.lastSpaceTapTime = 0;
        } else {
          this.lastSpaceTapTime = now;
        }
      }
      if (!this.isFlying) {
        this.jumpBufferTimer = 0.14;
      }
    } else if (e.code === 'KeyR') {
      this.respawnAtCheckpoint();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.08, 1.18);
  };

  private onPointerUp = () => {
    this.isDragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.008, 5.5, 19);
  };

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number) {
    if (!this.worldScene) return;
    this.totalTime += dt;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.boostTimer > 0) this.boostTimer -= dt;

    // 1. Update Animated Platforms, Phasing Tiles, Checkpoints, Trophy & Hazards
    for (const p of this.worldScene.platforms) {
      p.prevPos.copy(p.currentPos);

      if (p.def.kind === 'moving' && p.def.moveAxis && p.def.moveRange && p.def.moveSpeed) {
        const offset = Math.sin(this.totalTime * p.def.moveSpeed + (p.def.movePhase || 0)) * p.def.moveRange;
        p.currentPos.copy(p.basePos);
        p.currentPos[p.def.moveAxis] += offset;
        p.mesh.position.copy(p.currentPos);
      } else if (p.def.kind === 'phasing') {
        const period = p.def.phasePeriod || 4.0;
        const cycle = ((this.totalTime + (p.def.phaseOffset || 0)) % period) / period;
        if (cycle < 0.65) {
          p.solidActive = true;
          p.material.opacity = 0.96;
          p.material.emissiveIntensity = 0.35;
        } else if (cycle < 0.78) {
          // Warning flicker before vanishing
          p.solidActive = true;
          p.material.opacity = 0.45 + Math.sin(this.totalTime * 28) * 0.2;
          p.material.emissiveIntensity = 0.9;
        } else {
          p.solidActive = false;
          p.material.opacity = 0.12;
          p.material.emissiveIntensity = 0.08;
        }
      } else if (p.def.kind === 'checkpoint' && p.beaconCrystal) {
        p.beaconCrystal.rotation.y += dt * 1.8;
        p.beaconCrystal.position.y = p.halfSize.y + 1.35 + Math.sin(this.totalTime * 2.5) * 0.14;
      }
    }

    // Animate Trophy Altar
    const cup = this.worldScene.trophyGroup.getObjectByName('trophyCup');
    if (cup) {
      cup.rotation.y += dt * 1.4;
      cup.position.y = 1.45 + Math.sin(this.totalTime * 2.2) * 0.18;
    }
    for (let g = 0; g < 4; g++) {
      const gem = this.worldScene.trophyGroup.getObjectByName(`trophyGem_${g}`);
      if (gem) {
        const angle = this.totalTime * 1.6 + (g / 4) * Math.PI * 2;
        gem.position.set(Math.cos(angle) * 1.9, 2.8 + Math.sin(this.totalTime * 3 + g) * 0.2, Math.sin(angle) * 1.9);
        gem.rotation.y += dt * 2.4;
      }
    }

    // Animate Hazards (Scrolling lava & Spinning sweepers)
    this.worldScene.hazardTex.offset.y -= dt * 0.35;
    for (const h of this.worldScene.hazards) {
      if (h.def.kind === 'sweeper' && h.pivot) {
        h.angle += dt * (h.def.spinSpeed || 2.0);
        h.pivot.rotation.y = h.angle;
      }
    }

    // 2. Camera Q/E keyboard yaw rotation
    if (this.keys.has('KeyQ')) this.camYaw += dt * 2.2;
    if (this.keys.has('KeyE')) this.camYaw -= dt * 2.2;

    // 3. Carry player along with moving platform if grounded on one
    if (this.grounded && this.standingPlatform) {
      _platDelta.subVectors(this.standingPlatform.currentPos, this.standingPlatform.prevPos);
      this.playerPos.add(_platDelta);
    }

    // 4. Compute movement vector relative to camera yaw
    let inputForward = 0;
    let inputRight = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    inputRight += this.touchMoveX;
    inputForward -= this.touchMoveY;

    _camForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _camRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _moveDir.set(0, 0, 0).addScaledVector(_camForward, inputForward).addScaledVector(_camRight, inputRight);

    const hasInput = _moveDir.lengthSq() > 0.01;
    if (hasInput) {
      _moveDir.normalize();
      const targetYaw = Math.atan2(-_moveDir.x, -_moveDir.z);
      // Shortest-angle yaw damping
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);
    }

    // Effective speed scales with Speed Stat + Admin Speed Multiplier
    const baseSpeed = (10.5 + Math.min(14, (this.speedStat - 1) * 0.45)) * this.admin.speedMult;
    const boostMult = this.boostTimer > 0 ? 1.55 : 1.0;
    const flyHorizMult = this.isFlying ? 1.35 : 1.0;
    const targetSpeed = hasInput ? baseSpeed * boostMult * flyHorizMult : 0;

    const accel = this.isFlying ? 12 : this.grounded ? 16 : 9;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _moveDir.x * targetSpeed, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _moveDir.z * targetSpeed, accel, dt);

    if (this.isFlying) {
      let flyVert = this.touchFlyY;
      if (this.keys.has('Space')) flyVert += 1;
      if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyC')) {
        flyVert -= 1;
      }
      const flyVertSpeed = (11.5 + Math.min(8, (this.speedStat - 1) * 0.3)) * Math.min(3.5, this.admin.speedMult);
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, flyVert * flyVertSpeed, 10, dt);

      // Subtle thruster particles while flying
      this.flyTrailAccum += dt;
      if (this.flyTrailAccum >= 0.09 && (hasInput || Math.abs(flyVert) > 0)) {
        this.flyTrailAccum = 0;
        this.spawnBurst(this.playerPos, 2, 2.2);
      }
    } else {
      // Coyote time & jump buffer
      if (this.grounded) {
        this.coyoteTimer = 0.12;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
        if (this.coyoteTimer > 0) {
          this.playerVel.y = 13.6 * this.admin.jumpMult;
          this.grounded = false;
          this.standingPlatform = null;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          soundEngine.playJump();
          this.spawnBurst(this.playerPos, 8, 4.5);
        }
      }

      // Gravity (scaled by admin gravity multiplier)
      this.playerVel.y -= 30.0 * this.admin.gravityMult * dt;
      this.playerVel.y = Math.max(-42, this.playerVel.y);
    }

    // Integrate position
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.y += this.playerVel.y * dt;
    this.playerPos.z += this.playerVel.z * dt;

    // Rainbow Disco Aura visual effect
    if (this.admin.rainbowAura) {
      const hue = (this.totalTime * 0.45) % 1;
      const rainbowHex = `#${new THREE.Color().setHSL(hue, 0.9, 0.58).getHexString()}`;
      this.playerModel.setColor(rainbowHex);
      this.worldScene.keyLight.color.setHSL(hue, 0.75, 0.72);
    }

    // 5. Resolve Platform Collisions & Triggers
    const playerRadius = 0.42;
    const playerHeight = 1.85;
    let landedPlatform: RuntimePlatform | null = null;
    let highestShadowY = -9999;

    for (const p of this.worldScene.platforms) {
      // Sensor trigger: Hard Stage Archway Gate
      if (p.def.kind === 'hardGate') {
        const dx = Math.abs(this.playerPos.x - p.currentPos.x);
        const dy = Math.abs(this.playerPos.y + 0.8 - p.currentPos.y);
        const dz = Math.abs(this.playerPos.z - p.currentPos.z);
        if (
          !this.enteredHardStage &&
          dx < p.halfSize.x + playerRadius &&
          dy < p.halfSize.y + 1.0 &&
          dz < p.halfSize.z + playerRadius
        ) {
          this.enteredHardStage = true;
          this.callbacks.onEnterHardStage();
          this.spawnBurst(this.playerPos, 14, 6);
        }
        continue;
      }

      if (!p.solidActive) continue;

      const minX = p.currentPos.x - p.halfSize.x - playerRadius;
      const maxX = p.currentPos.x + p.halfSize.x + playerRadius;
      const minZ = p.currentPos.z - p.halfSize.z - playerRadius;
      const maxZ = p.currentPos.z + p.halfSize.z + playerRadius;
      const topY = p.currentPos.y + p.halfSize.y;
      const bottomY = p.currentPos.y - p.halfSize.y;

      if (this.playerPos.x >= minX && this.playerPos.x <= maxX && this.playerPos.z >= minZ && this.playerPos.z <= maxZ) {
        // Track highest surface underneath for projected contact shadow
        if (topY <= this.playerPos.y + 0.15 && topY > highestShadowY) {
          highestShadowY = topY;
        }

        // Allow checkpoint & finish portal triggers while flying or noclipping through/above them
        if ((this.isFlying || this.admin.noclip) && this.playerPos.y >= topY - 1.5 && this.playerPos.y <= topY + 4.8) {
          if (p.def.kind === 'checkpoint' && !p.checkpointActivated) {
            p.checkpointActivated = true;
            this.respawnPoint.set(p.currentPos.x, topY + 0.5, p.currentPos.z);
            if (p.beaconCrystal && p.beaconRing) {
              const mat = p.beaconCrystal.material as THREE.MeshStandardMaterial;
              mat.color.set('#10b981');
              mat.emissive.set('#10b981');
            }
            soundEngine.playCheckpoint();
            this.spawnBurst(this.playerPos, 18, 7);
            this.callbacks.onCheckpoint(p.def.checkpointIndex || 1);
          } else if (p.def.kind === 'finish' && !this.stageFinished) {
            this.stageFinished = true;
            soundEngine.playHardStageClear();
            this.spawnBurst(this.playerPos, 48, 12);
            this.callbacks.onStageComplete(this.currentCourse.meta.id);
          }
        }

        if (this.admin.noclip) continue;

        // Landing on top (or blocking downward flight into floor)
        if (this.playerVel.y <= 0 && this.playerPos.y >= topY - 0.65 && this.playerPos.y <= topY + 0.22) {
          this.playerPos.y = topY;
          this.playerVel.y = 0;
          landedPlatform = p;

          if (!this.isFlying && p.def.kind === 'bounce') {
            this.playerVel.y = 19.8 * this.admin.jumpMult;
            landedPlatform = null;
            soundEngine.playBounce();
            this.spawnBurst(this.playerPos, 14, 7);
          } else if (p.def.kind === 'boost' && this.boostTimer <= 0.1) {
            this.boostTimer = 0.85;
            soundEngine.playBoost();
            this.spawnBurst(this.playerPos, 10, 6);
          } else if (p.def.kind === 'checkpoint' && !p.checkpointActivated) {
            p.checkpointActivated = true;
            this.respawnPoint.set(p.currentPos.x, topY + 0.5, p.currentPos.z);
            if (p.beaconCrystal && p.beaconRing) {
              const mat = p.beaconCrystal.material as THREE.MeshStandardMaterial;
              mat.color.set('#10b981');
              mat.emissive.set('#10b981');
            }
            soundEngine.playCheckpoint();
            this.spawnBurst(this.playerPos, 18, 7);
            this.callbacks.onCheckpoint(p.def.checkpointIndex || 1);
          } else if (p.def.kind === 'finish' && !this.stageFinished) {
            this.stageFinished = true;
            soundEngine.playHardStageClear();
            this.spawnBurst(this.playerPos, 48, 12);
            this.callbacks.onStageComplete(this.currentCourse.meta.id);
          }
        } else if (this.playerPos.y < topY - 0.25 && this.playerPos.y + playerHeight > bottomY + 0.12) {
          // Side wall push-out so player doesn't walk inside blocks
          const overlapLeft = this.playerPos.x - minX;
          const overlapRight = maxX - this.playerPos.x;
          const overlapBack = this.playerPos.z - minZ;
          const overlapFront = maxZ - this.playerPos.z;
          const minOverlap = Math.min(overlapLeft, overlapRight, overlapBack, overlapFront);
          if (minOverlap === overlapLeft) {
            this.playerPos.x = minX;
            this.playerVel.x = Math.min(0, this.playerVel.x);
          } else if (minOverlap === overlapRight) {
            this.playerPos.x = maxX;
            this.playerVel.x = Math.max(0, this.playerVel.x);
          } else if (minOverlap === overlapBack) {
            this.playerPos.z = minZ;
            this.playerVel.z = Math.min(0, this.playerVel.z);
          } else {
            this.playerPos.z = maxZ;
            this.playerVel.z = Math.max(0, this.playerVel.z);
          }
        }
      }
    }

    this.grounded = !this.isFlying && landedPlatform !== null;
    this.standingPlatform = this.isFlying ? null : landedPlatform;

    // 6. Hazard Collision Check
    if (this.invulnTimer <= 0 && !this.stageFinished) {
      let hitHazard = false;
      if (!this.admin.godMode) {
        for (const h of this.worldScene.hazards) {
          if (h.def.kind === 'lava') {
            const dx = Math.abs(this.playerPos.x - h.center.x);
            const dz = Math.abs(this.playerPos.z - h.center.z);
            const hitY = this.playerPos.y <= h.center.y + h.halfSize.y + 0.08 &&
              this.playerPos.y + 1.2 >= h.center.y - h.halfSize.y;
            if (dx < h.halfSize.x + 0.26 && dz < h.halfSize.z + 0.26 && hitY) {
              hitHazard = true;
              break;
            }
          } else if (h.def.kind === 'sweeper') {
            const rx = this.playerPos.x - h.center.x;
            const rz = this.playerPos.z - h.center.z;
            const cos = Math.cos(h.angle);
            const sin = Math.sin(h.angle);
            const localX = rx * cos - rz * sin;
            const localZ = rx * sin + rz * cos;
            const hitY = this.playerPos.y <= h.center.y + 0.35 && this.playerPos.y + 1.6 >= h.center.y - 0.22;
            if (Math.abs(localX) < h.halfSize.x + 0.28 && Math.abs(localZ) < 0.36 && hitY) {
              hitHazard = true;
              break;
            }
          }
        }
      }

      if (hitHazard || (!this.isFlying && !this.admin.godMode && this.playerPos.y < this.currentCourse.fallResetY)) {
        soundEngine.playHazard();
        this.spawnBurst(this.playerPos, 16, 6);
        this.respawnAtCheckpoint();
      } else if ((this.isFlying || this.admin.godMode) && this.playerPos.y < this.currentCourse.fallResetY) {
        this.playerPos.y = this.currentCourse.fallResetY;
        this.playerVel.y = this.admin.godMode && !this.isFlying ? 24 : Math.max(0, this.playerVel.y);
      }
    }

    // 7. Update Local Player Model, Contact Shadow & Shadow Frustum Tracking
    this.playerModel.group.position.copy(this.playerPos);
    this.playerModel.group.rotation.y = this.playerYaw;
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    this.playerModel.updateAnimation(
      dt,
      horizSpeed > 0.6,
      this.grounded,
      baseSpeed / 10.5,
      this.playerVel.y,
      this.isFlying
    );

    if (highestShadowY > -9000) {
      const heightAbove = Math.max(0, this.playerPos.y - highestShadowY);
      const scale = THREE.MathUtils.clamp(1.0 - heightAbove * 0.08, 0.35, 1.0);
      this.shadowDisc.visible = true;
      this.shadowDisc.position.set(this.playerPos.x, highestShadowY + 0.025, this.playerPos.z);
      this.shadowDisc.scale.setScalar(scale);
      this.shadowMat.opacity = 0.55 * scale;
    } else {
      this.shadowDisc.visible = false;
    }

    // Keep tight directional shadow frustum centered on player
    this.worldScene.keyLight.position.set(
      this.playerPos.x + 22,
      this.playerPos.y + 40,
      this.playerPos.z + 18
    );
    this.worldScene.keyLight.target.position.copy(this.playerPos);
    this.worldScene.keyLight.target.updateMatrixWorld();

    // 8. Smooth 3rd-person Camera + Dynamic Speed FOV Kick
    const targetFov = this.boostTimer > 0 ? 72 : Math.min(70, 62 + (this.speedStat - 1) * 0.3);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 8, dt);
      this.camera.updateProjectionMatrix();
    }

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;
    _desiredCamPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizDist,
      this.playerPos.y + 1.85 + vertDist,
      this.playerPos.z + Math.cos(this.camYaw) * horizDist
    );

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, 12, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, 12, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, 12, dt);

    _lookTarget.set(this.playerPos.x, this.playerPos.y + 1.55, this.playerPos.z);
    this.camera.lookAt(_lookTarget);
    this.camera.updateMatrixWorld();

    // 9. Update Burst Particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const pt = this.burstParticles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.burstParticles.splice(i, 1);
      } else {
        pt.vel.y -= 14 * dt;
        pt.pos.addScaledVector(pt.vel, dt);
      }
    }
    this.burstPositions.fill(-9999);
    for (let i = 0; i < this.burstParticles.length; i++) {
      const p = this.burstParticles[i].pos;
      this.burstPositions[i * 3] = p.x;
      this.burstPositions[i * 3 + 1] = p.y;
      this.burstPositions[i * 3 + 2] = p.z;
    }
    (this.burstGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 10. Interpolate Remote Online Players & Project Screen Labels
    const labels: ProjectedLabel[] = [];
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    // Local player overhead OWNER label
    _projVec.set(
      this.playerPos.x,
      this.playerPos.y + 2.45 * this.admin.playerScale,
      this.playerPos.z
    );
    _projVec.project(this.camera);
    labels.push({
      id: '__local__',
      name: '',
      level: 0,
      color: this.basePlayerColor,
      screenX: (_projVec.x * 0.5 + 0.5) * width,
      screenY: (-_projVec.y * 0.5 + 0.5) * height,
      visible: _projVec.z < 1 && _projVec.z > -1,
      isLocal: true,
      tag: 'OWNER',
    });

    for (const [id, entry] of this.remoteRunners.entries()) {
      entry.currentPos.lerp(entry.targetPos, Math.min(1, dt * 12));
      let yawDiff = entry.targetYaw - entry.currentYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      entry.currentYaw += yawDiff * Math.min(1, dt * 12);

      entry.model.group.position.copy(entry.currentPos);
      entry.model.group.rotation.y = entry.currentYaw;
      entry.model.updateAnimation(dt, entry.moving, entry.grounded, 1, 0, entry.flying);

      _projVec.set(entry.currentPos.x, entry.currentPos.y + 2.45, entry.currentPos.z);
      _projVec.project(this.camera);
      const visible = _projVec.z < 1 && _projVec.z > -1;
      labels.push({
        id,
        name: entry.name,
        level: entry.level,
        color: entry.color,
        screenX: (_projVec.x * 0.5 + 0.5) * width,
        screenY: (-_projVec.y * 0.5 + 0.5) * height,
        visible,
      });
    }
    this.callbacks.onLabelsUpdate(labels);

    // 11. Emit player transform sync to WebSocket (~20Hz)
    if (this.totalTime - this.lastSyncTime >= 0.05) {
      this.lastSyncTime = this.totalTime;
      this.callbacks.onPlayerMoveSync({
        x: Number(this.playerPos.x.toFixed(2)),
        y: Number(this.playerPos.y.toFixed(2)),
        z: Number(this.playerPos.z.toFixed(2)),
        yaw: Number(this.playerYaw.toFixed(2)),
        vy: Number(this.playerVel.y.toFixed(2)),
        moving: horizSpeed > 0.6,
        grounded: this.grounded,
        flying: this.isFlying,
      });
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onWebglLost);
    dom.removeEventListener('webglcontextrestored', this.onWebglRestored);

    this.worldScene?.dispose();
    this.playerModel.dispose();
    this.shadowDisc.geometry.dispose();
    this.shadowMat.dispose();
    this.shadowTex.dispose();
    this.burstGeo.dispose();
    (this.burstPoints.material as THREE.Material).dispose();

    for (const entry of this.remoteRunners.values()) {
      entry.model.dispose();
    }
    this.remoteRunners.clear();

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
