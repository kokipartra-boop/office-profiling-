import * as THREE from 'three';
import { OfficeEntityId, PptWorkerId, WorkerId } from '../utils/csvProfiler';
import { OfficeTextureSet } from './officeTextures';

export const FLOOR2_Y = 2.6;

export interface StationInstance<TId extends string = WorkerId> {
  id: TId;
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
  seatWorldPos: THREE.Vector3;
  seatEntryWorldPos: THREE.Vector3;
  deskFacingYaw: number;
  dropOffPos: THREE.Vector3;
  dropOffYaw: number;
  tableSlotPos: THREE.Vector3;
  packetMesh: THREE.Group;
}

export type PptStationInstance = StationInstance<PptWorkerId>;

export interface Floor2FadeMaterialHandle {
  material: THREE.Material;
  baseOpacity: number;
  baseTransparent: boolean;
  baseDepthWrite: boolean;
}

export interface LeaderOfficeInstance {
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
  handheldTablet: THREE.Mesh | null;
  screenMaterial: THREE.MeshStandardMaterial;
  lampBulbMaterial: THREE.MeshStandardMaterial;
  deskGlowPoolMaterial: THREE.MeshBasicMaterial;
  tabletGlowMaterial: THREE.MeshStandardMaterial;
  delegationPulseRing: THREE.Mesh;
  delegationPulseMaterial: THREE.MeshBasicMaterial;
  accentRing: THREE.Mesh;
  lampLightWorldPos: THREE.Vector3;
  seatWorldPos: THREE.Vector3;
  deskFacingYaw: number;
  delegateStandPos: THREE.Vector3;
  delegateFacingYaw: number;
  focusCameraPos: THREE.Vector3;
  focusTargetPos: THREE.Vector3;
}

export interface OfficeDiorama {
  root: THREE.Group;
  stations: Record<WorkerId, StationInstance>;
  floor2Stations: Record<PptWorkerId, PptStationInstance>;
  leader: LeaderOfficeInstance;
  interactiveProxies: THREE.Mesh[];
  floor2Proxies: THREE.Mesh[];
  floor2FadeMaterials: Floor2FadeMaterialHandle[];
  centerTablePos: THREE.Vector3;
  centerTableLightPos: THREE.Vector3;
  studioTablePos: THREE.Vector3;
  studioTableLightPos: THREE.Vector3;
  combineGlowMaterial: THREE.MeshBasicMaterial;
  combineGlowRing: THREE.Mesh;
  finalReportGroup: THREE.Group;
  studioCombineGlowMaterial: THREE.MeshBasicMaterial;
  studioCombineGlowRing: THREE.Mesh;
  finalDeckGroup: THREE.Group;
  studioPreviewMaterial: THREE.MeshStandardMaterial;
  studioWindowGlassMaterial: THREE.MeshStandardMaterial;
  crossFloorTransferPacket: THREE.Group;
  windowGlassMaterial: THREE.MeshStandardMaterial;
  floorShadeMaterial: THREE.MeshStandardMaterial;
  studioShadeMaterial: THREE.MeshStandardMaterial;
  studioSconceMaterials: THREE.MeshStandardMaterial[];
  exteriorLanternMaterials: THREE.MeshStandardMaterial[];
  exteriorLanternPools: THREE.MeshBasicMaterial[];
  floorLampLight: THREE.PointLight;
  activeDeskLight: THREE.PointLight;
  studioActiveLight: THREE.PointLight;
  dispose: () => void;
}

interface CharacterStyleConfig {
  id: OfficeEntityId;
  shirtHex: number;
  vestHex: number;
  hairHex: number;
  skinHex: number;
  propType: 'cap' | 'visor' | 'glasses' | 'beret' | 'leader' | 'drafting' | 'studioBeret' | 'goggles';
}

interface WorkerStyleConfig<TId extends OfficeEntityId = WorkerId> extends CharacterStyleConfig {
  id: TId;
  position: [number, number, number];
  rotationY: number;
  screenKey: TId;
  camSideSign: 1 | -1;
  dropOffPos: [number, number, number];
  dropOffYaw: number;
  tableSlotPos: [number, number, number];
}

// Symmetrical U-Formation aligned parallel to walls + drop-off slots at Center Table (0, 0, 0.85)
const WORKER_CONFIGS: WorkerStyleConfig[] = [
  {
    id: 'parser',
    position: [-3.95, 0, 0.65],
    rotationY: Math.PI / 2,
    shirtHex: 0xf6efe6,
    vestHex: 0xc87d4b,
    hairHex: 0x45352c,
    skinHex: 0xebbca0,
    propType: 'cap',
    screenKey: 'parser',
    camSideSign: 1,
    dropOffPos: [-1.46, 0, 0.85],
    dropOffYaw: Math.PI / 2,
    tableSlotPos: [-0.66, 0.805, 0.85]
  },
  {
    id: 'quality',
    position: [-1.35, 0, -1.95],
    rotationY: 0,
    shirtHex: 0xf1f3ee,
    vestHex: 0x5b8a72,
    hairHex: 0x2c2523,
    skinHex: 0xe3b192,
    propType: 'visor',
    screenKey: 'quality',
    camSideSign: 1,
    dropOffPos: [-0.45, 0, -0.08],
    dropOffYaw: 0,
    tableSlotPos: [-0.28, 0.805, 0.48]
  },
  {
    id: 'stats',
    position: [1.35, 0, -1.95],
    rotationY: 0,
    shirtHex: 0xeef3f8,
    vestHex: 0x4f7cac,
    hairHex: 0x624432,
    skinHex: 0xf0c7ab,
    propType: 'glasses',
    screenKey: 'stats',
    camSideSign: -1,
    dropOffPos: [0.45, 0, -0.08],
    dropOffYaw: 0,
    tableSlotPos: [0.28, 0.805, 0.48]
  },
  {
    id: 'summary',
    position: [3.95, 0, 0.65],
    rotationY: -Math.PI / 2,
    shirtHex: 0xf6eff6,
    vestHex: 0x9c6b98,
    hairHex: 0x3b2c2a,
    skinHex: 0xe8b798,
    propType: 'beret',
    screenKey: 'summary',
    camSideSign: -1,
    dropOffPos: [1.46, 0, 0.85],
    dropOffYaw: -Math.PI / 2,
    tableSlotPos: [0.66, 0.805, 0.85]
  }
];

const FLOOR2_WORKER_CONFIGS: Array<WorkerStyleConfig<PptWorkerId>> = [
  {
    id: 'architect',
    position: [-3.65, FLOOR2_Y, -0.35],
    rotationY: Math.PI / 2,
    shirtHex: 0xfaf4ee,
    vestHex: 0xd96b43,
    hairHex: 0x3e2b23,
    skinHex: 0xecc0a2,
    propType: 'drafting',
    screenKey: 'architect',
    camSideSign: 1,
    dropOffPos: [-1.34, FLOOR2_Y, 0.35],
    dropOffYaw: Math.PI / 2,
    tableSlotPos: [-0.55, FLOOR2_Y + 0.805, 0.35]
  },
  {
    id: 'designer',
    position: [0.0, FLOOR2_Y, -2.15],
    rotationY: 0,
    shirtHex: 0xf3f7f6,
    vestHex: 0x3d8b80,
    hairHex: 0x282328,
    skinHex: 0xe6b698,
    propType: 'studioBeret',
    screenKey: 'designer',
    camSideSign: 1,
    dropOffPos: [0.0, FLOOR2_Y, -0.52],
    dropOffYaw: 0,
    tableSlotPos: [0.0, FLOOR2_Y + 0.805, 0.08]
  },
  {
    id: 'crafter',
    position: [3.65, FLOOR2_Y, -0.35],
    rotationY: -Math.PI / 2,
    shirtHex: 0xf3f2fa,
    vestHex: 0x6a67b8,
    hairHex: 0x4b3950,
    skinHex: 0xf1c8ad,
    propType: 'goggles',
    screenKey: 'crafter',
    camSideSign: -1,
    dropOffPos: [1.34, FLOOR2_Y, 0.35],
    dropOffYaw: -Math.PI / 2,
    tableSlotPos: [0.55, FLOOR2_Y + 0.805, 0.35]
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
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x677987, roughness: 0.52, metalness: 0.18 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xd0d9df, roughness: 0.62 });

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
    new THREE.MeshStandardMaterial({ color: 0xe3eaef, roughness: 0.82 })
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

  const binderColors = [0x3b9aa0, 0x4f7cac, 0x5b8a72, 0x6b5b8c, 0xc87d4b];
  for (let i = 0; i < 6; i++) {
    const binder = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.36, 0.34),
      new THREE.MeshStandardMaterial({
        color: binderColors[i % binderColors.length],
        roughness: 0.52
      })
    );
    binder.position.set(-0.55 + i * 0.14, 1.49, 0.02);
    binder.castShadow = true;
    group.add(binder);
  }

  const boxMat = new THREE.MeshStandardMaterial({ color: 0xe9eff3, roughness: 0.85 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x4f6775, roughness: 0.62 });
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

