import * as THREE from 'three';
import { WorkerId } from '../utils/csvProfiler';
import { OfficeTextureSet } from './officeTextures';

export interface StationInstance {
  id: WorkerId;
  root: THREE.Group;
  workerGroup: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  screenMaterial: THREE.MeshStandardMaterial;
  lampBulbMaterial: THREE.MeshStandardMaterial;
  deskGlowPoolMaterial: THREE.MeshBasicMaterial;
  lampLightWorldPos: THREE.Vector3;
  accentRing: THREE.Mesh;
  hitProxy: THREE.Mesh;
  deskHitProxy: THREE.Mesh;
  focusCameraPos: THREE.Vector3;
  focusTargetPos: THREE.Vector3;
  packetAnchor: THREE.Vector3;
  rearLeftAnchor: THREE.Vector3;
  rearRightAnchor: THREE.Vector3;
  seatWorldPos: THREE.Vector3;
  seatEntryWorldPos: THREE.Vector3;
  deskFacingYaw: number;
}

export interface OfficeDiorama {
  root: THREE.Group;
  stations: Record<WorkerId, StationInstance>;
  interactiveProxies: THREE.Mesh[];
  relayCurve: THREE.CatmullRomCurve3;
  packetGroup: THREE.Group;
  packetCoreMaterial: THREE.MeshStandardMaterial;
  windowGlassMaterial: THREE.MeshStandardMaterial;
  floorShadeMaterial: THREE.MeshStandardMaterial;
  floorLampLight: THREE.PointLight;
  activeDeskLight: THREE.PointLight;
  dispose: () => void;
}

interface WorkerStyleConfig {
  id: WorkerId;
  position: [number, number, number];
  rotationY: number;
  shirtHex: number;
  vestHex: number;
  hairHex: number;
  skinHex: number;
  propType: 'cap' | 'visor' | 'glasses' | 'beret';
  screenKey: WorkerId;
  camSideSign: 1 | -1;
}

const WORKER_CONFIGS: WorkerStyleConfig[] = [
  {
    id: 'parser',
    position: [-3.55, 0, 1.05],
    rotationY: 0.32,
    shirtHex: 0xf6efe6,
    vestHex: 0xc87d4b,
    hairHex: 0x45352c,
    skinHex: 0xebbca0,
    propType: 'cap',
    screenKey: 'parser',
    camSideSign: 1
  },
  {
    id: 'quality',
    position: [-1.2, 0, -1.25],
    rotationY: 0.1,
    shirtHex: 0xf1f3ee,
    vestHex: 0x5b8a72,
    hairHex: 0x2c2523,
    skinHex: 0xe3b192,
    propType: 'visor',
    screenKey: 'quality',
    camSideSign: 1
  },
  {
    id: 'stats',
    position: [1.3, 0, -1.25],
    rotationY: -0.1,
    shirtHex: 0xeef3f8,
    vestHex: 0x4f7cac,
    hairHex: 0x624432,
    skinHex: 0xf0c7ab,
    propType: 'glasses',
    screenKey: 'stats',
    camSideSign: -1
  },
  {
    id: 'summary',
    position: [3.55, 0, 1.05],
    rotationY: -0.32,
    shirtHex: 0xf6eff6,
    vestHex: 0x9c6b98,
    hairHex: 0x3b2c2a,
    skinHex: 0xe8b798,
    propType: 'beret',
    screenKey: 'summary',
    camSideSign: -1
  }
];

function addContactShadow(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  x: number,
  y: number,
  z: number,
  radius: number,
  opacity = 0.42
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(x, y, z);
  parent.add(disc);
  return disc;
}

