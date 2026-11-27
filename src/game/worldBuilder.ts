import * as THREE from 'three';
import { HazardDef, PlatformDef, WorldCourse } from '../types/game';
import {
  createBoostPadTexture,
  createHardGateSignTexture,
  createHazardTexture,
  createPlatformTexture,
} from './textures';

export interface RuntimePlatform {
  def: PlatformDef;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  currentPos: THREE.Vector3;
  prevPos: THREE.Vector3;
  halfSize: THREE.Vector3;
  solidActive: boolean;
  material: THREE.MeshStandardMaterial;
  beaconCrystal?: THREE.Mesh;
  beaconRing?: THREE.Mesh;
  checkpointActivated?: boolean;
}

export interface RuntimeHazard {
  def: HazardDef;
  mesh: THREE.Mesh;
  pivot?: THREE.Group;
  center: THREE.Vector3;
  halfSize: THREE.Vector3;
  angle: number;
}

export interface BuiltWorldScene {
  root: THREE.Group;
  platforms: RuntimePlatform[];
  hazards: RuntimeHazard[];
  trophyGroup: THREE.Group;
  ambientParticles: THREE.Points;
  hazardTex: THREE.CanvasTexture;
  keyLight: THREE.DirectionalLight;
  dispose: () => void;
}

export function buildWorldScene(
  course: WorldCourse,
  anisotropy: number,
  isSoftwareGl: boolean
): BuiltWorldScene {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const { biome, meta } = course;

  // 1. Gradient Sky Dome (ShaderMaterial)
  const skyGeo = track(new THREE.SphereGeometry(320, 24, 16));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(biome.skyZenith) },
        uHorizon: { value: new THREE.Color(biome.skyHorizon) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = pow(clamp(h * 1.15 + 0.12, 0.0, 1.0), 0.72);
          gl_FragColor = vec4(mix(uHorizon, uTop, t), 1.0);
        }
      `,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  root.add(skyMesh);

  // 2. Warm / Cool Three-Point Lighting Rig
  const hemiLight = new THREE.HemisphereLight(biome.hemiSky, biome.hemiGround, 0.85);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(biome.sunColor, 1.75);
  keyLight.position.set(22, 42, 18);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 110;
    const d = 28;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  root.add(keyLight);
  root.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(biome.accentColor, 0.65);
  rimLight.position.set(-20, 16, -35);
  root.add(rimLight);

  // 3. Procedural PBR Textures
  const normalTex = track(createPlatformTexture(biome.platformPrimary, biome.platformSecondary, anisotropy, false));
  const hardTex = track(createPlatformTexture(biome.hardPlatformPrimary, '#fef08a', anisotropy, true));
  const boostTex = track(createBoostPadTexture(anisotropy));
  const hazardTex = track(createHazardTexture(biome.hazardColor, anisotropy));

  const sharedBoostMat = track(
    new THREE.MeshStandardMaterial({
      map: boostTex,
      emissive: new THREE.Color('#0ea5e9'),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.5,
    })
  );

  const sharedBounceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: new THREE.Color('#9333ea'),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.35,
    })
  );

  const trimDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.78,
    })
  );

  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.14,
      metalness: 0.95,
      clearcoat: 1.0,
      emissive: new THREE.Color('#78350f'),
      emissiveIntensity: 0.2,
    })
  );

  // 4. Build Platforms & Special Landmarks
  const platforms: RuntimePlatform[] = [];
  const trophyGroup = new THREE.Group();

  for (const def of course.platforms) {
    const [w, h, d] = def.size;
    const [px, py, pz] = def.position;

    if (def.kind === 'hardGate') {
      // Composite Metallic Archway Gate marking entry into the Hard Stage
      const gateGroup = new THREE.Group();
      gateGroup.position.set(px, py, pz);

      const pillarGeo = track(new THREE.BoxGeometry(0.45, 4.2, 0.45));
      const pillarL = new THREE.Mesh(pillarGeo, trimDarkMat);
      pillarL.position.set(-w * 0.46, 2.1, 0);
      const pillarR = new THREE.Mesh(pillarGeo, trimDarkMat);
      pillarR.position.set(w * 0.46, 2.1, 0);

      const topBeamGeo = track(new THREE.BoxGeometry(w * 0.98, 0.45, 0.55));
      const topBeam = new THREE.Mesh(topBeamGeo, goldMat);
      topBeam.position.set(0, 4.35, 0);

      const signTex = track(createHardGateSignTexture(meta.id, anisotropy));
      const signMat = track(
        new THREE.MeshStandardMaterial({
          map: signTex,
          emissiveMap: signTex,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.4,
          roughness: 0.3,
        })
      );
      const signMesh = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.86, 1.35, 0.22)), signMat);
      signMesh.position.set(0, 3.45, 0);

      gateGroup.add(pillarL, pillarR, topBeam, signMesh);
      gateGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = !isSoftwareGl;
      });
      root.add(gateGroup);

      // Push trigger volume (non-blocking sensor)
      const sensorMat = track(new THREE.MeshBasicMaterial({ visible: false }));
      const sensorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, 3.2, d)), sensorMat);
      sensorMesh.position.set(px, py + 1.6, pz);
      root.add(sensorMesh);
      platforms.push({
        def,
        mesh: sensorMesh,
        basePos: new THREE.Vector3(px, py + 1.6, pz),
        currentPos: new THREE.Vector3(px, py + 1.6, pz),
        prevPos: new THREE.Vector3(px, py + 1.6, pz),
        halfSize: new THREE.Vector3(w / 2, 1.6, d / 2),
        solidActive: false,
        material: trimDarkMat,
      });
      continue;
    }

    const boxGeo = track(new THREE.BoxGeometry(w, h, d));
    // Clone or adjust UV repeat cleanly
    let mat: THREE.MeshStandardMaterial;
    if (def.kind === 'boost') {
      mat = sharedBoostMat;
    } else if (def.kind === 'bounce') {
      mat = sharedBounceMat;
    } else if (def.kind === 'phasing') {
      const tex = def.isHardSection ? hardTex : normalTex;
      mat = track(
        new THREE.MeshStandardMaterial({
          map: tex,
          color: 0x38bdf8,
          emissive: new THREE.Color('#0284c7'),
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.3,
          transparent: true,
          opacity: 0.95,
        })
      );
    } else {
      const tex = (def.isHardSection ? hardTex : normalTex).clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(d / 3)));
      track(tex);
      mat = track(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: def.isHardSection ? 0.36 : 0.48,
          metalness: def.isHardSection ? 0.32 : 0.18,
        })
      );
    }

    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(px, py, pz);
    mesh.receiveShadow = true;
    mesh.castShadow = !isSoftwareGl;

    // Under-chassis bevel trim for architectural depth
    const underTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(w * 0.86, h * 0.42, d * 0.86)),
      trimDarkMat
    );
    underTrim.position.y = -h * 0.56;
    mesh.add(underTrim);

    // Bounce Pad spring ring visual
    if (def.kind === 'bounce') {
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(Math.min(w, d) * 0.34, 0.1, 10, 24)), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = h * 0.52;
      mesh.add(ring);
    }

    let beaconCrystal: THREE.Mesh | undefined;
    let beaconRing: THREE.Mesh | undefined;

    // Checkpoint Beacon Crystal + Ring
    if (def.kind === 'checkpoint') {
      const padGeo = track(new THREE.CylinderGeometry(1.1, 1.3, 0.16, 20));
      const ringMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: new THREE.Color('#06b6d4'),
          emissiveIntensity: 0.8,
          roughness: 0.2,
          metalness: 0.6,
        })
      );
      beaconRing = new THREE.Mesh(padGeo, ringMat);
      beaconRing.position.set(0, h * 0.5 + 0.08, 0);

      const crystalGeo = track(new THREE.OctahedronGeometry(0.45, 0));
      beaconCrystal = new THREE.Mesh(crystalGeo, ringMat);
      beaconCrystal.position.set(0, h * 0.5 + 1.35, 0);
      mesh.add(beaconRing, beaconCrystal);
    }

    // Finish Trophy Monument (LatheGeometry Trophy Cup + Torus Portal + Orbiting Crystals)
    if (def.kind === 'finish') {
      trophyGroup.position.set(px, py + h * 0.5, pz);

      // Stepped golden plinth
      const plinth1 = new THREE.Mesh(track(new THREE.CylinderGeometry(2.1, 2.5, 0.35, 24)), trimDarkMat);
      plinth1.position.y = 0.18;
      const plinth2 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.8, 0.35, 24)), goldMat);
      plinth2.position.y = 0.52;

      // Glowing Portal Arch
      const portalMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color('#22d3ee'),
          emissiveIntensity: 1.4,
          roughness: 0.1,
          metalness: 0.5,
        })
      );
      const portalRing = new THREE.Mesh(track(new THREE.TorusGeometry(2.8, 0.18, 14, 42)), portalMat);
      portalRing.position.y = 3.1;

      // Sculpted LatheGeometry Trophy Cup
      const cupPoints = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.6, 0.0),
        new THREE.Vector2(0.55, 0.22),
        new THREE.Vector2(0.2, 0.35),
        new THREE.Vector2(0.22, 0.95),
        new THREE.Vector2(0.75, 1.35),
        new THREE.Vector2(0.95, 2.2),
        new THREE.Vector2(0.82, 2.25),
        new THREE.Vector2(0.65, 1.55),
        new THREE.Vector2(0.0, 1.4),
      ];
      const cupGeo = track(new THREE.LatheGeometry(cupPoints, 24));
      const cupMesh = new THREE.Mesh(cupGeo, goldMat);
      cupMesh.position.y = 1.4;
      cupMesh.name = 'trophyCup';

      // Orbiting diamond gems
      const gemGeo = track(new THREE.OctahedronGeometry(0.26, 0));
      for (let g = 0; g < 4; g++) {
        const angle = (g / 4) * Math.PI * 2;
        const gem = new THREE.Mesh(gemGeo, portalMat);
        gem.position.set(Math.cos(angle) * 1.9, 2.8, Math.sin(angle) * 1.9);
        gem.name = `trophyGem_${g}`;
        trophyGroup.add(gem);
      }

      trophyGroup.add(plinth1, plinth2, portalRing, cupMesh);
      root.add(trophyGroup);
    }

    root.add(mesh);

    platforms.push({
      def,
      mesh,
      basePos: new THREE.Vector3(px, py, pz),
      currentPos: new THREE.Vector3(px, py, pz),
      prevPos: new THREE.Vector3(px, py, pz),
      halfSize: new THREE.Vector3(w / 2, h / 2, d / 2),
      solidActive: true,
      material: mat,
      beaconCrystal,
      beaconRing,
      checkpointActivated: false,
    });
  }

  // 5. Build Hazards (Lava Strips & Rotating Sweeper Beams)
  const hazards: RuntimeHazard[] = [];
  const lavaMat = track(
    new THREE.MeshStandardMaterial({
      map: hazardTex,
      emissive: new THREE.Color(biome.hazardColor),
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.1,
    })
  );

  for (const hDef of course.hazards) {
    if (hDef.kind === 'lava') {
      const geo = track(new THREE.BoxGeometry(hDef.size[0], hDef.size[1], hDef.size[2]));
      const mesh = new THREE.Mesh(geo, lavaMat);
      mesh.position.set(hDef.position[0], hDef.position[1], hDef.position[2]);
      root.add(mesh);

      hazards.push({
        def: hDef,
        mesh,
        center: new THREE.Vector3(...hDef.position),
        halfSize: new THREE.Vector3(hDef.size[0] / 2, hDef.size[1] / 2, hDef.size[2] / 2),
        angle: 0,
      });
    } else if (hDef.kind === 'sweeper') {
      const pivot = new THREE.Group();
      pivot.position.set(hDef.position[0], hDef.position[1], hDef.position[2]);

      const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.55, 0.7, 14)), trimDarkMat);
      pivot.add(hub);

      const len = hDef.armLength || 3.8;
      const barGeo = track(new THREE.CylinderGeometry(0.18, 0.18, len, 12));
      barGeo.rotateZ(Math.PI / 2);
      const barMesh = new THREE.Mesh(barGeo, lavaMat);
      barMesh.position.y = 0.08;
      pivot.add(barMesh);

      root.add(pivot);

      hazards.push({
        def: hDef,
        mesh: barMesh,
        pivot,
        center: new THREE.Vector3(...hDef.position),
        halfSize: new THREE.Vector3(len / 2, 0.22, 0.22),
        angle: hDef.spinPhase || 0,
      });
    }
  }

  // 6. Vast Outdoor Biome Scenery (InstancedMesh Floating Islands, Spires & Rings)
  const propCount = 56;
  let propGeo: THREE.BufferGeometry;
  if (biome.propType === 'crystal' || biome.propType === 'prism' || biome.propType === 'star') {
    propGeo = track(new THREE.OctahedronGeometry(2.8, 0));
  } else if (biome.propType === 'gear' || biome.propType === 'arch') {
    propGeo = track(new THREE.TorusGeometry(2.6, 0.65, 10, 24));
  } else if (biome.propType === 'spire' || biome.propType === 'pagoda') {
    propGeo = track(new THREE.ConeGeometry(2.4, 9.5, 6));
  } else {
    propGeo = track(new THREE.CylinderGeometry(2.2, 3.2, 8.5, 7));
  }

  const propMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.25,
    })
  );

  const propsInstanced = new THREE.InstancedMesh(propGeo, propMat, propCount);
  const dummy = new THREE.Object3D();
  const baseC1 = new THREE.Color(biome.platformPrimary);
  const baseC2 = new THREE.Color(biome.accentColor);
  const tmpColor = new THREE.Color();

  // Compute course Z span so props flank the entire run cleanly without colliding with platforms
  const endZ = course.platforms[course.platforms.length - 1]?.position[2] ?? -100;
  for (let i = 0; i < propCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spreadX = side * (22 + ((i * 17) % 58));
    const spreadZ = 18 - (i / propCount) * (Math.abs(endZ) + 70);
    const spreadY = -12 + ((i * 29) % 44);
    const scale = 0.85 + ((i * 13) % 10) * 0.22;

    dummy.position.set(spreadX, spreadY, spreadZ);
    dummy.rotation.set(((i * 7) % 10) * 0.08, (i * 0.7) % Math.PI, ((i * 3) % 10) * 0.05);
    dummy.scale.set(scale, scale * (1.1 + (i % 3) * 0.3), scale);
    dummy.updateMatrix();
    propsInstanced.setMatrixAt(i, dummy.matrix);

    tmpColor.copy(baseC1).lerp(baseC2, (i % 5) / 4);
    propsInstanced.setColorAt(i, tmpColor);
  }
  propsInstanced.instanceMatrix.needsUpdate = true;
  if (propsInstanced.instanceColor) propsInstanced.instanceColor.needsUpdate = true;
  propsInstanced.computeBoundingSphere();
  root.add(propsInstanced);

  // 7. Ambient Biome Dust / Star Motes
  const moteCount = 280;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 90;
    motePositions[i * 3 + 1] = -8 + Math.random() * 46;
    motePositions[i * 3 + 2] = 15 - Math.random() * (Math.abs(endZ) + 50);
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: new THREE.Color(biome.accentColor),
      size: 0.28,
      transparent: true,
      opacity: 0.72,
    })
  );
  const ambientParticles = new THREE.Points(moteGeo, moteMat);
  root.add(ambientParticles);

  return {
    root,
    platforms,
    hazards,
    trophyGroup,
    ambientParticles,
    hazardTex,
    keyLight,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