function buildVoxelDataServerRack(tex: OfficeTextureSet): THREE.Group {
  const group = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x3f4e59, roughness: 0.45, metalness: 0.25 });
  const shelfFrameMat = new THREE.MeshStandardMaterial({ color: 0x6b7c89, roughness: 0.52, metalness: 0.15 });
  const lightDeckMat = new THREE.MeshStandardMaterial({ color: 0xd3dde3, roughness: 0.62 });

  // Left half: Voxel mini data-server rack
  const serverBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 0.48), chassisMat);
  serverBody.position.set(-0.36, 0.86, 0);
  serverBody.castShadow = true;
  serverBody.receiveShadow = true;
  group.add(serverBody);

  const serverFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 1.56),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.serverRackFront,
      roughness: 0.4
    })
  );
  serverFace.position.set(-0.36, 0.86, 0.245);
  group.add(serverFace);

  const statusCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.05, 0.44),
    new THREE.MeshStandardMaterial({
      color: 0x4a9da3,
      emissive: 0x3b8b92,
      emissiveIntensity: 0.22,
      roughness: 0.38
    })
  );
  statusCap.position.set(-0.36, 1.745, 0);
  group.add(statusCap);

  // Right half: Structured analytical archive cabinet
  const cabSideGeo = new THREE.BoxGeometry(0.06, 1.72, 0.48);
  const cabLeft = new THREE.Mesh(cabSideGeo, shelfFrameMat);
  cabLeft.position.set(0.06, 0.86, 0);
  const cabRight = new THREE.Mesh(cabSideGeo, shelfFrameMat);
  cabRight.position.set(0.76, 0.86, 0);
  const cabBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 1.7, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe3eaef, roughness: 0.85 })
  );
  cabBack.position.set(0.41, 0.86, -0.22);
  group.add(cabLeft, cabRight, cabBack);

  [0.08, 0.62, 1.16, 1.7].forEach((y) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.055, 0.46), lightDeckMat);
    plank.position.set(0.41, y, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  });

  // Archival boxes & teal binders
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.28, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xedf2f5, roughness: 0.85 })
  );
  box.position.set(0.41, 0.79, 0.02);
  const boxLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.51, 0.05, 0.37),
    new THREE.MeshStandardMaterial({ color: 0x459a8e, roughness: 0.6 })
  );
  boxLid.position.set(0.41, 0.94, 0.02);
  group.add(box, boxLid);

  [0x3b9aa0, 0x4f7cac, 0x6b5b8c, 0x458a76].forEach((hex, idx) => {
    const binder = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.34, 0.32),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 })
    );
    binder.position.set(0.2 + idx * 0.14, 1.36, 0.02);
    binder.castShadow = true;
    group.add(binder);
  });

  addContactShadow(group, tex.contactShadow, 0, 0.015, 0, 1.05, 0.35);
  return group;
}

function buildStudioReferenceRack(tex: OfficeTextureSet): THREE.Group {
  const group = new THREE.Group();
  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x8f5d3c, roughness: 0.66 });
  const warmTopMat = new THREE.MeshStandardMaterial({ color: 0xdba978, roughness: 0.58 });

  // Low studio credenza (top height ~0.72m so it sits cleanly under the storyboard panels)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.58, 0.48), walnutMat);
  body.position.set(0, 0.36, 0);
  body.castShadow = true;
  body.receiveShadow = true;

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.06, 0.54), warmTopMat);
  top.position.set(0, 0.68, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(body, top);

  [-1.08, 1.08].forEach((lx) => {
    [-0.16, 0.16].forEach((lz) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.08), walnutMat);
      foot.position.set(lx, 0.05, lz);
      group.add(foot);
    });
  });

  // Upright art & typography reference books (left side)
  const bookColors = [0xd96b43, 0xe3a84f, 0x4b9187, 0x9382be, 0xe6917d, 0xf3e4d0];
  bookColors.forEach((hex, idx) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.3 + (idx % 2) * 0.05, 0.28),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62 })
    );
    book.position.set(-0.98 + idx * 0.11, 0.86 + (idx % 2) * 0.025, -0.02);
    book.castShadow = true;
    group.add(book);
  });

  // Center Color-Swatch Display Board (tilted easel block with 5 palette tiles)
  const swatchBoard = new THREE.Group();
  swatchBoard.position.set(0.08, 0.83, -0.04);
  swatchBoard.rotation.x = -0.24;
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.28, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xfbf3e8, roughness: 0.72 })
  );
  backing.castShadow = true;
  swatchBoard.add(backing);
  [0xd96b43, 0xe3a84f, 0xe6917d, 0x4b9187, 0x9382be].forEach((hex, idx) => {
    const chip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.16, 0.02),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.48 })
    );
    chip.position.set(-0.23 + idx * 0.115, 0.01, 0.025);
    swatchBoard.add(chip);
  });
  group.add(swatchBoard);

  // Rolled presentation poster tubes in a warm ceramic caddy (right side)
  const caddy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.13, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0xd96b43, roughness: 0.52 })
  );
  caddy.position.set(0.84, 0.82, 0.02);
  caddy.castShadow = true;
  group.add(caddy);

  [
    { ox: -0.035, oz: -0.02, rz: 0.1, col: 0xf7eee2 },
    { ox: 0.038, oz: 0.03, rz: -0.12, col: 0xf0d6b8 }
  ].forEach((tube) => {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.36, 12),
      new THREE.MeshStandardMaterial({ color: tube.col, roughness: 0.78 })
    );
    roll.position.set(0.84 + tube.ox, 0.96, 0.02 + tube.oz);
    roll.rotation.z = tube.rz;
    roll.castShadow = true;
    group.add(roll);
  });

  addContactShadow(group, tex.contactShadow, 0, 0.015, 0, 1.35, 0.32);
  return group;
}

function buildDeliverablePacket(accentHex: number): THREE.Group {
  const group = new THREE.Group();
  group.visible = false;

  const folder = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.3),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.12,
      roughness: 0.45
    })
  );
  folder.castShadow = true;

  const sheets = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.032, 0.27),
    new THREE.MeshStandardMaterial({ color: 0xfcf9f2, roughness: 0.78 })
  );
  sheets.position.y = 0.026;

  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.246, 0.016, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xf4e8d4, roughness: 0.35 })
  );
  ribbon.position.y = 0.045;

  const tab = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.014, 0.055),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35 })
  );
  tab.position.set(-0.06, 0.052, -0.11);

  group.add(folder, sheets, ribbon, tab);
  return group;
}

function buildFinalCombinedReport(): THREE.Group {
  const group = new THREE.Group();
  group.visible = false;

  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.09, 0.52),
    new THREE.MeshStandardMaterial({
      color: 0xf7efe2,
      emissive: 0xffd796,
      emissiveIntensity: 0.16,
      roughness: 0.42
    })
  );
  cover.castShadow = true;

  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.098, 0.53),
    new THREE.MeshStandardMaterial({ color: 0x4c4037, roughness: 0.55 })
  );
  spine.position.x = -0.205;

  const crest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.018, 20),
    new THREE.MeshStandardMaterial({
      color: 0xdca554,
      emissive: 0xd99e4e,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.45
    })
  );
  crest.position.set(0.02, 0.052, 0.02);

  const tabColors = [0xc87d4b, 0x5b8a72, 0x4f7cac, 0x9c6b98];
  tabColors.forEach((hex, idx) => {
    const tab = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.016, 0.08),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4 })
    );
    tab.position.set(0.23, 0.015, -0.15 + idx * 0.1);
    group.add(tab);
  });

  group.add(cover, spine, crest);
  return group;
}