function buildPottedPlant(scale: number, potColor: number): THREE.Group {
  const group = new THREE.Group();

  const potPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.3, 0.46),
    new THREE.Vector2(0.26, 0.46),
    new THREE.Vector2(0.22, 0.41),
    new THREE.Vector2(0, 0.41)
  ];
  const potGeo = new THREE.LatheGeometry(potPoints, 20);
  const potMat = new THREE.MeshStandardMaterial({
    color: potColor,
    roughness: 0.35,
    metalness: 0.05
  });
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x4b3a2e, roughness: 0.95 })
  );
  soil.position.y = 0.41;
  group.add(soil);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c7450, roughness: 0.8 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.55, 8), stemMat);
  stem.position.y = 0.68;
  stem.castShadow = true;
  group.add(stem);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.16, 0.14, 0.12, 0.34);
  leafShape.quadraticCurveTo(0, 0.44, -0.12, 0.34);
  leafShape.quadraticCurveTo(-0.16, 0.14, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });

  const leafColors = [0x618c67, 0x739c77, 0x557e5c];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const leafMat = new THREE.MeshStandardMaterial({
      color: leafColors[i % leafColors.length],
      roughness: 0.65,
      metalness: 0.02
    });
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(angle) * 0.04, 0.62 + (i % 3) * 0.14, Math.sin(angle) * 0.04);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = angle;
    leaf.rotation.x = 0.58 + (i % 2) * 0.16;
    leaf.castShadow = true;
    group.add(leaf);
  }

  group.scale.setScalar(scale);
  return group;
}

function buildArchiveShelf(tex: OfficeTextureSet): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xcba67f, roughness: 0.72 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xd9b995, roughness: 0.68 });

  const sideGeo = new THREE.BoxGeometry(0.08, 1.9, 0.52);
  const leftSide = new THREE.Mesh(sideGeo, frameMat);
  leftSide.position.set(-0.76, 0.95, 0);
  leftSide.castShadow = true;
  leftSide.receiveShadow = true;
  group.add(leftSide);

  const rightSide = new THREE.Mesh(sideGeo, frameMat);
  rightSide.position.set(0.76, 0.95, 0);
  rightSide.castShadow = true;
  rightSide.receiveShadow = true;
  group.add(rightSide);

  const backPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 1.88, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe9dccb, roughness: 0.85 })
  );
  backPanel.position.set(0, 0.95, -0.24);
  group.add(backPanel);

  const boardGeo = new THREE.BoxGeometry(1.56, 0.06, 0.5);
  [0.08, 0.68, 1.28, 1.88].forEach((y) => {
    const board = new THREE.Mesh(boardGeo, shelfMat);
    board.position.set(0, y, 0);
    board.castShadow = true;
    board.receiveShadow = true;
    group.add(board);
  });

  const binderColors = [0xc87d4b, 0x5b8a72, 0x4f7cac, 0x9c6b98, 0xd8a86e];
  for (let i = 0; i < 6; i++) {
    const binder = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.36, 0.34),
      new THREE.MeshStandardMaterial({
        color: binderColors[i % binderColors.length],
        roughness: 0.55
      })
    );
    binder.position.set(-0.55 + i * 0.14, 1.49, 0.02);
    binder.castShadow = true;
    group.add(binder);
  }

  const boxMat = new THREE.MeshStandardMaterial({ color: 0xe5d9c8, roughness: 0.88 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x8d7e6f, roughness: 0.7 });
  [-0.36, 0.36].forEach((bx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.36), boxMat);
    box.position.set(bx, 0.85, 0.02);
    box.castShadow = true;
    group.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.05, 0.39), lidMat);
    lid.position.set(bx, 1.0, 0.02);
    group.add(lid);
  });

  addContactShadow(group, tex.contactShadow, 0, 0.015, 0, 1.05, 0.35);
  return group;
}

