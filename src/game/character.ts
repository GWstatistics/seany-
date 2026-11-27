import * as THREE from 'three';
import { CharacterId } from '../types/game';

export interface CharacterOption {
  id: CharacterId;
  name: string;
  tagline: string;
}

export const CHARACTER_OPTIONS: CharacterOption[] = [
  { id: 'aero', name: 'Aero Runner', tagline: 'Streamlined speedster with dual jet thrusters' },
  { id: 'titan', name: 'Mecha Titan', tagline: 'Heavy armored frame with reactor core' },
  { id: 'ninja', name: 'Shadow Ninja', tagline: 'Agile shinobi with scarf & twin blades' },
  { id: 'cyber', name: 'Cyber Bot', tagline: 'LED-visor droid with halo energy ring' },
  { id: 'astronaut', name: 'Star Voyager', tagline: 'Gold-shield explorer with oxygen pack' },
  { id: 'crown', name: 'Royal Crown', tagline: 'Gilded champion with crown & cape' },
];

export interface RunnerCharacter {
  characterId: CharacterId;
  group: THREE.Group;
  setColor: (hex: string) => void;
  setSpeedGlow: (speedLevel: number) => void;
  updateAnimation: (
    dt: number,
    isMoving: boolean,
    isGrounded: boolean,
    speedScale: number,
    verticalVel: number,
    isFlying?: boolean
  ) => void;
  dispose: () => void;
}

/**
 * Builds one of 6 distinct composite 6-12 part articulated 3D character models,
 * grounded bottom-center at y = 0 with varied PBR roughness/metalness.
 */