function buildWorkerCharacter(
  cfg: CharacterStyleConfig,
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
  handheldTablet: THREE.Mesh | null;
  hitProxy: THREE.Mesh;
} {
  const skinTex = tex.characterSkins[cfg.id];
  const workerGroup = new THREE.Group();

  // Contact shadow right at floor level under the character's shoes
  addContactShadow(workerGroup, tex.contactShadow, 0, 0.026, 0, 0.34, 0.34);

  // Body Pivot (shifts slightly downward when seated on chair)
  const bodyPivot = new THREE.Group();
  workerGroup.add(bodyPivot);

  const makePixelMat = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.78,
      metalness: 0.02
    });

  // Articulated Blocky Legs (Hip -> Thigh -> Knee -> Shin -> Shoe)
  const pantsMat = makePixelMat(skinTex.pants);
  const shoeMat = makePixelMat(skinTex.shoe);

  const makeLeg = (lx: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(lx, 0.48, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.135), pantsMat);
    thigh.position.set(0, -0.11, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.22, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.18, 0.13), pantsMat);
    shin.position.set(0, -0.09, 0);
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.075, 0.175), shoeMat);
    shoe.position.set(0, -0.212, 0.02);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLegParts = makeLeg(-0.085);
  const rightLegParts = makeLeg(0.085);
  bodyPivot.add(leftLegParts.hip, rightLegParts.hip);

  // Blocky Torso with 6 crisp pixel-art face textures
  const torsoMaterials = skinTex.torsoFaces.map((faceTex) => makePixelMat(faceTex));
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.18), torsoMaterials);
  torso.position.set(0, 0.67, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Subtle 3D relief tie & brass lapel pixel for Lead Delegator
  if (cfg.propType === 'leader') {
    const tieRelief = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.22, 0.014),
      new THREE.MeshStandardMaterial({ color: 0xc88b3d, roughness: 0.48 })
    );
    tieRelief.position.set(0, 0.68, 0.092);
    const lapelPin = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.036, 0.014),
      new THREE.MeshStandardMaterial({ color: 0xdfb164, roughness: 0.32, metalness: 0.55 })
    );
    lapelPin.position.set(-0.095, 0.76, 0.092);
    bodyPivot.add(tieRelief, lapelPin);
  }

  // Articulated Blocky Arms (pivot cleanly at shoulder joint)
  const sleeveMat = makePixelMat(skinTex.sleeve);
  const handMat = makePixelMat(skinTex.hand);
  const makeArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.815, 0.0);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.165, 0.11), sleeveMat);
    upperArm.position.set(0, -0.07, 0.0);
    upperArm.castShadow = true;
    pivot.add(upperArm);

    const forearmHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.135, 0.105), handMat);
    forearmHand.position.set(0, -0.215, 0.0);
    forearmHand.castShadow = true;
    pivot.add(forearmHand);

    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Blocky Delegation Tablet held in Lead's left hand when standing/delegating
  let handheldTablet: THREE.Mesh | null = null;
  if (cfg.propType === 'leader') {
    handheldTablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.024, 0.19),
      new THREE.MeshStandardMaterial({ color: 0x3f4c46, roughness: 0.42, metalness: 0.25 })
    );
    handheldTablet.position.set(0.02, -0.26, 0.1);
    handheldTablet.rotation.x = 0.28;
    handheldTablet.visible = false;
    leftArm.add(handheldTablet);
  }

  // Blocky Head Group with 6 crisp pixel-art face textures + 3D voxel accessories
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.03, 0);

  const headMaterials = skinTex.headFaces.map((faceTex) => makePixelMat(faceTex));
  const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), headMaterials);
  headCube.castShadow = true;
  headGroup.add(headCube);

  const capMat = makePixelMat(skinTex.cap);

  if (cfg.propType === 'cap') {
    // Blocky Minecraft-style worker cap + crisp flat brim
    const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.365, 0.1, 0.365), capMat);
    capCrown.position.set(0, 0.145, 0);
    capCrown.castShadow = true;
    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.365, 0.034, 0.135),
      new THREE.MeshStandardMaterial({ color: 0xa86234, roughness: 0.72 })
    );
    capBrim.position.set(0, 0.095, 0.215);
    capBrim.castShadow = true;
    headGroup.add(capCrown, capBrim);
  } else if (cfg.propType === 'visor') {
    // Quality Inspector blocky headband + brass pixel loupe over right eye
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.366, 0.052, 0.366),
      new THREE.MeshStandardMaterial({ color: 0x3b4a42, roughness: 0.55 })
    );
    band.position.set(0, 0.085, 0);
    const loupeRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.095, 0.042),
      new THREE.MeshStandardMaterial({ color: 0xd39c4d, roughness: 0.3, metalness: 0.65 })
    );
    loupeRim.position.set(0.082, -0.005, 0.182);
    const loupeLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.058, 0.046),
      new THREE.MeshStandardMaterial({
        color: 0xeef7f3,
        transparent: true,
        opacity: 0.42,
        roughness: 0.15
      })
    );
    loupeLens.position.set(0.082, -0.005, 0.184);
    headGroup.add(band, loupeRim, loupeLens);
  } else if (cfg.propType === 'glasses') {
    // Stats Analyst blocky square eyeglasses
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x34495e,
      roughness: 0.35,
      metalness: 0.55
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xeaf2fa,
      transparent: true,
      opacity: 0.36,
      roughness: 0.15
    });
    [-0.082, 0.082].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.085, 0.025), rimMat);
      frame.position.set(gx, -0.005, 0.18);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.028), lensMat);
      lens.position.set(gx, -0.005, 0.181);
      headGroup.add(frame, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.025), rimMat);
    bridge.position.set(0, 0.004, 0.18);
    headGroup.add(bridge);
  } else if (cfg.propType === 'beret') {
    // Summary Builder stepped voxel beret
    const beretGroup = new THREE.Group();
    beretGroup.position.set(-0.02, 0.165, 0);
    beretGroup.rotation.z = 0.16;
    const beretBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.355, 0.05, 0.355),
      new THREE.MeshStandardMaterial({ color: 0x7d5179, roughness: 0.78 })
    );
    const beretCrown = new THREE.Mesh(new THREE.BoxGeometry(0.385, 0.075, 0.385), capMat);
    beretCrown.position.y = 0.055;
    beretCrown.castShadow = true;
    const beretStem = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.044, 0.044),
      new THREE.MeshStandardMaterial({ color: 0x7d5179, roughness: 0.78 })
    );
    beretStem.position.y = 0.11;
    beretGroup.add(beretBand, beretCrown, beretStem);
    headGroup.add(beretGroup);
  } else if (cfg.propType === 'leader') {
    // Lead Delegator rectangular brass executive glasses + blocky wireless comm earpiece
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xc59a5b,
      roughness: 0.3,
      metalness: 0.68
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xeaf2ef,
      transparent: true,
      opacity: 0.36,
      roughness: 0.12
    });
    [-0.082, 0.082].forEach((gx) => {
      const lensRim = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.068, 0.024), brassMat);
      lensRim.position.set(gx, -0.005, 0.18);
      const lensGlass = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.038, 0.028), lensMat);
      lensGlass.position.set(gx, -0.005, 0.181);
      headGroup.add(lensRim, lensGlass);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.024), brassMat);
    bridge.position.set(0, 0.004, 0.18);
    const earpiece = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.062, 0.048), brassMat);
    earpiece.position.set(0.186, 0.0, 0.01);
    const micBoom = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.135), brassMat);
    micBoom.position.set(0.175, -0.032, 0.08);
    micBoom.rotation.x = 0.2;
    headGroup.add(bridge, earpiece, micBoom);
  } else if (cfg.propType === 'drafting') {
    // Storyline Architect: warm brass spectacles + stylus pencil behind ear
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc98b44, roughness: 0.34, metalness: 0.52 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfbf2e8,
      transparent: true,
      opacity: 0.35,
      roughness: 0.14
    });
    [-0.082, 0.082].forEach((gx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.088, 0.024), brassMat);
      frame.position.set(gx, -0.005, 0.18);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.027), lensMat);
      lens.position.set(gx, -0.005, 0.181);
      headGroup.add(frame, lens);
    });
    const pencil = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.026, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xf0c078, roughness: 0.55 })
    );
    pencil.position.set(-0.184, 0.045, 0.02);
    pencil.rotation.x = -0.22;
    headGroup.add(pencil);
  } else if (cfg.propType === 'studioBeret') {
    // Slide Designer: sage-teal tilted artist beret with gold clasp
    const beretGroup = new THREE.Group();
    beretGroup.position.set(0.02, 0.165, 0);
    beretGroup.rotation.z = -0.18;
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.355, 0.048, 0.355),
      new THREE.MeshStandardMaterial({ color: 0x2b6e65, roughness: 0.78 })
    );
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.075, 0.39), capMat);
    crown.position.y = 0.054;
    crown.castShadow = true;
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.046, 0.024),
      new THREE.MeshStandardMaterial({ color: 0xe3b462, roughness: 0.35, metalness: 0.55 })
    );
    badge.position.set(-0.11, 0.05, 0.195);
    beretGroup.add(band, crown, badge);
    headGroup.add(beretGroup);
  } else if (cfg.propType === 'goggles') {
    // Visual & Chart Crafter: indigo beanie + cyan studio visor goggles
    const beanie = new THREE.Mesh(new THREE.BoxGeometry(0.362, 0.09, 0.362), capMat);
    beanie.position.set(0, 0.15, 0);
    beanie.castShadow = true;
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.368, 0.042, 0.368),
      new THREE.MeshStandardMaterial({ color: 0x3b386b, roughness: 0.65 })
    );
    strap.position.set(0, 0.088, 0);
    const goggleRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.31, 0.078, 0.044),
      new THREE.MeshStandardMaterial({ color: 0x323648, roughness: 0.4, metalness: 0.35 })
    );
    goggleRim.position.set(0, 0.085, 0.182);
    const goggleLens = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.048, 0.048),
      new THREE.MeshStandardMaterial({
        color: 0x9ae0d2,
        emissive: 0x62b8aa,
        emissiveIntensity: 0.2,
        roughness: 0.15
      })
    );
    goggleLens.position.set(0, 0.085, 0.184);
    headGroup.add(beanie, strap, goggleRim, goggleLens);
  }

  bodyPivot.add(headGroup);

  // Dynamic Raycast Hit Proxy attached to moving workerGroup on Layer 1
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.4, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, 0.7, 0);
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
    handheldTablet,
    hitProxy
  };
}

function buildWorkstation<TId extends WorkerId | PptWorkerId>(
  cfg: WorkerStyleConfig<TId>,
  tex: OfficeTextureSet,
  theme: 'analytical' | 'creative'
): StationInstance<TId> {
  const root = new THREE.Group();
  root.position.set(...cfg.position);
  root.rotation.y = cfg.rotationY;

  const isCreative = theme === 'creative';
  const deskWoodMat = new THREE.MeshStandardMaterial({
    color: isCreative ? 0xd9ad7b : 0xdfe4e6,
    roughness: isCreative ? 0.62 : 0.66
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: isCreative ? 0x5c493e : 0x45525c,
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
    new THREE.MeshStandardMaterial({ color: isCreative ? 0xfcf5eb : 0xf2f6f8, roughness: 0.45 })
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
    new THREE.MeshStandardMaterial({
      color: isCreative ? 0x3f332c : 0x2f3b44,
      roughness: 0.35,
      metalness: 0.25
    })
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
    emissive: isCreative ? 0xffc478 : 0xffd28a,
    emissiveIntensity: 0.45,
    roughness: 0.2
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), lampBulbMaterial);
  lampBulb.position.set(-0.51, 1.05, -0.1);
  const deskGlowPoolMaterial = new THREE.MeshBasicMaterial({
    color: isCreative ? 0xffc67d : 0xffd796,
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
    new THREE.MeshStandardMaterial({ color: isCreative ? 0xe6917d : 0xf4f8fa, roughness: 0.25 })
  );
  mug.position.set(0.56, 0.81, 0.14);
  mug.castShadow = true;
  root.add(mug);

  if (isCreative) {
    // Creative desk accessory: sketchbook pad + color swatch chips
    const sketchPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.028, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xfbf2e4, roughness: 0.85 })
    );
    sketchPad.position.set(0.54, 0.772, -0.14);
    sketchPad.rotation.y = -0.12;
    root.add(sketchPad);

    [0xd96b43, 0xe3a84f, 0x4b9187].forEach((hex, idx) => {
      const swatch = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.01, 0.1),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 })
      );
      swatch.position.set(0.47 + idx * 0.068, 0.791, -0.14);
      swatch.rotation.y = -0.12;
      root.add(swatch);
    });
  } else {
    // Analytical desk accessory: slate validation tray + audit printouts
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.035, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x627583, roughness: 0.68 })
    );
    tray.position.set(0.54, 0.775, -0.14);
    const paperStack = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.03, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xf8fbfd, roughness: 0.9 })
    );
    paperStack.position.set(0.54, 0.805, -0.14);
    root.add(tray, paperStack);
  }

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

  // Desk Hit Proxy on Layer 1 so clicking either the character or their workstation desk works
  const deskHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 1.25, 1.15),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  deskHitProxy.position.set(0, 0.65, 0.05);
  deskHitProxy.layers.set(1);
  deskHitProxy.userData.workerId = cfg.id;
  root.add(deskHitProxy);

  // Build articulated worker character and their deliverable file packet
  const workerParts = buildWorkerCharacter(cfg, tex);
  const packetMesh = buildDeliverablePacket(cfg.vestHex);

  // Compute world-space targets from station matrixWorld
  root.updateMatrixWorld(true);
  const focusCameraPos = new THREE.Vector3(cfg.camSideSign * 1.95, 2.05, 1.95).applyMatrix4(
    root.matrixWorld
  );
  const focusTargetPos = new THREE.Vector3(0, 0.88, 0.14).applyMatrix4(root.matrixWorld);
  const lampLightWorldPos = new THREE.Vector3(-0.45, 0.98, 0.02).applyMatrix4(root.matrixWorld);
  const seatWorldPos = new THREE.Vector3(0, 0, 0.52).applyMatrix4(root.matrixWorld);
  const seatEntryWorldPos = new THREE.Vector3(0, 0, 1.1).applyMatrix4(root.matrixWorld);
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
    seatWorldPos,
    seatEntryWorldPos,
    deskFacingYaw,
    dropOffPos: new THREE.Vector3(...cfg.dropOffPos),
    dropOffYaw: cfg.dropOffYaw,
    tableSlotPos: new THREE.Vector3(...cfg.tableSlotPos),
    packetMesh
  };
}