function buildWorkerCharacter(
  cfg: WorkerStyleConfig,
  tex: OfficeTextureSet
): {
  workerGroup: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  hitProxy: THREE.Mesh;
} {
  const workerGroup = new THREE.Group();

  // Contact shadow right at floor level under the worker's feet
  addContactShadow(workerGroup, tex.contactShadow, 0, 0.026, 0, 0.34, 0.34);

  // Body Pivot (shifts slightly downward when seated on chair)
  const bodyPivot = new THREE.Group();
  workerGroup.add(bodyPivot);

  // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Shoe)
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x4b515b, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.55 });

  const makeLeg = (lx: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.48, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 6, 10), pantsMat);
    thigh.position.set(0, -0.11, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.22, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.14, 6, 10), pantsMat);
    shin.position.set(0, -0.11, 0);
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.07, 0.16), shoeMat);
    shoe.position.set(0, -0.225, 0.03);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLegParts = makeLeg(-0.095);
  const rightLegParts = makeLeg(0.095);
  bodyPivot.add(leftLegParts.hip, rightLegParts.hip);

  // Torso (shirt + tailored role vest/cardigan)
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirtHex, roughness: 0.78 });
  const vestMat = new THREE.MeshStandardMaterial({ color: cfg.vestHex, roughness: 0.62 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.175, 0.38, 16), vestMat);
  torso.position.set(0, 0.67, -0.01);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 14), shirtMat);
  collar.position.set(0, 0.86, 0.0);
  bodyPivot.add(collar);

  // Articulated Arms (left & right)
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinHex, roughness: 0.72 });
  const makeArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 0.81, 0.0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 10), shirtMat);
    sleeve.position.set(0, -0.12, 0.02);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), skinMat);
    hand.position.set(0, -0.26, 0.04);
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Head Group (head, hair, eyes, and distinct role accessory!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.03, 0.01);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 18), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.35 });
  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
    eye.position.set(ex, 0.015, 0.165);
    headGroup.add(eye);
  });

  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairHex, roughness: 0.82 });
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.rotation.x = -0.22;
  hair.position.y = 0.02;
  hair.castShadow = true;
  headGroup.add(hair);

  if (cfg.propType === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
      vestMat
    );
    capDome.position.y = 0.04;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.025, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      vestMat
    );
    brim.position.set(0, 0.08, 0.09);
    brim.rotation.x = 0.12;
    headGroup.add(capDome, brim);
  } else if (cfg.propType === 'visor') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.02, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b4a42, roughness: 0.4, metalness: 0.2 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.05;
    const loupe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.035, 14),
      new THREE.MeshStandardMaterial({ color: 0xd39c4d, roughness: 0.25, metalness: 0.75 })
    );
    loupe.rotation.x = Math.PI / 2;
    loupe.position.set(0.065, 0.025, 0.185);
    headGroup.add(band, loupe);
  } else if (cfg.propType === 'glasses') {
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x34495e,
      roughness: 0.3,
      metalness: 0.65
    });
    [-0.062, 0.062].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), rimMat);
      frame.position.set(gx, 0.015, 0.18);
      headGroup.add(frame);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.009, 0.01), rimMat);
    bridge.position.set(0, 0.02, 0.18);
    headGroup.add(bridge);
  } else if (cfg.propType === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), vestMat);
    beret.scale.set(1.05, 0.42, 1.05);
    beret.position.set(-0.03, 0.17, -0.02);
    beret.rotation.z = 0.24;
    beret.castShadow = true;
    headGroup.add(beret);
  }

  bodyPivot.add(headGroup);

  // Dynamic Raycast Hit Proxy attached to moving workerGroup on Layer 1
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.35, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, 0.68, 0);
  hitProxy.layers.set(1);
  hitProxy.userData.workerId = cfg.id;
  workerGroup.add(hitProxy);

  return {
    workerGroup,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftHip: leftLegParts.hip,
    rightHip: rightLegParts.hip,
    leftKnee: leftLegParts.knee,
    rightKnee: rightLegParts.knee,
    hitProxy
  };
}