export function createRunnerModel(
  characterId: CharacterId,
  initialColor: string,
  castShadow = true
): RunnerCharacter {
  const group = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialColor),
    roughness: characterId === 'titan' ? 0.32 : 0.46,
    metalness: characterId === 'titan' || characterId === 'cyber' ? 0.62 : 0.16,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: characterId === 'ninja' ? 0x1e293b : 0xe2e8f0,
    roughness: 0.24,
    metalness: 0.74,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: characterId === 'astronaut' ? 0xf8fafc : 0x1e293b,
    roughness: 0.82,
    metalness: 0.1,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 1.0,
  });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: characterId === 'astronaut' ? 0xf59e0b : 0x0f172a,
    roughness: 0.08,
    metalness: characterId === 'astronaut' ? 0.95 : 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: new THREE.Color(
      characterId === 'ninja'
        ? '#ef4444'
        : characterId === 'cyber'
          ? '#22d3ee'
          : characterId === 'crown'
            ? '#fbbf24'
            : '#38bdf8'
    ),
    emissiveIntensity: characterId === 'astronaut' ? 0.15 : 0.55,
  });

  const thrusterCoreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color('#06b6d4'),
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.1,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    color: characterId === 'ninja' ? 0x0f172a : characterId === 'cyber' ? 0x334155 : 0xf1f5f9,
    roughness: characterId === 'cyber' ? 0.3 : 0.58,
    metalness: characterId === 'cyber' ? 0.7 : 0.06,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const rig = new THREE.Group();
  group.add(rig);

  // Legs + Boots (hip pivot at y = 0.78)
  const legRadius = characterId === 'titan' ? 0.14 : characterId === 'astronaut' ? 0.135 : 0.115;
  const legGeo = trackGeo(new THREE.CapsuleGeometry(legRadius, 0.36, 6, 10));
  const bootW = characterId === 'titan' ? 0.3 : 0.24;
  const bootGeo = trackGeo(new THREE.BoxGeometry(bootW, 0.19, 0.35));

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.19, 0.78, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, bootMat);
  leftLegMesh.position.y = -0.28;
  const leftBoot = new THREE.Mesh(bootGeo, characterId === 'crown' ? goldMat : trimMat);
  leftBoot.position.set(0, -0.685, -0.04);
  leftLegPivot.add(leftLegMesh, leftBoot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.19, 0.78, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, bootMat);
  rightLegMesh.position.y = -0.28;
  const rightBoot = new THREE.Mesh(bootGeo, characterId === 'crown' ? goldMat : trimMat);
  rightBoot.position.set(0, -0.685, -0.04);
  rightLegPivot.add(rightLegMesh, rightBoot);

  rig.add(leftLegPivot, rightLegPivot);

  // Torso (ExtrudeGeometry)
  const torsoWidth = characterId === 'titan' ? 0.42 : characterId === 'astronaut' ? 0.38 : 0.34;
  const torsoShape = new THREE.Shape();
  torsoShape.moveTo(-torsoWidth * 0.85, -0.34);
  torsoShape.lineTo(torsoWidth * 0.85, -0.34);
  torsoShape.lineTo(torsoWidth, 0.28);
  torsoShape.lineTo(torsoWidth * 0.55, 0.38);
  torsoShape.lineTo(-torsoWidth * 0.55, 0.38);
  torsoShape.lineTo(-torsoWidth, 0.28);
  torsoShape.closePath();

  const torsoGeo = trackGeo(
    new THREE.ExtrudeGeometry(torsoShape, {
      depth: characterId === 'titan' ? 0.42 : 0.34,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    })
  );
  torsoGeo.center();
  const torsoMesh = new THREE.Mesh(torsoGeo, suitMat);
  torsoMesh.position.set(0, 1.16, 0);
  rig.add(torsoMesh);

  // Belt / Waist Collar Trim
  const beltGeo = trackGeo(new THREE.BoxGeometry(torsoWidth * 1.9, 0.11, 0.46));
  const beltMesh = new THREE.Mesh(beltGeo, characterId === 'crown' ? goldMat : trimMat);
  beltMesh.position.set(0, 0.82, 0);
  rig.add(beltMesh);

  // Character-specific Torso / Back / Shoulder attachments
  let animatedBackPart: THREE.Object3D | null = null;

  if (characterId === 'aero') {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 1.18, 0.25);
    const packBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.22)), trimMat);
    const ventGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 0.24, 12));
    const ventL = new THREE.Mesh(ventGeo, thrusterCoreMat);
    ventL.position.set(-0.11, -0.08, 0.09);
    const ventR = new THREE.Mesh(ventGeo, thrusterCoreMat);
    ventR.position.set(0.11, -0.08, 0.09);
    packGroup.add(packBody, ventL, ventR);
    rig.add(packGroup);
  } else if (characterId === 'titan') {
    // Broad shoulder pauldrons + chest reactor core
    const pauldronGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.42));
    const pauldronL = new THREE.Mesh(pauldronGeo, trimMat);
    pauldronL.position.set(-0.5, 1.48, 0);
    pauldronL.rotation.z = 0.2;
    const pauldronR = new THREE.Mesh(pauldronGeo, trimMat);
    pauldronR.position.set(0.5, 1.48, 0);
    pauldronR.rotation.z = -0.2;

    const chestCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16)),
      thrusterCoreMat
    );
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 1.24, -0.22);

    const reactorPack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.52, 0.56, 0.26)),
      trimMat
    );
    reactorPack.position.set(0, 1.2, 0.28);
    rig.add(pauldronL, pauldronR, chestCore, reactorPack);
  } else if (characterId === 'ninja') {
    // Flowing neck scarf + twin katana hilts on back
    const scarfRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.28, 0.085, 10, 20)),
      suitMat
    );
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.set(0, 1.54, 0);

    const scarfTail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.2, 0.58, 0.06)),
      suitMat
    );
    scarfTail.position.set(0.08, 1.32, 0.3);
    scarfTail.rotation.x = 0.35;
    animatedBackPart = scarfTail;

    const sheathGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 8));
    const swordL = new THREE.Mesh(sheathGeo, trimMat);
    swordL.position.set(-0.08, 1.3, 0.25);
    swordL.rotation.z = 0.52;
    const swordR = new THREE.Mesh(sheathGeo, goldMat);
    swordR.position.set(0.08, 1.3, 0.25);
    swordR.rotation.z = -0.52;

    rig.add(scarfRing, scarfTail, swordL, swordR);
  } else if (characterId === 'cyber') {
    // Floating rotating energy halo ring on back
    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.055, 10, 24)),
      thrusterCoreMat
    );
    haloRing.position.set(0, 1.24, 0.29);
    animatedBackPart = haloRing;

    const chestPlate = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.14, 0)),
      thrusterCoreMat
    );
    chestPlate.position.set(0, 1.22, -0.2);
    rig.add(haloRing, chestPlate);
  } else if (characterId === 'astronaut') {
    // Dual tank life-support oxygen pack
    const tankGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 0.36, 8, 12));
    const tankL = new THREE.Mesh(tankGeo, trimMat);
    tankL.position.set(-0.16, 1.22, 0.28);
    const tankR = new THREE.Mesh(tankGeo, trimMat);
    tankR.position.set(0.16, 1.22, 0.28);
    const packStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.18)),
      thrusterCoreMat
    );
    packStripe.position.set(0, 1.22, 0.28);
    rig.add(tankL, tankR, packStripe);
  } else if (characterId === 'crown') {
    // Royal cape + golden chest crest
    const cape = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.06)),
      suitMat
    );
    cape.position.set(0, 1.05, 0.28);
    cape.rotation.x = 0.22;
    animatedBackPart = cape;

    const crest = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.15, 0)),
      goldMat
    );
    crest.position.set(0, 1.22, -0.21);
    rig.add(cape, crest);
  }

  // Arms + Gloves
  const armRadius = characterId === 'titan' ? 0.12 : 0.095;
  const armGeo = trackGeo(new THREE.CapsuleGeometry(armRadius, 0.34, 6, 10));
  const gloveGeo = trackGeo(new THREE.SphereGeometry(armRadius * 1.15, 10, 10));

  const armOffsetX = characterId === 'titan' ? 0.54 : 0.46;
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-armOffsetX, 1.42, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, suitMat);
  leftArmMesh.position.y = -0.22;
  const leftGlove = new THREE.Mesh(gloveGeo, characterId === 'crown' ? goldMat : trimMat);
  leftGlove.position.y = -0.46;
  leftArmPivot.add(leftArmMesh, leftGlove);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(armOffsetX, 1.42, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, suitMat);
  rightArmMesh.position.y = -0.22;
  const rightGlove = new THREE.Mesh(gloveGeo, characterId === 'crown' ? goldMat : trimMat);
  rightGlove.position.y = -0.46;
  rightArmPivot.add(rightArmMesh, rightGlove);

  rig.add(leftArmPivot, rightArmPivot);

  // Head & Character-Specific Helmet / Crown / Antennae
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.68, 0);

  if (characterId === 'cyber') {
    const botHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.44, 0.48)), skinMat);
    botHead.position.y = 0.18;
    const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.22, 0.08)), visorMat);
    screen.position.set(0, 0.18, -0.22);
    const antGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8));
    const antL = new THREE.Mesh(antGeo, suitMat);
    antL.position.set(-0.18, 0.48, 0);
    antL.rotation.z = 0.25;
    const antR = new THREE.Mesh(antGeo, suitMat);
    antR.position.set(0.18, 0.48, 0);
    antR.rotation.z = -0.25;
    const tipGeo = trackGeo(new THREE.SphereGeometry(0.05, 8, 8));
    const tipL = new THREE.Mesh(tipGeo, thrusterCoreMat);
    tipL.position.set(-0.21, 0.58, 0);
    const tipR = new THREE.Mesh(tipGeo, thrusterCoreMat);
    tipR.position.set(0.21, 0.58, 0);
    headPivot.add(botHead, screen, antL, antR, tipL, tipR);
  } else if (characterId === 'astronaut') {
    const bubbleHelm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.35, 18, 18)), bootMat);
    bubbleHelm.position.y = 0.18;
    const goldShield = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.31, 16, 16, -Math.PI * 0.85, Math.PI * 0.7, 0.35, 1.8)),
      visorMat
    );
    goldShield.position.set(0, 0.18, -0.07);
    headPivot.add(bubbleHelm, goldShield);
  } else {
    const helmetMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.29, 16, 16)), skinMat);
    helmetMesh.position.y = 0.14;

    const visorMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, characterId === 'ninja' ? 0.11 : 0.18, 0.26)),
      visorMat
    );
    visorMesh.position.set(0, 0.16, -0.17);
    headPivot.add(helmetMesh, visorMesh);

    if (characterId === 'aero') {
      const crestMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.16, 0.44)), suitMat);
      crestMesh.position.set(0, 0.4, 0.03);
      crestMesh.rotation.x = -0.18;
      headPivot.add(crestMesh);
    } else if (characterId === 'titan') {
      const hornGeo = trackGeo(new THREE.ConeGeometry(0.07, 0.26, 6));
      const hornL = new THREE.Mesh(hornGeo, goldMat);
      hornL.position.set(-0.22, 0.42, -0.05);
      hornL.rotation.z = 0.35;
      const hornR = new THREE.Mesh(hornGeo, goldMat);
      hornR.position.set(0.22, 0.42, -0.05);
      hornR.rotation.z = -0.35;
      headPivot.add(hornL, hornR);
    } else if (characterId === 'ninja') {
      const headband = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.305, 0.305, 0.09, 16)),
        suitMat
      );
      headband.position.y = 0.26;
      headPivot.add(headband);
    } else if (characterId === 'crown') {
      const crownBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.27, 0.24, 0.14, 16)),
        goldMat
      );
      crownBase.position.y = 0.42;
      const spikeGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.2, 6));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const spike = new THREE.Mesh(spikeGeo, goldMat);
        spike.position.set(Math.cos(a) * 0.2, 0.56, Math.sin(a) * 0.2);
        headPivot.add(spike);
      }
      headPivot.add(crownBase);
    }
  }

  rig.add(headPivot);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = true;
    }
  });

  let runPhase = 0;

  return {
    characterId,
    group,
    setColor(hex: string) {
      suitMat.color.set(hex);
    },
    setSpeedGlow(speedLevel: number) {
      const intensity = Math.min(3.5, 0.9 + (speedLevel - 1) * 0.18);
      thrusterCoreMat.emissiveIntensity = intensity;
      if (speedLevel >= 10) {
        thrusterCoreMat.color.set('#fbbf24');
        thrusterCoreMat.emissive.set('#f59e0b');
      } else {
        thrusterCoreMat.color.set('#22d3ee');
        thrusterCoreMat.emissive.set('#06b6d4');
      }
    },
    updateAnimation(dt, isMoving, isGrounded, speedScale, verticalVel, isFlying = false) {
      if (animatedBackPart) {
        if (characterId === 'cyber') {
          animatedBackPart.rotation.z += dt * (isFlying ? 6.5 : isMoving ? 4.5 : 1.6);
        } else {
          // Cape / scarf flutter
          const baseTilt = isFlying ? 0.85 : isMoving ? 0.48 : 0.18;
          animatedBackPart.rotation.x = THREE.MathUtils.damp(
            animatedBackPart.rotation.x,
            baseTilt + Math.sin(runPhase * 1.4) * (isFlying || isMoving ? 0.16 : 0.04),
            10,
            dt
          );
        }
      }

      if (isFlying) {
        runPhase += dt * 4.5;
        const lean = isMoving ? 0.48 : 0.16;
        torsoMesh.rotation.x = THREE.MathUtils.damp(torsoMesh.rotation.x, lean, 10, dt);
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, isMoving ? 0.38 : 0.12, 10, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, isMoving ? 0.28 : -0.08, 10, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, isMoving ? 0.55 : -0.35, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, isMoving ? 0.55 : -0.35, 10, dt);
        rig.position.y = Math.sin(runPhase) * 0.06;
      } else if (!isGrounded) {
        const jumpTilt = THREE.MathUtils.clamp(verticalVel * 0.03, -0.35, 0.35);
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0.55 - jumpTilt, 12, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.45 + jumpTilt, 12, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, -2.1, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -1.9, 10, dt);
        rig.position.y = THREE.MathUtils.damp(rig.position.y, 0.05, 10, dt);
        torsoMesh.rotation.x = THREE.MathUtils.damp(torsoMesh.rotation.x, 0.12, 10, dt);
      } else if (isMoving) {
        runPhase += dt * (9.5 + speedScale * 2.2);
        const swing = Math.sin(runPhase) * 0.95;
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftArmPivot.rotation.x = -swing * 0.85;
        rightArmPivot.rotation.x = swing * 0.85;
        rig.position.y = Math.abs(Math.sin(runPhase)) * 0.08;
        torsoMesh.rotation.x = THREE.MathUtils.damp(torsoMesh.rotation.x, 0.14, 10, dt);
      } else {
        runPhase += dt * 2.2;
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0, 12, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, 0, 12, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, Math.sin(runPhase) * 0.05, 10, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -Math.sin(runPhase) * 0.05, 10, dt);
        rig.position.y = Math.sin(runPhase) * 0.025;
        torsoMesh.rotation.x = THREE.MathUtils.damp(torsoMesh.rotation.x, 0, 10, dt);
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      suitMat.dispose();
      trimMat.dispose();
      bootMat.dispose();
      goldMat.dispose();
      visorMat.dispose();
      thrusterCoreMat.dispose();
      skinMat.dispose();
    },
  };
}