function buildLeaderOfficeSuite(tex: OfficeTextureSet): {
  leader: LeaderOfficeInstance;
  interactiveProxies: THREE.Mesh[];
} {
  const roomRoot = new THREE.Group();
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcba67f, roughness: 0.7 });
  const darkOakMat = new THREE.MeshStandardMaterial({ color: 0x735b46, roughness: 0.65 });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plasterWall,
    roughness: 0.88
  });

  // 1. Cutaway Glass & Low Oak Partition at x = 5.65 (leaves open doorway z in [1.35, 4.10])
  const partitionX = 5.65;
  const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 5.48), plasterMat);
  kneeWall.position.set(partitionX, 0.26, -1.39);
  kneeWall.castShadow = true;
  kneeWall.receiveShadow = true;

  const glassPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.84, 5.26),
    new THREE.MeshStandardMaterial({
      color: 0xeef5f2,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false
    })
  );
  glassPane.position.set(partitionX, 0.94, -1.39);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 5.52), trimMat);
  topRail.position.set(partitionX, 1.4, -1.39);
  topRail.castShadow = true;

  [-4.08, -2.26, -0.44, 1.33].forEach((mz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.4, 0.1), trimMat);
    post.position.set(partitionX, 0.7, mz);
    post.castShadow = true;
    roomRoot.add(post);
  });

  const doorwayStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.018, 2.75),
    new THREE.MeshStandardMaterial({ color: 0xb89672, roughness: 0.72 })
  );
  doorwayStrip.position.set(partitionX, 0.014, 2.75);
  roomRoot.add(kneeWall, glassPane, topRail, doorwayStrip);

  // 2. Executive Rug inside Ruangan Pemimpin
  const execRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 0.02, 4.65),
    new THREE.MeshStandardMaterial({
      color: 0xe6ebe6,
      map: tex.wovenRug,
      roughness: 0.92
    })
  );
  execRug.position.set(7.85, 0.015, -0.35);
  execRug.receiveShadow = true;
  roomRoot.add(execRug);

  // 3. Executive Back Credenza + Wall Command Board
  const credenza = new THREE.Group();
  credenza.position.set(7.9, 0, -3.72);
  const credBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.76, 0.52), darkOakMat);
  credBody.position.y = 0.42;
  credBody.castShadow = true;
  credBody.receiveShadow = true;
  const credTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 0.06, 0.58),
    new THREE.MeshStandardMaterial({ color: 0xd9be9e, roughness: 0.62 })
  );
  credTop.position.y = 0.82;
  credTop.castShadow = true;
  const brassPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.14, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xc59a5b, roughness: 0.35, metalness: 0.55 })
  );
  brassPlaque.position.set(-0.55, 0.92, 0);
  const execBinders = [0x354b45, 0xc87d4b, 0x5b8a72, 0x4f7cac];
  execBinders.forEach((hex, idx) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.34, 0.28),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 })
    );
    b.position.set(0.3 + idx * 0.14, 1.02, 0);
    b.castShadow = true;
    credenza.add(b);
  });
  credenza.add(credBody, credTop, brassPlaque);
  addContactShadow(credenza, tex.contactShadow, 0, 0.016, 0, 1.2, 0.35);
  roomRoot.add(credenza);

  // Back wall command frame behind Leader Desk
  const wallBoardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 0.08), trimMat);
  wallBoardFrame.position.set(7.9, 1.56, -4.11);
  const wallBoardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.screenTextures.leader,
      roughness: 0.6
    })
  );
  wallBoardFace.position.set(7.9, 1.56, -4.06);
  roomRoot.add(wallBoardFrame, wallBoardFace);

  // Corner & Front Executive Plants
  const execBackPlant = buildPottedPlant(1.25, 0x5b8a72);
  execBackPlant.position.set(9.35, 0, -3.52);
  addContactShadow(roomRoot, tex.contactShadow, 9.35, 0.02, -3.52, 0.52, 0.35);
  roomRoot.add(execBackPlant);

  const execFrontPlant = buildPottedPlant(0.95, 0xd4b693);
  execFrontPlant.position.set(9.35, 0, 2.8);
  addContactShadow(roomRoot, tex.contactShadow, 9.35, 0.02, 2.8, 0.4, 0.3);
  roomRoot.add(execFrontPlant);

  // 4. Executive Desk Station (angled gently toward main office & front cutaway camera)
  const deskRoot = new THREE.Group();
  deskRoot.position.set(8.05, 0, -1.35);
  deskRoot.rotation.y = Math.PI - 0.32;
  roomRoot.add(deskRoot);

  const execWoodMat = new THREE.MeshStandardMaterial({ color: 0xcfa982, roughness: 0.6 });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x4b443e,
    roughness: 0.42,
    metalness: 0.4
  });

  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.95), execWoodMat);
  deskTop.position.set(0, 0.72, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskRoot.add(deskTop);

  const legGeo = new THREE.CylinderGeometry(0.036, 0.026, 0.7, 10);
  [
    [-0.8, 0.35, -0.38],
    [0.8, 0.35, -0.38],
    [-0.8, 0.35, 0.38],
    [0.8, 0.35, 0.38]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    deskRoot.add(leg);
  });

  // Deep sage executive leather desk blotter
  const blotter = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.015, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x354b45, roughness: 0.75 })
  );
  blotter.position.set(-0.04, 0.766, 0.1);
  deskRoot.add(blotter);

  // Side-mounted Executive Command Monitor (leaves center open so Lead's face is unobstructed)
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.025, 16), legMat);
  standBase.position.set(0.56, 0.77, -0.18);
  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.04), legMat);
  standNeck.position.set(0.56, 0.88, -0.2);
  const monitorChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.42, 0.042),
    new THREE.MeshStandardMaterial({ color: 0x32302d, roughness: 0.35, metalness: 0.25 })
  );
  monitorChassis.position.set(0.56, 1.04, -0.17);
  monitorChassis.rotation.y = -0.28;
  monitorChassis.castShadow = true;
  const screenMaterial = new THREE.MeshStandardMaterial({
    map: tex.screenTextures.leader,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.screenTextures.leader,
    emissiveIntensity: 0.24,
    roughness: 0.2
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), screenMaterial);
  screenMesh.position.set(0.553, 1.04, -0.147);
  screenMesh.rotation.y = -0.28;
  deskRoot.add(standBase, standNeck, monitorChassis, screenMesh);

  // Tilted Delegation Tablet on center blotter
  const tabletBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.024, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.4 })
  );
  tabletBody.position.set(-0.05, 0.785, 0.08);
  tabletBody.rotation.x = 0.14;
  const tabletGlowMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    emissive: 0xd99e4e,
    emissiveIntensity: 0.16,
    roughness: 0.2
  });
  const tabletScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), tabletGlowMaterial);
  tabletScreen.position.set(-0.05, 0.799, 0.082);
  tabletScreen.rotation.x = -Math.PI / 2 + 0.14;
  deskRoot.add(tabletBody, tabletScreen);

  // Brass Executive Lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.028, 14), legMat);
  lampBase.position.set(-0.66, 0.77, -0.22);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.35, 8), legMat);
  lampArm.position.set(-0.66, 0.94, -0.19);
  lampArm.rotation.x = 0.25;
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.115, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x354b45,
      roughness: 0.45,
      side: THREE.DoubleSide
    })
  );
  lampShade.position.set(-0.61, 1.09, -0.13);
  lampShade.rotation.x = 0.4;
  lampShade.rotation.z = -0.3;
  const lampBulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffd28a,
    emissiveIntensity: 0.45,
    roughness: 0.2
  });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), lampBulbMaterial);
  lampBulb.position.set(-0.6, 1.06, -0.12);
  const deskGlowPoolMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd796,
    transparent: true,
    opacity: 0.08,
    depthWrite: false
  });
  const deskGlowPool = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), deskGlowPoolMaterial);
  deskGlowPool.rotation.x = -Math.PI / 2;
  deskGlowPool.position.set(-0.5, 0.762, -0.02);
  deskRoot.add(lampBase, lampArm, lampShade, lampBulb, deskGlowPool);

  // Executive High-Back Swivel Chair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, 0.64);
  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.045, 14), legMat);
  chairBase.position.y = 0.04;
  const chairPole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.36, 10), legMat);
  chairPole.position.y = 0.22;
  const execSeatMat = new THREE.MeshStandardMaterial({ color: 0x454f4b, roughness: 0.72 });
  const chairSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18), execSeatMat);
  chairSeat.position.y = 0.41;
  chairSeat.castShadow = true;
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.07), execSeatMat);
  chairBack.position.set(0, 0.68, 0.2);
  chairBack.castShadow = true;
  chairGroup.add(chairBase, chairPole, chairSeat, chairBack);
  deskRoot.add(chairGroup);

  // Floor highlight & delegation pulse ring
  const accentRing = new THREE.Mesh(
    new THREE.RingGeometry(1.08, 1.16, 36),
    new THREE.MeshBasicMaterial({
      color: 0x354b45,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  accentRing.rotation.x = -Math.PI / 2;
  accentRing.position.set(0, 0.038, 0.1);
  deskRoot.add(accentRing);

  const delegationPulseMaterial = new THREE.MeshBasicMaterial({
    color: 0xe3a857,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const delegationPulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 36),
    delegationPulseMaterial
  );
  delegationPulseRing.rotation.x = -Math.PI / 2;
  delegationPulseRing.position.set(7.25, 0.042, -0.35);
  roomRoot.add(delegationPulseRing);

  addContactShadow(deskRoot, tex.contactShadow, 0, 0.032, 0.1, 1.3, 0.4);

  // Desk Hit Proxy on Layer 1 so clicking anywhere on the Leader Desk focuses Ruangan Pemimpin
  const deskHitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 1.35, 1.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  deskHitProxy.position.set(0, 0.68, 0.1);
  deskHitProxy.layers.set(1);
  deskHitProxy.userData.workerId = 'leader';
  deskRoot.add(deskHitProxy);

  // Build 5th Character: Lead Delegator
  const leaderParts = buildWorkerCharacter(
    {
      id: 'leader',
      shirtHex: 0xfbf6ee,
      vestHex: 0x354b45,
      hairHex: 0x2d2420,
      skinHex: 0xebc0a3,
      propType: 'leader'
    },
    tex
  );
  roomRoot.add(leaderParts.workerGroup);

  deskRoot.updateMatrixWorld(true);
  const seatWorldPos = new THREE.Vector3(0, 0, 0.6).applyMatrix4(deskRoot.matrixWorld);
  const lampLightWorldPos = new THREE.Vector3(-0.52, 1.02, 0.0).applyMatrix4(deskRoot.matrixWorld);
  const deskFacingYaw = Math.PI - 0.32 + Math.PI; // Faces front-left toward doorway & glass partition

  return {
    leader: {
      root: roomRoot,
      workerGroup: leaderParts.workerGroup,
      bodyPivot: leaderParts.bodyPivot,
      headGroup: leaderParts.headGroup,
      leftArm: leaderParts.leftArm,
      rightArm: leaderParts.rightArm,
      leftHip: leaderParts.leftHip,
      rightHip: leaderParts.rightHip,
      leftKnee: leaderParts.leftKnee,
      rightKnee: leaderParts.rightKnee,
      handheldTablet: leaderParts.handheldTablet,
      screenMaterial,
      lampBulbMaterial,
      deskGlowPoolMaterial,
      tabletGlowMaterial,
      delegationPulseRing,
      delegationPulseMaterial,
      accentRing,
      lampLightWorldPos,
      seatWorldPos,
      deskFacingYaw,
      delegateStandPos: new THREE.Vector3(7.15, 0, -0.25),
      delegateFacingYaw: -0.78,
      focusCameraPos: new THREE.Vector3(9.75, 3.35, 4.15),
      focusTargetPos: new THREE.Vector3(8.55, 0.88, -0.85)
    },
    interactiveProxies: [leaderParts.hitProxy, deskHitProxy]
  };
}

function buildCenterCollaborationTable(
  tex: OfficeTextureSet,
  slots: Array<{ slotPos: THREE.Vector3; accentHex: number }>
): {
  tableGroup: THREE.Group;
  combineGlowMaterial: THREE.MeshBasicMaterial;
  combineGlowRing: THREE.Mesh;
  finalReportGroup: THREE.Group;
} {
  const tableGroup = new THREE.Group();
  const centerX = 0;
  const centerZ = 0.85;

  const oakTopMat = new THREE.MeshStandardMaterial({ color: 0xdde3e5, roughness: 0.62 });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x44515b,
    roughness: 0.45,
    metalness: 0.35
  });

  // Main Center Table Top (2.20 x 0.08 x 1.30)
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.3), oakTopMat);
  tableTop.position.set(centerX, 0.72, centerZ);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 1.04), frameMat);
  apron.position.set(centerX, 0.65, centerZ);
  tableGroup.add(apron);

  const legGeo = new THREE.CylinderGeometry(0.042, 0.032, 0.68, 12);
  [
    [-0.94, 0.34, centerZ - 0.5],
    [0.94, 0.34, centerZ - 0.5],
    [-0.94, 0.34, centerZ + 0.5],
    [0.94, 0.34, centerZ + 0.5]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.012, 0.96),
    new THREE.MeshStandardMaterial({ color: 0xf0f5f7, roughness: 0.88 })
  );
  runner.position.set(centerX, 0.766, centerZ);
  runner.receiveShadow = true;
  tableGroup.add(runner);

  slots.forEach(({ slotPos, accentHex }) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.01, 0.36),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        roughness: 0.78
      })
    );
    pad.position.set(slotPos.x, 0.774, slotPos.z);
    tableGroup.add(pad);
  });

  const combineGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd58c,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const combineGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.56, 36),
    combineGlowMaterial
  );
  combineGlowRing.rotation.x = -Math.PI / 2;
  combineGlowRing.position.set(centerX, 0.778, centerZ);
  tableGroup.add(combineGlowRing);

  const finalReportGroup = buildFinalCombinedReport();
  finalReportGroup.position.set(centerX, 0.822, centerZ);
  tableGroup.add(finalReportGroup);

  addContactShadow(tableGroup, tex.contactShadow, centerX, 0.032, centerZ, 1.55, 0.42);

  return {
    tableGroup,
    combineGlowMaterial,
    combineGlowRing,
    finalReportGroup
  };
}