function buildWorkstation(
  cfg: WorkerStyleConfig,
  tex: OfficeTextureSet
): StationInstance {
  const root = new THREE.Group();
  root.position.set(...cfg.position);
  root.rotation.y = cfg.rotationY;

  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0xe3cbb0, roughness: 0.68 });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x5b524b,
    roughness: 0.45,
    metalness: 0.35
  });

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.85), deskWoodMat);
  deskTop.position.set(0, 0.72, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  root.add(deskTop);

  const legGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.7, 10);
  [
    [-0.68, 0.35, -0.34],
    [0.68, 0.35, -0.34],
    [-0.68, 0.35, 0.34],
    [0.68, 0.35, 0.34]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    root.add(leg);
  });

  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.015, 0.36),
    new THREE.MeshStandardMaterial({ color: cfg.vestHex, roughness: 0.82 })
  );
  matMesh.position.set(0, 0.763, 0.12);
  root.add(matMesh);

  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.022, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xf9f6f0, roughness: 0.45 })
  );
  kb.position.set(-0.04, 0.78, 0.12);
  kb.castShadow = true;
  root.add(kb);

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.025, 16), legMat);
  standBase.position.set(0, 0.77, -0.18);
  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.04), legMat);
  standNeck.position.set(0, 0.89, -0.2);
  root.add(standBase, standNeck);

  const monitorChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.48, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.35, metalness: 0.25 })
  );
  monitorChassis.position.set(0, 1.07, -0.17);
  monitorChassis.castShadow = true;
  root.add(monitorChassis);

  const screenMaterial = new THREE.MeshStandardMaterial({
    map: tex.screenTextures[cfg.screenKey],
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.screenTextures[cfg.screenKey],
    emissiveIntensity: 0.22,
    roughness: 0.2
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), screenMaterial);
  screenMesh.position.set(0, 1.07, -0.145);
  root.add(screenMesh);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.025, 14), legMat);
  lampBase.position.set(-0.56, 0.77, -0.2);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), legMat);
  lampArm.position.set(-0.56, 0.93, -0.17);
  lampArm.rotation.x = 0.25;
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.11, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: cfg.vestHex,
      roughness: 0.45,
      side: THREE.DoubleSide
    })
  );
  lampShade.position.set(-0.52, 1.08, -0.11);
  lampShade.rotation.x = 0.4;
  lampShade.rotation.z = -0.3;
  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffd28a,
    emissiveIntensity: 0.45,
    roughness: 0.2
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), lampBulbMaterial);
  lampBulb.position.set(-0.51, 1.05, -0.1);
  const deskGlowPoolMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd796,
    transparent: true,
    opacity: 0.06,
    depthWrite: false
  });
  const deskGlowPool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), deskGlowPoolMaterial);
  deskGlowPool.rotation.x = -Math.PI / 2;
  deskGlowPool.position.set(-0.42, 0.758, -0.02);
  root.add(lampBase, lampArm, lampShade, lampBulb, deskGlowPool);

  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.042, 0.1, 14),
    new THREE.MeshStandardMaterial({ color: 0xfdf8f0, roughness: 0.25 })
  );
  mug.position.set(0.56, 0.81, 0.14);
  mug.castShadow = true;
  root.add(mug);

  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.035, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xd0bca4, roughness: 0.75 })
  );
  tray.position.set(0.54, 0.775, -0.14);
  const paperStack = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.03, 0.25),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
  );
  paperStack.position.set(0.54, 0.805, -0.14);
  root.add(tray, paperStack);

  // Swivel Chair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, 0.56);

  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 14), legMat);
  chairBase.position.y = 0.04;
  const chairPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), legMat);
  chairPole.position.y = 0.21;
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x746b63, roughness: 0.8 });
  const chairSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 18), seatMat);
  chairSeat.position.y = 0.39;
  chairSeat.castShadow = true;
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), seatMat);
  chairBack.position.set(0, 0.61, 0.19);
  chairBack.castShadow = true;
  chairGroup.add(chairBase, chairPole, chairSeat, chairBack);
  root.add(chairGroup);

  // Active Station Highlight Ring on floor
  const accentRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.03, 36),
    new THREE.MeshBasicMaterial({
      color: cfg.vestHex,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  accentRing.rotation.x = -Math.PI / 2;
  accentRing.position.set(0, 0.038, 0.12);
  root.add(accentRing);

  addContactShadow(root, tex.contactShadow, 0, 0.032, 0.12, 1.15, 0.38);

  // Brass Relay Receiver Post on back-center edge of desk, cleanly behind monitor stand
  const relayPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.06, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xc59a6b, roughness: 0.35, metalness: 0.65 })
  );
  relayPost.position.set(0, 0.82, -0.37);
  relayPost.castShadow = true;
  const relayCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 12, 10),
    new THREE.MeshStandardMaterial({ color: cfg.vestHex, roughness: 0.35, metalness: 0.2 })
  );
  relayCap.position.set(0, 0.9, -0.37);
  root.add(relayPost, relayCap);

  // Desk Hit Proxy on Layer 1 so clicking either the character or their workstation desk works
  const deskHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 1.25, 1.15),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  deskHitProxy.position.set(0, 0.65, 0.05);
  deskHitProxy.layers.set(1);
  deskHitProxy.userData.workerId = cfg.id;
  root.add(deskHitProxy);

  // Build articulated worker character (added to diorama root in world space!)
  const workerParts = buildWorkerCharacter(cfg, tex);

  // Compute world-space targets from station matrixWorld
  root.updateMatrixWorld(true);
  const focusCameraPos = new THREE.Vector3(cfg.camSideSign * 2.15, 2.05, 1.95).applyMatrix4(
    root.matrixWorld
  );
  const focusTargetPos = new THREE.Vector3(0, 0.88, 0.14).applyMatrix4(root.matrixWorld);
  const lampLightWorldPos = new THREE.Vector3(-0.45, 0.98, 0.02).applyMatrix4(root.matrixWorld);
  const packetAnchor = new THREE.Vector3(0, 0.92, -0.37).applyMatrix4(root.matrixWorld);
  const rearLeftAnchor = new THREE.Vector3(-0.88, 0.88, -0.58).applyMatrix4(root.matrixWorld);
  const rearRightAnchor = new THREE.Vector3(0.88, 0.88, -0.58).applyMatrix4(root.matrixWorld);
  const seatWorldPos = new THREE.Vector3(0, 0, 0.52).applyMatrix4(root.matrixWorld);
  const seatEntryWorldPos = new THREE.Vector3(0, 0, 1.05).applyMatrix4(root.matrixWorld);
  const deskFacingYaw = cfg.rotationY + Math.PI;

  return {
    id: cfg.id,
    root,
    workerGroup: workerParts.workerGroup,
    bodyPivot: workerParts.bodyPivot,
    headGroup: workerParts.headGroup,
    leftArm: workerParts.leftArm,
    rightArm: workerParts.rightArm,
    leftHip: workerParts.leftHip,
    rightHip: workerParts.rightHip,
    leftKnee: workerParts.leftKnee,
    rightKnee: workerParts.rightKnee,
    screenMaterial,
    lampBulbMaterial,
    deskGlowPoolMaterial,
    lampLightWorldPos,
    accentRing,
    hitProxy: workerParts.hitProxy,
    deskHitProxy,
    focusCameraPos,
    focusTargetPos,
    packetAnchor,
    rearLeftAnchor,
    rearRightAnchor,
    seatWorldPos,
    seatEntryWorldPos,
    deskFacingYaw
  };
}