function buildVoxelShrub(leafTex: THREE.Texture, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    roughness: 0.86,
    metalness: 0.0
  });
  const darkLeafMat = new THREE.MeshStandardMaterial({
    color: 0xdce8d9,
    map: leafTex,
    roughness: 0.88,
    metalness: 0.0
  });

  const mainCube = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.46), leafMat);
  mainCube.position.set(0, 0.17, 0);
  mainCube.castShadow = true;
  mainCube.receiveShadow = true;

  const sideCube = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.32), darkLeafMat);
  sideCube.position.set(0.24, 0.12, -0.14);
  sideCube.castShadow = true;
  sideCube.receiveShadow = true;

  const topCluster = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.26), leafMat);
  topCluster.position.set(-0.04, 0.38, 0.03);
  topCluster.castShadow = true;

  group.add(mainCube, sideCube, topCluster);
  group.scale.setScalar(scale);
  return group;
}

function buildVoxelPlanter(leafTex: THREE.Texture, potColor: number): THREE.Group {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.65 });
  const rimMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.55 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.82 });

  const potBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.34), potMat);
  potBody.position.y = 0.11;
  potBody.castShadow = true;
  potBody.receiveShadow = true;

  const potRim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), rimMat);
  potRim.position.y = 0.24;
  potRim.castShadow = true;

  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.3), soilMat);
  soil.position.y = 0.265;

  const lowerSprout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), leafMat);
  lowerSprout.position.y = 0.35;
  lowerSprout.castShadow = true;

  const topSprout = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.13), leafMat);
  topSprout.position.set(0.03, 0.46, -0.02);
  topSprout.castShadow = true;

  group.add(potBody, potRim, soil, lowerSprout, topSprout);
  return group;
}

function buildCourtyardBollard(lanternMat: THREE.MeshStandardMaterial): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x6f655c, roughness: 0.78 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x564d46, roughness: 0.65 });

  const footing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), baseMat);
  footing.position.y = 0.03;
  footing.receiveShadow = true;

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.14), baseMat);
  post.position.y = 0.16;
  post.castShadow = true;

  const lanternCore = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.15), lanternMat);
  lanternCore.position.y = 0.31;

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.045, 0.21), capMat);
  cap.position.y = 0.38;
  cap.castShadow = true;

  group.add(footing, post, lanternCore, cap);
  return group;
}

function buildMinimalistCourtyard(tex: OfficeTextureSet): {
  courtyardGroup: THREE.Group;
  exteriorLanternMaterials: THREE.MeshStandardMaterial[];
  exteriorLanternPools: THREE.MeshBasicMaterial[];
} {
  const courtyardGroup = new THREE.Group();
  const courtyardY = -0.18;
  const centerX = 2.15;
  const centerZ = 0.45;
  const width = 18.6;
  const depth = 12.6;

  // 1. Minimalist Semi-Pixel Grass Apron + Soil Rim + Architectural Diorama Tray Base
  const grassTopMat = new THREE.MeshStandardMaterial({
    map: tex.courtyardGrass,
    roughness: 0.92,
    metalness: 0.0
  });
  const soilRimMat = new THREE.MeshStandardMaterial({
    map: tex.soilSide,
    roughness: 0.9,
    metalness: 0.0
  });
  const grassBottomMat = new THREE.MeshStandardMaterial({
    color: 0x8e7257,
    roughness: 0.92
  });

  const grassApron = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.24, depth),
    [soilRimMat, soilRimMat, grassTopMat, grassBottomMat, soilRimMat, soilRimMat]
  );
  grassApron.position.set(centerX, -0.3, centerZ);
  grassApron.receiveShadow = true;
  courtyardGroup.add(grassApron);

  const subSoilBase = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.18, 0.22, depth + 0.18),
    new THREE.MeshStandardMaterial({ color: 0x92755b, roughness: 0.9 })
  );
  subSoilBase.position.set(centerX, -0.53, centerZ);
  subSoilBase.receiveShadow = true;
  courtyardGroup.add(subSoilBase);

  const dioramaTrayBase = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.64, 0.22, depth + 0.64),
    new THREE.MeshStandardMaterial({ color: 0x6a594b, roughness: 0.72, metalness: 0.04 })
  );
  dioramaTrayBase.position.set(centerX, -0.75, centerZ);
  dioramaTrayBase.receiveShadow = true;
  courtyardGroup.add(dioramaTrayBase);

  // 2. Front Porch Threshold Steps & Thin Semi-Pixel Stepping Stones (open front courtyard)
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.courtyardStone,
    roughness: 0.84,
    metalness: 0.02
  });

  const mainFrontStep = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 0.52), stoneMat);
  mainFrontStep.position.set(0.0, -0.11, 4.71);
  mainFrontStep.receiveShadow = true;
  mainFrontStep.castShadow = true;
  courtyardGroup.add(mainFrontStep);

  const leaderFrontStep = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.52), stoneMat);
  leaderFrontStep.position.set(7.55, -0.11, 4.71);
  leaderFrontStep.receiveShadow = true;
  leaderFrontStep.castShadow = true;
  courtyardGroup.add(leaderFrontStep);

  const steppingStones: Array<[number, number, number, number]> = [
    [-0.36, 5.34, 0.7, 0.42],
    [0.32, 5.84, 0.7, 0.42],
    [-0.14, 6.32, 0.66, 0.4],
    [7.48, 5.34, 0.66, 0.4],
    [7.86, 5.84, 0.62, 0.4],
    [-6.42, -0.4, 0.5, 0.6],
    [-6.42, 0.32, 0.46, 0.5]
  ];
  steppingStones.forEach(([sx, sz, sw, sd]) => {
    const paver = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.032, sd), stoneMat);
    paver.position.set(sx, courtyardY + 0.016, sz);
    paver.receiveShadow = true;
    courtyardGroup.add(paver);
  });

  // 3. Subtle Outer Corner Voxel Shrubs & Mini Planters (kept low & sparse so sightlines stay clear)
  const shrubPlacements: Array<[number, number, number, number]> = [
    [-6.55, 5.95, 1.0, 0],
    [10.72, 5.92, 0.96, Math.PI / 2],
    [-6.55, -5.15, 1.05, Math.PI],
    [10.72, -5.15, 1.0, -Math.PI / 2],
    [-6.58, -2.25, 0.84, Math.PI / 2]
  ];
  shrubPlacements.forEach(([sx, sz, sc, rotY]) => {
    const shrub = buildVoxelShrub(tex.voxelLeaf, sc);
    shrub.position.set(sx, courtyardY, sz);
    shrub.rotation.y = rotY;
    addContactShadow(courtyardGroup, tex.contactShadow, sx, courtyardY + 0.008, sz, 0.42 * sc, 0.28);
    courtyardGroup.add(shrub);
  });

  const planterPlacements: Array<[number, number, number]> = [
    [-2.25, 4.92, 0xc87d4b],
    [9.18, 4.92, 0x8ea699],
    [10.74, 0.65, 0xd9b995]
  ];
  planterPlacements.forEach(([px, pz, potColor]) => {
    const planter = buildVoxelPlanter(tex.voxelLeaf, potColor);
    planter.position.set(px, courtyardY, pz);
    addContactShadow(courtyardGroup, tex.contactShadow, px, courtyardY + 0.008, pz, 0.32, 0.25);
    courtyardGroup.add(planter);
  });

  // 4. Two Subtle Low Pathway Bollard Lanterns beside Porch Steps
  const exteriorLanternMaterials: THREE.MeshStandardMaterial[] = [];
  const exteriorLanternPools: THREE.MeshBasicMaterial[] = [];
  [-1.48, 6.48].forEach((bx) => {
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffe8b6,
      emissive: 0xffc864,
      emissiveIntensity: 0.22,
      roughness: 0.2
    });
    exteriorLanternMaterials.push(lanternMat);
    const bollard = buildCourtyardBollard(lanternMat);
    bollard.position.set(bx, courtyardY, 4.88);
    addContactShadow(courtyardGroup, tex.contactShadow, bx, courtyardY + 0.008, 4.88, 0.22, 0.24);

    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xffd280,
      transparent: true,
      opacity: 0.02,
      depthWrite: false
    });
    exteriorLanternPools.push(poolMat);
    const glowPool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), poolMat);
    glowPool.rotation.x = -Math.PI / 2;
    glowPool.position.set(bx, courtyardY + 0.012, 4.88);
    courtyardGroup.add(bollard, glowPool);
  });

  return { courtyardGroup, exteriorLanternMaterials, exteriorLanternPools };
}