export function buildOfficeDiorama(tex: OfficeTextureSet): OfficeDiorama {
  const root = new THREE.Group();

  // 1. Cutaway Platform Base & Oak Floor
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.42, 9.0),
    new THREE.MeshStandardMaterial({ color: 0xb99874, roughness: 0.75 })
  );
  plinth.position.set(0, -0.22, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.06, 8.7),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodFloor,
      bumpMap: tex.woodBump,
      bumpScale: 0.012,
      roughness: 0.65,
      metalness: 0.02
    })
  );
  floorMesh.position.set(0, -0.025, 0);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Cozy Center Woven Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.02, 4.9),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.wovenRug,
      roughness: 0.92
    })
  );
  rug.position.set(0, 0.015, -0.1);
  rug.receiveShadow = true;
  root.add(rug);

  // 2. Low Cutaway Walls (Back & Left only)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plasterWall,
    roughness: 0.88
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd0b08d, roughness: 0.7 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.35, 0.22), wallMat);
  backWall.position.set(0, 1.175, -4.24);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(11.54, 0.14, 0.26), trimMat);
  backTrim.position.set(0, 2.38, -4.24);
  root.add(backTrim);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 8.7), wallMat);
  leftWall.position.set(-5.64, 1.175, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 8.74), trimMat);
  leftTrim.position.set(-5.64, 2.38, 0);
  root.add(leftTrim);

  // Sunlit Cutaway Window on Left Wall
  const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 2.2), trimMat);
  windowFrame.position.set(-5.64, 1.35, -0.4);
  const windowGlassMaterial = new THREE.MeshStandardMaterial({
    color: 0xfdf5e6,
    emissive: 0xffe4b8,
    emissiveIntensity: 0.42,
    roughness: 0.15
  });
  const windowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 1.98), windowGlassMaterial);
  windowGlass.position.set(-5.64, 1.35, -0.4);
  const windowMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.08, 0.06), trimMat);
  windowMullionV.position.set(-5.64, 1.35, -0.4);
  const windowMullionH = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 2.02), trimMat);
  windowMullionH.position.set(-5.64, 1.35, -0.4);
  const windowSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 2.32), trimMat);
  windowSill.position.set(-5.58, 0.72, -0.4);
  root.add(windowFrame, windowGlass, windowMullionV, windowMullionH, windowSill);

  // Pinned Corkboard on Back Wall
  const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.25, 0.08), trimMat);
  corkFrame.position.set(0.05, 1.48, -4.11);
  const corkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.08, 1.08),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.corkboard,
      roughness: 0.85
    })
  );
  corkFace.position.set(0.05, 1.48, -4.06);
  root.add(corkFrame, corkFace);

  // 3. Archival Shelves & Cozy Plants
  const leftShelf = buildArchiveShelf(tex);
  leftShelf.position.set(-3.45, 0, -3.72);
  root.add(leftShelf);

  const rightShelf = buildArchiveShelf(tex);
  rightShelf.position.set(3.45, 0, -3.72);
  root.add(rightShelf);

  const cornerPlant = buildPottedPlant(1.35, 0xd99e75);
  cornerPlant.position.set(-4.85, 0, -3.45);
  addContactShadow(root, tex.contactShadow, -4.85, 0.02, -3.45, 0.55, 0.35);
  root.add(cornerPlant);

  const frontPlant = buildPottedPlant(1.1, 0x8ea699);
  frontPlant.position.set(4.85, 0, 2.95);
  addContactShadow(root, tex.contactShadow, 4.85, 0.02, 2.95, 0.45, 0.35);
  root.add(frontPlant);

  const midPlant = buildPottedPlant(0.9, 0xe7dfd3);
  midPlant.position.set(-4.95, 0, 2.85);
  addContactShadow(root, tex.contactShadow, -4.95, 0.02, 2.85, 0.38, 0.3);
  root.add(midPlant);

  const standLampGroup = new THREE.Group();
  standLampGroup.position.set(4.9, 0, -3.5);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c534c, roughness: 0.4, metalness: 0.45 });
  const floorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 18), poleMat);
  floorBase.position.y = 0.02;
  const floorPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.8, 10), poleMat);
  floorPole.position.y = 0.92;
  const floorShadeMaterial = new THREE.MeshStandardMaterial({
    color: 0xf7eedd,
    emissive: 0xffd599,
    emissiveIntensity: 0.38,
    roughness: 0.8,
    side: THREE.DoubleSide
  });
  const floorShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.32, 0.38, 20, 1, true),
    floorShadeMaterial
  );
  floorShade.position.y = 1.88;
  const floorLampLight = new THREE.PointLight(0xffcf8b, 0.15, 6.5, 1.6);
  floorLampLight.position.set(0, 1.75, 0);
  standLampGroup.add(floorBase, floorPole, floorShade, floorLampLight);
  addContactShadow(standLampGroup, tex.contactShadow, 0, 0.02, 0, 0.42, 0.35);
  root.add(standLampGroup);

  // 4. Build all 4 Workstations & Independent World-Space Workers
  const stations = {} as Record<WorkerId, StationInstance>;
  const interactiveProxies: THREE.Mesh[] = [];

  WORKER_CONFIGS.forEach((cfg) => {
    const station = buildWorkstation(cfg, tex);
    stations[cfg.id] = station;
    interactiveProxies.push(station.hitProxy, station.deskHitProxy);
    root.add(station.root);
    root.add(station.workerGroup);
  });

  // 5. Data Relay Conduit Curve linking Desks 1 -> 2 -> 3 -> 4 strictly behind monitors
  const relayPoints = [
    stations.parser.rearLeftAnchor.clone().setY(0.76),
    stations.parser.packetAnchor.clone(),
    stations.parser.rearRightAnchor.clone(),
    new THREE.Vector3(-2.58, 0.88, -0.95),
    stations.quality.rearLeftAnchor.clone(),
    stations.quality.packetAnchor.clone(),
    stations.quality.rearRightAnchor.clone(),
    new THREE.Vector3(0.05, 0.94, -1.98),
    stations.stats.rearLeftAnchor.clone(),
    stations.stats.packetAnchor.clone(),
    stations.stats.rearRightAnchor.clone(),
    new THREE.Vector3(2.62, 0.88, -0.95),
    stations.summary.rearLeftAnchor.clone(),
    stations.summary.packetAnchor.clone(),
    stations.summary.rearRightAnchor.clone().setY(0.76)
  ];
  const relayCurve = new THREE.CatmullRomCurve3(relayPoints);

  const conduitGeo = new THREE.TubeGeometry(relayCurve, 72, 0.032, 10, false);
  const conduitMat = new THREE.MeshStandardMaterial({
    color: 0xc59a6b,
    roughness: 0.32,
    metalness: 0.68
  });
  const conduitMesh = new THREE.Mesh(conduitGeo, conduitMat);
  conduitMesh.castShadow = true;
  root.add(conduitMesh);

  // 6. Animated Data Packet Capsule (hidden during IDLE_ROAM)
  const packetGroup = new THREE.Group();
  packetGroup.visible = false;
  const packetCoreMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6a15c,
    emissive: 0xd9863b,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.15
  });
  const packetCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), packetCoreMaterial);
  packetCore.castShadow = true;
  const packetShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.29, 0.21, 0.21),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      roughness: 0.1,
      depthWrite: false
    })
  );
  const packetTab = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.04, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x5b8a72, roughness: 0.4 })
  );
  packetTab.position.set(-0.05, 0.1, 0);
  packetGroup.add(packetCore, packetShell, packetTab);
  root.add(packetGroup);

  const activeDeskLight = new THREE.PointLight(0xffd79e, 0.0, 4.2, 1.6);
  activeDeskLight.position.set(0, 1.0, 0);
  root.add(activeDeskLight);

  return {
    root,
    stations,
    interactiveProxies,
    relayCurve,
    packetGroup,
    packetCoreMaterial,
    windowGlassMaterial,
    floorShadeMaterial,
    floorLampLight,
    activeDeskLight,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  };
}