export function buildOfficeDiorama(tex: OfficeTextureSet): OfficeDiorama {
  const root = new THREE.Group();

  // 0. Minimalist Semi-Pixel Courtyard Ground & Layered Diorama Base
  const { courtyardGroup, exteriorLanternMaterials, exteriorLanternPools } =
    buildMinimalistCourtyard(tex);
  root.add(courtyardGroup);

  // 1. Cutaway Platform Base & Light Neutral Ash Floor (Floor 1: Analytical & Structured)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(16.1, 0.22, 9.0),
    new THREE.MeshStandardMaterial({ color: 0x7b8b96, roughness: 0.72 })
  );
  plinth.position.set(2.15, -0.11, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(15.8, 0.06, 8.7),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodFloor,
      bumpMap: tex.woodBump,
      bumpScale: 0.012,
      roughness: 0.65,
      metalness: 0.02
    })
  );
  floorMesh.position.set(2.15, -0.025, 0);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Structured Data-Matrix Grid Rug framing the Floor 1 U-formation
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.02, 3.85),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.dataGridRug,
      roughness: 0.9
    })
  );
  rug.position.set(0, 0.015, 0.25);
  rug.receiveShadow = true;
  root.add(rug);

  // 2. Low Cutaway Walls (Cool Slate-White Analytical Plaster & Slate Trim)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plasterWallCool,
    roughness: 0.88
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7a8d9a, roughness: 0.65 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(15.8, 2.35, 0.22), wallMat);
  backWall.position.set(2.15, 1.175, -4.24);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(15.84, 0.14, 0.26), trimMat);
  backTrim.position.set(2.15, 2.38, -4.24);
  root.add(backTrim);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.35, 8.7), wallMat);
  leftWall.position.set(-5.64, 1.175, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 8.74), trimMat);
  leftTrim.position.set(-5.64, 2.38, 0);
  root.add(leftTrim);

  // Crisp Cutaway Window on Floor 1 Left Wall
  const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 2.2), trimMat);
  windowFrame.position.set(-5.64, 1.35, -0.4);
  const windowGlassMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4f9fc,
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

  // Back Wall Data Audit Matrix Board (Floor 1)
  const auditFrameMat = new THREE.MeshStandardMaterial({ color: 0x3b4d59, roughness: 0.5, metalness: 0.2 });
  const corkFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.38, 0.08), auditFrameMat);
  corkFrame.position.set(0.05, 1.48, -4.11);
  const corkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 1.24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.auditMatrixBoard,
      roughness: 0.65
    })
  );
  corkFace.position.set(0.05, 1.48, -4.06);
  const auditHeaderAccent = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.05, 0.095),
    new THREE.MeshStandardMaterial({ color: 0x459a8e, roughness: 0.45 })
  );
  auditHeaderAccent.position.set(0.05, 2.18, -4.11);
  root.add(corkFrame, corkFace, auditHeaderAccent);

  // 3. Voxel Data Server/Archive Rack, Analytical Shelf, Plants & Lamp
  const leftServerRack = buildVoxelDataServerRack(tex);
  leftServerRack.position.set(-3.45, 0, -3.72);
  root.add(leftServerRack);

  // Compact Floor 1 Data Terminal along left wall (visible from front overview, outside ROOM_BOUNDS minX=-4.65)
  const sideDataUnit = new THREE.Group();
  sideDataUnit.position.set(-5.18, 0, -2.18);
  sideDataUnit.rotation.y = Math.PI / 2;
  const sideChassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.32, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x3b4a56, roughness: 0.45, metalness: 0.25 })
  );
  sideChassis.position.y = 0.66;
  sideChassis.castShadow = true;
  sideChassis.receiveShadow = true;
  const sideFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 1.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.serverRackFront, roughness: 0.4 })
  );
  sideFace.position.set(0, 0.66, 0.224);
  const sideCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.05, 0.4),
    new THREE.MeshStandardMaterial({
      color: 0x4a9da3,
      emissive: 0x3b8b92,
      emissiveIntensity: 0.2,
      roughness: 0.4
    })
  );
  sideCap.position.y = 1.345;
  sideDataUnit.add(sideChassis, sideFace, sideCap);
  addContactShadow(sideDataUnit, tex.contactShadow, 0, 0.02, 0, 0.46, 0.32);
  root.add(sideDataUnit);

  const rightShelf = buildArchiveShelf(tex);
  rightShelf.position.set(3.45, 0, -3.72);
  root.add(rightShelf);

  const cornerPlant = buildPottedPlant(1.35, 0x4f7cac);
  cornerPlant.position.set(-4.85, 0, -3.45);
  addContactShadow(root, tex.contactShadow, -4.85, 0.02, -3.45, 0.55, 0.35);
  root.add(cornerPlant);

  const frontPlant = buildPottedPlant(1.1, 0x459a8e);
  frontPlant.position.set(4.85, 0, 2.95);
  addContactShadow(root, tex.contactShadow, 4.85, 0.02, 2.95, 0.45, 0.35);
  root.add(frontPlant);

  const midPlant = buildPottedPlant(0.9, 0xd8e1e6);
  midPlant.position.set(-4.95, 0, 2.85);
  addContactShadow(root, tex.contactShadow, -4.95, 0.02, 2.85, 0.38, 0.3);
  root.add(midPlant);

  const standLampGroup = new THREE.Group();
  standLampGroup.position.set(4.9, 0, -3.5);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x46525b, roughness: 0.4, metalness: 0.45 });
  const floorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 18), poleMat);
  floorBase.position.y = 0.02;
  const floorPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.8, 10), poleMat);
  floorPole.position.y = 0.92;
  const floorShadeMaterial = new THREE.MeshStandardMaterial({
    color: 0xf4f7f9,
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

  // 4. Build all 4 U-Formation Workstations (Analytical theme), Workers, and Deliverable File Packets
  const stations = {} as Record<WorkerId, StationInstance>;
  const interactiveProxies: THREE.Mesh[] = [];

  WORKER_CONFIGS.forEach((cfg) => {
    const station = buildWorkstation(cfg, tex, 'analytical');
    stations[cfg.id] = station;
    interactiveProxies.push(station.hitProxy, station.deskHitProxy);
    root.add(station.root);
    root.add(station.workerGroup);
    root.add(station.packetMesh);
  });

  // 5. Center Collaboration Table
  const { tableGroup, combineGlowMaterial, combineGlowRing, finalReportGroup } =
    buildCenterCollaborationTable(
      tex,
      WORKER_CONFIGS.map((cfg) => ({
        slotPos: stations[cfg.id].tableSlotPos,
        accentHex: cfg.vestHex
      }))
    );
  root.add(tableGroup);

  // 6. Ruangan Pemimpin (Executive Wing + 5th Character Lead Delegator)
  const { leader, interactiveProxies: leaderProxies } = buildLeaderOfficeSuite(tex);
  interactiveProxies.push(...leaderProxies);
  root.add(leader.root);

  const activeDeskLight = new THREE.PointLight(0xffd79e, 0.0, 4.8, 1.5);
  activeDeskLight.position.set(0, 1.35, 0.85);
  root.add(activeDeskLight);

  // 7. Connecting Staircase & Floor 2 — Creative PPT Studio (open-front cutaway directly above Floor 1)
  const floor2FadeGroup = new THREE.Group();
  root.add(floor2FadeGroup);

  // 7a. Connecting Oak & Glass Staircase rising from Floor 1 doorway wing (x=6.18, z=3.72 -> 0.42) up to Floor 2 Landing
  const stairGroup = new THREE.Group();
  const stairOakMat = new THREE.MeshStandardMaterial({ color: 0xd4a474, roughness: 0.62 });
  const stairStringerMat = new THREE.MeshStandardMaterial({ color: 0x52453d, roughness: 0.5, metalness: 0.25 });
  const stairGlassMat = new THREE.MeshStandardMaterial({
    color: 0xeaf4f1,
    transparent: true,
    opacity: 0.26,
    roughness: 0.1,
    depthWrite: false
  });

  const stepCount = 11;
  const stairX = 6.18;
  const stairStartZ = 3.68;
  const stairEndZ = 0.52;
  for (let s = 0; s < stepCount; s++) {
    const t = (s + 0.5) / stepCount;
    const sy = ((s + 1) / stepCount) * FLOOR2_Y - 0.05;
    const sz = THREE.MathUtils.lerp(stairStartZ, stairEndZ, t);
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.3), stairOakMat);
    tread.position.set(stairX, sy, sz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairGroup.add(tread);
  }
  const runZ = stairStartZ - stairEndZ;
  const stairLen = Math.hypot(runZ, FLOOR2_Y);
  const stairAngle = Math.atan2(FLOOR2_Y, runZ);
  [-0.43, 0.43].forEach((ox) => {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, stairLen), stairStringerMat);
    stringer.position.set(stairX + ox, FLOOR2_Y * 0.48, (stairStartZ + stairEndZ) * 0.5);
    stringer.rotation.x = stairAngle;
    stringer.castShadow = true;
    stairGroup.add(stringer);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, stairLen), stairOakMat);
    rail.position.set(stairX + ox, FLOOR2_Y * 0.48 + 0.58, (stairStartZ + stairEndZ) * 0.5);
    rail.rotation.x = stairAngle;
    stairGroup.add(rail);

    const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, stairLen * 0.94), stairGlassMat);
    glassPanel.position.set(stairX + ox, FLOOR2_Y * 0.48 + 0.32, (stairStartZ + stairEndZ) * 0.5);
    glassPanel.rotation.x = stairAngle;
    stairGroup.add(glassPanel);
  });
  [5.78, 6.58].forEach((px) => {
    const stairPost = new THREE.Mesh(new THREE.BoxGeometry(0.09, FLOOR2_Y, 0.09), stairStringerMat);
    stairPost.position.set(px, FLOOR2_Y * 0.5, 0.36);
    stairPost.castShadow = true;
    stairGroup.add(stairPost);
  });
  root.add(stairGroup);

  // 7b. Vertical Architectural Pillars grounding Floor 2 onto Floor 1 structure
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x6f7f8c, roughness: 0.65 });
  [
    [-5.64, -4.18],
    [5.64, -4.18],
    [-5.64, 3.16],
    [5.64, 3.16]
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, FLOOR2_Y - 0.14, 0.22), pillarMat);
    col.position.set(px, (FLOOR2_Y - 0.14) * 0.5, pz);
    col.castShadow = true;
    col.receiveShadow = true;
    root.add(col);
  });

  // 7c. Floor 2 Slab, Landing Bridge, Warm Studio Walls & Open-Front Glass Parapet (inside floor2FadeGroup)
  const f2PlinthMat = new THREE.MeshStandardMaterial({ color: 0xb98253, roughness: 0.68 });
  const f2FloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.woodFloorWarm,
    bumpMap: tex.woodBump,
    bumpScale: 0.01,
    roughness: 0.6,
    metalness: 0.02
  });
  const f2WallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plasterWallWarm,
    roughness: 0.88
  });
  const f2TrimMat = new THREE.MeshStandardMaterial({ color: 0xc58555, roughness: 0.66 });
  const f2ParapetGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfaf0e4,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.08,
    depthWrite: false
  });

  const f2Slab = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.14, 7.6), f2PlinthMat);
  f2Slab.position.set(0, FLOOR2_Y - 0.08, -0.55);
  f2Slab.castShadow = true;
  f2Slab.receiveShadow = true;
  floor2FadeGroup.add(f2Slab);

  const f2OakSurface = new THREE.Mesh(new THREE.BoxGeometry(11.38, 0.025, 7.48), f2FloorMat);
  f2OakSurface.position.set(0, FLOOR2_Y - 0.005, -0.55);
  f2OakSurface.receiveShadow = true;
  floor2FadeGroup.add(f2OakSurface);

  // Staircase Landing Terrace (x: 5.75..6.65, z: -1.15..0.55)
  const f2LandingSlab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.75), f2PlinthMat);
  f2LandingSlab.position.set(6.15, FLOOR2_Y - 0.08, -0.3);
  f2LandingSlab.castShadow = true;
  f2LandingSlab.receiveShadow = true;
  const f2LandingTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.025, 1.7), f2OakSurface.material);
  f2LandingTop.position.set(6.15, FLOOR2_Y - 0.005, -0.3);
  const f2LandingBackRail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.48, 0.05), f2ParapetGlassMat);
  f2LandingBackRail.position.set(6.15, FLOOR2_Y + 0.25, -1.15);
  const f2LandingBackCap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.08), f2TrimMat);
  f2LandingBackCap.position.set(6.15, FLOOR2_Y + 0.52, -1.15);
  const f2LandingSideRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 1.7), f2ParapetGlassMat);
  f2LandingSideRail.position.set(6.62, FLOOR2_Y + 0.25, -0.3);
  const f2LandingSideCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.74), f2TrimMat);
  f2LandingSideCap.position.set(6.62, FLOOR2_Y + 0.52, -0.3);
  floor2FadeGroup.add(
    f2LandingSlab,
    f2LandingTop,
    f2LandingBackRail,
    f2LandingBackCap,
    f2LandingSideRail,
    f2LandingSideCap
  );

  // Floor 2 Modern Color-Block Studio Rug
  const f2Rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.15, 0.02, 3.45),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.studioColorRug, roughness: 0.92 })
  );
  f2Rug.position.set(0, FLOOR2_Y + 0.015, -0.05);
  f2Rug.receiveShadow = true;
  floor2FadeGroup.add(f2Rug);

  // Floor 2 Back & Left Cutaway Walls
  const f2BackWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.22, 0.2), f2WallMat);
  f2BackWall.position.set(0, FLOOR2_Y + 1.11, -4.24);
  f2BackWall.castShadow = true;
  f2BackWall.receiveShadow = true;
  const f2BackTrim = new THREE.Mesh(new THREE.BoxGeometry(11.54, 0.12, 0.24), f2TrimMat);
  f2BackTrim.position.set(0, FLOOR2_Y + 2.25, -4.24);

  const f2LeftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.22, 7.6), f2WallMat);
  f2LeftWall.position.set(-5.64, FLOOR2_Y + 1.11, -0.55);
  f2LeftWall.castShadow = true;
  f2LeftWall.receiveShadow = true;
  const f2LeftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 7.64), f2TrimMat);
  f2LeftTrim.position.set(-5.64, FLOOR2_Y + 2.25, -0.55);
  floor2FadeGroup.add(f2BackWall, f2BackTrim, f2LeftWall, f2LeftTrim);

  // Sunlit Studio Window on Floor 2 Left Wall
  const f2WinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.12, 2.1), f2TrimMat);
  f2WinFrame.position.set(-5.64, FLOOR2_Y + 1.24, -0.75);
  const studioWindowGlassMaterial = new THREE.MeshStandardMaterial({
    color: 0xfef1df,
    emissive: 0xffe4b8,
    emissiveIntensity: 0.42,
    roughness: 0.15
  });
  const f2WinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.94, 1.9), studioWindowGlassMaterial);
  f2WinGlass.position.set(-5.64, FLOOR2_Y + 1.24, -0.75);
  const f2WinMul = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.96, 0.05), f2TrimMat);
  f2WinMul.position.set(-5.64, FLOOR2_Y + 1.24, -0.75);
  floor2FadeGroup.add(f2WinFrame, f2WinGlass, f2WinMul);

  // Open-Front Low Glass & Warm Oak Parapet (z = 3.18) + Right Side Glass Parapet
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(11.46, 0.14, 0.12), f2TrimMat);
  frontCurb.position.set(0, FLOOR2_Y + 0.07, 3.19);
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(11.34, 0.42, 0.032), f2ParapetGlassMat);
  frontGlass.position.set(0, FLOOR2_Y + 0.35, 3.19);
  const frontHandrail = new THREE.Mesh(new THREE.BoxGeometry(11.48, 0.055, 0.12), f2TrimMat);
  frontHandrail.position.set(0, FLOOR2_Y + 0.58, 3.19);
  floor2FadeGroup.add(frontCurb, frontGlass, frontHandrail);

  [-5.64, -1.9, 1.9, 5.64].forEach((rx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.6, 0.1), f2TrimMat);
    post.position.set(rx, FLOOR2_Y + 0.3, 3.19);
    floor2FadeGroup.add(post);
  });

  // Right Edge Parapet Segments (back: -4.20..-1.10, front: 0.35..3.18)
  const rightBackRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 3.05), f2ParapetGlassMat);
  rightBackRail.position.set(5.64, FLOOR2_Y + 0.26, -2.65);
  const rightBackCap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 3.1), f2TrimMat);
  rightBackCap.position.set(5.64, FLOOR2_Y + 0.54, -2.65);
  const rightFrontRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 2.8), f2ParapetGlassMat);
  rightFrontRail.position.set(5.64, FLOOR2_Y + 0.26, 1.78);
  const rightFrontCap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.055, 2.84), f2TrimMat);
  rightFrontCap.position.set(5.64, FLOOR2_Y + 0.54, 1.78);
  floor2FadeGroup.add(rightBackRail, rightBackCap, rightFrontRail, rightFrontCap);

  // Lined-Up 3-Panel Storyboard Sequence (Back Wall Left) + Wide Creative Slide Preview Screen (Back Wall Right)
  const storyboardRail = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x8f5d3c, roughness: 0.65 })
  );
  storyboardRail.position.set(-2.65, FLOOR2_Y + 1.0, -4.11);
  floor2FadeGroup.add(storyboardRail);

  const storyboardPanels: Array<{ x: number; key: 'storyboard1' | 'storyboard2' | 'storyboard3' }> = [
    { x: -3.98, key: 'storyboard1' },
    { x: -2.65, key: 'storyboard2' },
    { x: -1.32, key: 'storyboard3' }
  ];
  storyboardPanels.forEach(({ x, key }) => {
    const sbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.88, 0.07), f2TrimMat);
    sbFrame.position.set(x, FLOOR2_Y + 1.5, -4.1);
    const sbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.78),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.screenTextures[key],
        roughness: 0.72
      })
    );
    sbFace.position.set(x, FLOOR2_Y + 1.5, -4.06);
    floor2FadeGroup.add(sbFrame, sbFace);
  });

  // Low Color Swatch & Visual Reference Credenza beneath the Storyboard Gallery
  const studioCredenza = buildStudioReferenceRack(tex);
  studioCredenza.position.set(-2.65, FLOOR2_Y, -3.76);
  floor2FadeGroup.add(studioCredenza);

  const previewChassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 1.4, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3b2f28, roughness: 0.4, metalness: 0.25 })
  );
  previewChassis.position.set(2.35, FLOOR2_Y + 1.42, -4.1);
  const studioPreviewMaterial = new THREE.MeshStandardMaterial({
    map: tex.screenTextures.slidePreview,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.screenTextures.slidePreview,
    emissiveIntensity: 0.28,
    roughness: 0.22
  });
  const previewScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 1.2), studioPreviewMaterial);
  previewScreen.position.set(2.35, FLOOR2_Y + 1.42, -4.05);
  floor2FadeGroup.add(previewChassis, previewScreen);

  // Two Warm Studio Wall Sconces flanking the Slide Preview Screen
  const studioSconceMaterials: THREE.MeshStandardMaterial[] = [];
  const sconceBracketMat = new THREE.MeshStandardMaterial({ color: 0xc58a4b, roughness: 0.35, metalness: 0.55 });
  [0.68, 4.02].forEach((sx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.08), sconceBracketMat);
    bracket.position.set(sx, FLOOR2_Y + 1.46, -4.1);
    const sconceShadeMat = new THREE.MeshStandardMaterial({
      color: 0xffebd2,
      emissive: 0xffb368,
      emissiveIntensity: 0.55,
      roughness: 0.6
    });
    studioSconceMaterials.push(sconceShadeMat);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 12), sconceShadeMat);
    shade.position.set(sx, FLOOR2_Y + 1.6, -4.03);
    floor2FadeGroup.add(bracket, shade);
  });

  // Cozy Studio Standing Floor Lamp (Corner at x=4.92, z=-3.45 outside movement bounds)
  const studioLampGroup = new THREE.Group();
  studioLampGroup.position.set(4.92, FLOOR2_Y, -3.45);
  const studioPoleMat = new THREE.MeshStandardMaterial({ color: 0x5c4638, roughness: 0.42, metalness: 0.4 });
  const studioLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), studioPoleMat);
  studioLampBase.position.y = 0.02;
  const studioLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.68, 10), studioPoleMat);
  studioLampPole.position.y = 0.86;
  const studioShadeMaterial = new THREE.MeshStandardMaterial({
    color: 0xfbe5c8,
    emissive: 0xffb466,
    emissiveIntensity: 0.58,
    roughness: 0.78,
    side: THREE.DoubleSide
  });
  const studioLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 0.36, 18, 1, true),
    studioShadeMaterial
  );
  studioLampShade.position.y = 1.76;
  studioLampGroup.add(studioLampBase, studioLampPole, studioLampShade);
  addContactShadow(studioLampGroup, tex.contactShadow, 0, 0.02, 0, 0.38, 0.3);
  floor2FadeGroup.add(studioLampGroup);

  // Floor 2 Cozy Studio Plants (corners outside movement bounds)
  const f2PlantLeft = buildPottedPlant(1.05, 0xd96b43);
  f2PlantLeft.position.set(-4.88, FLOOR2_Y, -3.45);
  const f2PlantFrontRight = buildPottedPlant(0.95, 0x3d8b80);
  f2PlantFrontRight.position.set(4.9, FLOOR2_Y, 2.45);
  const f2PlantFront = buildPottedPlant(0.9, 0x9382be);
  f2PlantFront.position.set(-4.88, FLOOR2_Y, 2.45);
  floor2FadeGroup.add(f2PlantLeft, f2PlantFrontRight, f2PlantFront);

  // 7d. Build Floor 2's 3 Creative PPT Workstations & Characters (05-07)
  const floor2Stations = {} as Record<PptWorkerId, PptStationInstance>;
  const floor2Proxies: THREE.Mesh[] = [];

  FLOOR2_WORKER_CONFIGS.forEach((cfg) => {
    const station = buildWorkstation(cfg, tex, 'creative');
    floor2Stations[cfg.id] = station;
    floor2Proxies.push(station.hitProxy, station.deskHitProxy);
    interactiveProxies.push(station.hitProxy, station.deskHitProxy);
    floor2FadeGroup.add(station.root, station.workerGroup, station.packetMesh);
  });

  // 7e. Floor 2 Studio Collaboration Table & Combined Final Presentation Deck
  const studioTableGroup = new THREE.Group();
  const stX = 0;
  const stZ = 0.35;
  const stOakMat = new THREE.MeshStandardMaterial({ color: 0xd9a876, roughness: 0.58 });
  const stFrameMat = new THREE.MeshStandardMaterial({ color: 0x57453b, roughness: 0.45, metalness: 0.35 });

  const stTop = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 1.15), stOakMat);
  stTop.position.set(stX, FLOOR2_Y + 0.72, stZ);
  stTop.castShadow = true;
  stTop.receiveShadow = true;
  studioTableGroup.add(stTop);

  const stLegGeo = new THREE.CylinderGeometry(0.038, 0.028, 0.68, 10);
  [
    [-0.86, FLOOR2_Y + 0.34, stZ - 0.44],
    [0.86, FLOOR2_Y + 0.34, stZ - 0.44],
    [-0.86, FLOOR2_Y + 0.34, stZ + 0.44],
    [0.86, FLOOR2_Y + 0.34, stZ + 0.44]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(stLegGeo, stFrameMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    studioTableGroup.add(leg);
  });

  const stRunner = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.012, 0.84),
    new THREE.MeshStandardMaterial({ color: 0xfaf0e2, roughness: 0.88 })
  );
  stRunner.position.set(stX, FLOOR2_Y + 0.766, stZ);
  studioTableGroup.add(stRunner);

  FLOOR2_WORKER_CONFIGS.forEach((cfg) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.01, 0.34),
      new THREE.MeshStandardMaterial({ color: cfg.vestHex, roughness: 0.78 })
    );
    pad.position.set(cfg.tableSlotPos[0], FLOOR2_Y + 0.774, cfg.tableSlotPos[2]);
    studioTableGroup.add(pad);
  });

  const studioCombineGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffcf80,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const studioCombineGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.52, 32),
    studioCombineGlowMaterial
  );
  studioCombineGlowRing.rotation.x = -Math.PI / 2;
  studioCombineGlowRing.position.set(stX, FLOOR2_Y + 0.778, stZ);
  studioTableGroup.add(studioCombineGlowRing);

  const finalDeckGroup = buildFinalCombinedReport();
  finalDeckGroup.position.set(stX, FLOOR2_Y + 0.822, stZ);
  studioTableGroup.add(finalDeckGroup);
  addContactShadow(studioTableGroup, tex.contactShadow, stX, FLOOR2_Y + 0.032, stZ, 1.45, 0.36);
  floor2FadeGroup.add(studioTableGroup);

  const studioActiveLight = new THREE.PointLight(0xffbd75, 0.35, 6.2, 1.45);
  studioActiveLight.position.set(0, FLOOR2_Y + 1.55, 0.35);
  root.add(studioActiveLight);

  // Cross-Floor Glowing Transfer Packet (used when delegating Floor 1 results up to Floor 2)
  const crossFloorTransferPacket = buildDeliverablePacket(0xd96b43);
  crossFloorTransferPacket.visible = false;
  crossFloorTransferPacket.scale.setScalar(1.25);
  root.add(crossFloorTransferPacket);

  // Collect all unique materials inside floor2FadeGroup so we can smoothly ghost Floor 2
  const seenFadeMats = new Set<THREE.Material>();
  const floor2FadeMaterials: Floor2FadeMaterialHandle[] = [];
  floor2FadeGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material && !obj.userData.workerId) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!seenFadeMats.has(m)) {
          seenFadeMats.add(m);
          floor2FadeMaterials.push({
            material: m,
            baseOpacity: m.opacity,
            baseTransparent: m.transparent,
            baseDepthWrite: m.depthWrite
          });
        }
      }
    }
  });

  return {
    root,
    stations,
    floor2Stations,
    leader,
    interactiveProxies,
    floor2Proxies,
    floor2FadeMaterials,
    centerTablePos: new THREE.Vector3(0, 0.822, 0.85),
    centerTableLightPos: new THREE.Vector3(0, 1.48, 0.85),
    studioTablePos: new THREE.Vector3(0, FLOOR2_Y + 0.822, 0.35),
    studioTableLightPos: new THREE.Vector3(0, FLOOR2_Y + 1.45, 0.35),
    combineGlowMaterial,
    combineGlowRing,
    finalReportGroup,
    studioCombineGlowMaterial,
    studioCombineGlowRing,
    finalDeckGroup,
    studioPreviewMaterial,
    studioWindowGlassMaterial,
    crossFloorTransferPacket,
    windowGlassMaterial,
    floorShadeMaterial,
    studioShadeMaterial,
    studioSconceMaterials,
    exteriorLanternMaterials,
    exteriorLanternPools,
    floorLampLight,
    activeDeskLight,
    studioActiveLight,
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
