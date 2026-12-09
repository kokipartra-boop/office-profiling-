import { PptWorkerId, WorkerId } from '../utils/csvProfiler';

export type AnyWorkerId = WorkerId | PptWorkerId;

export interface Vec2 {
  x: number;
  z: number;
}

export interface RectObstacle {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LocomotionSpaceConfig {
  roomBounds: RoomBounds;
  obstacles: RectObstacle[];
  waypoints: Vec2[];
}

export interface WorkerLocomotionAgent<TId extends string = AnyWorkerId> {
  id: TId;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  walkCycle: number;
  seatedBlend: number; // 0 = standing/walking, 1 = seated at desk
  roamTargetX: number;
  roamTargetZ: number;
  pauseTimer: number;
  idleLookYawOffset: number;
  arrivedAtDesk: boolean;
  seatEntryX: number;
  seatEntryZ: number;
  seatX: number;
  seatZ: number;
  deskFacingYaw: number;
  dropOffX: number;
  dropOffZ: number;
  dropOffYaw: number;
}

export const ROOM_BOUNDS: RoomBounds = {
  minX: -4.65,
  maxX: 4.65,
  minZ: -2.95,
  maxZ: 3.45
};

// U-formation desks (Parser left, Quality & Stats back, Summary right) + Center Collaboration Table
export const OFFICE_OBSTACLES: RectObstacle[] = [
  // 4 U-Formation Workstations (desk + monitor + swivel chair footprint)
  { id: 'desk_parser', minX: -4.55, maxX: -3.05, minZ: -0.3, maxZ: 1.6 },
  { id: 'desk_quality', minX: -2.3, maxX: -0.4, minZ: -2.6, maxZ: -1.08 },
  { id: 'desk_stats', minX: 0.4, maxX: 2.3, minZ: -2.6, maxZ: -1.08 },
  { id: 'desk_summary', minX: 3.05, maxX: 4.55, minZ: -0.3, maxZ: 1.6 },
  // Center Collaboration Table
  { id: 'table_center', minX: -1.36, maxX: 1.36, minZ: 0.02, maxZ: 1.68 },
  // 2 Archive Shelves along back wall
  { id: 'shelf_left', minX: -4.5, maxX: -2.5, minZ: -4.2, maxZ: -3.15 },
  { id: 'shelf_right', minX: 2.5, maxX: 4.5, minZ: -4.2, maxZ: -3.15 },
  // Plants & Lamp
  { id: 'plant_back_left', minX: -5.4, maxX: -4.25, minZ: -4.0, maxZ: -2.85 },
  { id: 'plant_front_right', minX: 4.3, maxX: 5.4, minZ: 2.4, maxZ: 3.5 },
  { id: 'plant_front_left', minX: -5.45, maxX: -4.4, minZ: 2.35, maxZ: 3.4 },
  { id: 'lamp_back_right', minX: 4.35, maxX: 5.4, minZ: -4.0, maxZ: -2.95 }
];

// Curated open-aisle waypoints surrounding the Center Table and U-formation desks
const ROAM_WAYPOINTS: Vec2[] = [
  { x: -2.25, z: 2.45 },
  { x: -0.75, z: 2.55 },
  { x: 0.85, z: 2.55 },
  { x: 2.25, z: 2.45 },
  { x: -2.25, z: 0.95 },
  { x: 2.25, z: 0.95 },
  { x: -2.2, z: -0.45 },
  { x: 2.2, z: -0.45 },
  { x: -0.95, z: -0.52 },
  { x: 0.95, z: -0.52 },
  { x: 0.0, z: -0.55 },
  { x: 0.0, z: 2.35 }
];

export const FLOOR1_SPACE: LocomotionSpaceConfig = {
  roomBounds: ROOM_BOUNDS,
  obstacles: OFFICE_OBSTACLES,
  waypoints: ROAM_WAYPOINTS
};

export const FLOOR2_ROOM_BOUNDS: RoomBounds = {
  minX: -4.65,
  maxX: 4.65,
  minZ: -3.15,
  maxZ: 2.55
};

export const FLOOR2_OBSTACLES: RectObstacle[] = [
  { id: 'desk_architect', minX: -4.25, maxX: -2.75, minZ: -1.25, maxZ: 0.55 },
  { id: 'desk_designer', minX: -0.95, maxX: 0.95, minZ: -2.75, maxZ: -1.28 },
  { id: 'desk_crafter', minX: 2.75, maxX: 4.25, minZ: -1.25, maxZ: 0.55 },
  { id: 'table_studio', minX: -1.28, maxX: 1.28, minZ: -0.45, maxZ: 1.15 }
];

const FLOOR2_ROAM_WAYPOINTS: Vec2[] = [
  { x: -2.0, z: 1.85 },
  { x: 0.0, z: 1.95 },
  { x: 2.0, z: 1.85 },
  { x: -2.0, z: 0.45 },
  { x: 2.0, z: 0.45 },
  { x: -1.85, z: -0.95 },
  { x: 1.85, z: -0.95 },
  { x: 0.0, z: -0.95 }
];

export const FLOOR2_SPACE: LocomotionSpaceConfig = {
  roomBounds: FLOOR2_ROOM_BOUNDS,
  obstacles: FLOOR2_OBSTACLES,
  waypoints: FLOOR2_ROAM_WAYPOINTS
};

export function isPointBlocked(
  x: number,
  z: number,
  ignoreDeskId?: string,
  space: LocomotionSpaceConfig = FLOOR1_SPACE
): boolean {
  const { roomBounds, obstacles } = space;
  if (
    x < roomBounds.minX ||
    x > roomBounds.maxX ||
    z < roomBounds.minZ ||
    z > roomBounds.maxZ
  ) {
    return true;
  }
  for (const obs of obstacles) {
    if (ignoreDeskId && obs.id === ignoreDeskId) continue;
    if (x >= obs.minX && x <= obs.maxX && z >= obs.minZ && z <= obs.maxZ) {
      return true;
    }
  }
  return false;
}

export function resolveObstacleCollision(
  x: number,
  z: number,
  ignoreDeskId?: string,
  space: LocomotionSpaceConfig = FLOOR1_SPACE
): Vec2 {
  const { roomBounds, obstacles } = space;
  let rx = Math.max(roomBounds.minX, Math.min(roomBounds.maxX, x));
  let rz = Math.max(roomBounds.minZ, Math.min(roomBounds.maxZ, z));

  for (const obs of obstacles) {
    if (ignoreDeskId && obs.id === ignoreDeskId) continue;
    if (rx >= obs.minX && rx <= obs.maxX && rz >= obs.minZ && rz <= obs.maxZ) {
      const dLeft = Math.abs(rx - obs.minX);
      const dRight = Math.abs(obs.maxX - rx);
      const dTop = Math.abs(rz - obs.minZ);
      const dBottom = Math.abs(obs.maxZ - rz);
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      const pad = 0.04;

      if (minD === dLeft) rx = obs.minX - pad;
      else if (minD === dRight) rx = obs.maxX + pad;
      else if (minD === dTop) rz = obs.minZ - pad;
      else rz = obs.maxZ + pad;
    }
  }

  rx = Math.max(roomBounds.minX, Math.min(roomBounds.maxX, rx));
  rz = Math.max(roomBounds.minZ, Math.min(roomBounds.maxZ, rz));
  return { x: rx, z: rz };
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * alpha);
}

function pickNextWaypoint(seedIndex: number, waypoints: Vec2[]): Vec2 {
  return waypoints[((seedIndex % waypoints.length) + waypoints.length) % waypoints.length];
}

export interface AgentDeskSpec<TId extends string = AnyWorkerId> {
  id: TId;
  seatX: number;
  seatZ: number;
  seatEntryX: number;
  seatEntryZ: number;
  deskFacingYaw: number;
  dropOffX: number;
  dropOffZ: number;
  dropOffYaw: number;
}

export function createInitialAgents(
  deskConfigs: Array<AgentDeskSpec<WorkerId>>
): Array<WorkerLocomotionAgent<WorkerId>> {
  const initialPositions: Vec2[] = [
    { x: -2.25, z: 2.2 },
    { x: -1.1, z: -0.45 },
    { x: 1.1, z: -0.45 },
    { x: 2.25, z: 2.2 }
  ];

  return deskConfigs.map((cfg, i) => {
    const start = initialPositions[i % initialPositions.length];
    const target = pickNextWaypoint(i * 3 + 2, FLOOR1_SPACE.waypoints);
    return {
      id: cfg.id,
      x: start.x,
      z: start.z,
      yaw: Math.atan2(target.x - start.x, target.z - start.z),
      vx: 0,
      vz: 0,
      walkCycle: i * 1.5,
      seatedBlend: 0,
      roamTargetX: target.x,
      roamTargetZ: target.z,
      pauseTimer: i % 2 === 0 ? 0.55 : 0,
      idleLookYawOffset: 0,
      arrivedAtDesk: false,
      seatEntryX: cfg.seatEntryX,
      seatEntryZ: cfg.seatEntryZ,
      seatX: cfg.seatX,
      seatZ: cfg.seatZ,
      deskFacingYaw: cfg.deskFacingYaw,
      dropOffX: cfg.dropOffX,
      dropOffZ: cfg.dropOffZ,
      dropOffYaw: cfg.dropOffYaw
    };
  });
}

export function createInitialFloor2Agents(
  deskConfigs: Array<AgentDeskSpec<PptWorkerId>>
): Array<WorkerLocomotionAgent<PptWorkerId>> {
  const initialPositions: Vec2[] = [
    { x: -2.0, z: 1.85 },
    { x: 0.0, z: -0.95 },
    { x: 2.0, z: 1.85 }
  ];

  return deskConfigs.map((cfg, i) => {
    const start = initialPositions[i % initialPositions.length];
    const target = pickNextWaypoint(i * 2 + 1, FLOOR2_SPACE.waypoints);
    return {
      id: cfg.id,
      x: start.x,
      z: start.z,
      yaw: Math.atan2(target.x - start.x, target.z - start.z),
      vx: 0,
      vz: 0,
      walkCycle: i * 1.7,
      seatedBlend: 0,
      roamTargetX: target.x,
      roamTargetZ: target.z,
      pauseTimer: i === 1 ? 0.5 : 0,
      idleLookYawOffset: 0,
      arrivedAtDesk: false,
      seatEntryX: cfg.seatEntryX,
      seatEntryZ: cfg.seatEntryZ,
      seatX: cfg.seatX,
      seatZ: cfg.seatZ,
      deskFacingYaw: cfg.deskFacingYaw,
      dropOffX: cfg.dropOffX,
      dropOffZ: cfg.dropOffZ,
      dropOffYaw: cfg.dropOffYaw
    };
  });
}

export function stepSingleAgentIdleRoam<TId extends string>(
  agent: WorkerLocomotionAgent<TId>,
  allAgents: Array<WorkerLocomotionAgent<TId>>,
  agentIdx: number,
  dt: number,
  seedCounter: { value: number },
  space: LocomotionSpaceConfig = FLOOR1_SPACE
): void {
  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  agent.arrivedAtDesk = false;
  agent.seatedBlend = Math.max(0, agent.seatedBlend - clampedDt * 4.5);

  if (agent.seatedBlend > 0.25) {
    agent.vx = 0;
    agent.vz = 0;
    return;
  }

  if (agent.pauseTimer > 0) {
    agent.pauseTimer = Math.max(0, agent.pauseTimer - clampedDt);
    agent.vx *= 0.8;
    agent.vz *= 0.8;
    agent.idleLookYawOffset = Math.sin(agent.pauseTimer * 2.1 + agentIdx * 1.4) * 0.42;
    return;
  }
  agent.idleLookYawOffset = lerpAngle(agent.idleLookYawOffset, 0, 1 - Math.exp(-8 * clampedDt));

  const dx = agent.roamTargetX - agent.x;
  const dz = agent.roamTargetZ - agent.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.28) {
    seedCounter.value += 1;
    const nextWp = pickNextWaypoint(seedCounter.value + agentIdx * 5, space.waypoints);
    agent.roamTargetX = nextWp.x;
    agent.roamTargetZ = nextWp.z;
    agent.pauseTimer = 1.0 + ((seedCounter.value % 4) * 0.45);
    agent.vx = 0;
    agent.vz = 0;
    return;
  }

  const roamSpeed = 0.95;
  let dirX = dx / dist;
  let dirZ = dz / dist;

  for (let j = 0; j < allAgents.length; j++) {
    if (agentIdx === j) continue;
    const other = allAgents[j];
    const sx = agent.x - other.x;
    const sz = agent.z - other.z;
    const sDist = Math.hypot(sx, sz);
    if (sDist > 0.001 && sDist < 0.9) {
      const push = ((0.9 - sDist) / 0.9) * 1.35;
      dirX += (sx / sDist) * push;
      dirZ += (sz / sDist) * push;
    }
  }

  const probeX = agent.x + dirX * 0.5;
  const probeZ = agent.z + dirZ * 0.5;
  if (isPointBlocked(probeX, probeZ, undefined, space)) {
    const cosA = Math.cos(1.1);
    const sinA = Math.sin(1.1);
    const rotX = dirX * cosA - dirZ * sinA;
    const rotZ = dirX * sinA + dirZ * cosA;
    dirX = rotX;
    dirZ = rotZ;

    if (isPointBlocked(agent.x + dirX * 0.42, agent.z + dirZ * 0.42, undefined, space)) {
      seedCounter.value += 1;
      const wp = pickNextWaypoint(seedCounter.value + agentIdx * 3, space.waypoints);
      agent.roamTargetX = wp.x;
      agent.roamTargetZ = wp.z;
    }
  }

  const norm = Math.hypot(dirX, dirZ) || 1;
  agent.vx = (dirX / norm) * roamSpeed;
  agent.vz = (dirZ / norm) * roamSpeed;

  const ownDeskId = `desk_${agent.id}`;
  const distToSeat = Math.hypot(agent.seatX - agent.x, agent.seatZ - agent.z);
  const leavingOwnDesk = distToSeat < 0.8;
  const resolved = resolveObstacleCollision(
    agent.x + agent.vx * clampedDt,
    agent.z + agent.vz * clampedDt,
    leavingOwnDesk ? ownDeskId : undefined,
    space
  );
  agent.x = resolved.x;
  agent.z = resolved.z;
  agent.walkCycle += clampedDt * 6.2;

  const targetYaw = Math.atan2(agent.vx, agent.vz);
  agent.yaw = lerpAngle(agent.yaw, targetYaw, 1 - Math.exp(-7 * clampedDt));
}

export function stepSingleAgentAtDesk<TId extends string>(
  agent: WorkerLocomotionAgent<TId>,
  dt: number
): void {
  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  agent.x = agent.seatX;
  agent.z = agent.seatZ;
  agent.vx = 0;
  agent.vz = 0;
  agent.idleLookYawOffset = lerpAngle(agent.idleLookYawOffset, 0, 1 - Math.exp(-8 * clampedDt));
  agent.yaw = lerpAngle(agent.yaw, agent.deskFacingYaw, 1 - Math.exp(-10 * clampedDt));
  agent.seatedBlend = Math.min(1, agent.seatedBlend + clampedDt * 5.0);
  agent.arrivedAtDesk = true;
}

export function stepAgentDeliverToTable<TId extends string>(
  agent: WorkerLocomotionAgent<TId>,
  allAgents: Array<WorkerLocomotionAgent<TId>>,
  agentIdx: number,
  dt: number,
  space: LocomotionSpaceConfig = FLOOR1_SPACE
): boolean {
  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  agent.seatedBlend = Math.max(0, agent.seatedBlend - clampedDt * 5.5);
  agent.idleLookYawOffset = lerpAngle(agent.idleLookYawOffset, 0, 1 - Math.exp(-8 * clampedDt));

  if (agent.seatedBlend > 0.25) {
    agent.vx = 0;
    agent.vz = 0;
    return false;
  }

  const distToDrop = Math.hypot(agent.dropOffX - agent.x, agent.dropOffZ - agent.z);
  if (distToDrop < 0.14) {
    agent.x = agent.dropOffX;
    agent.z = agent.dropOffZ;
    agent.vx = 0;
    agent.vz = 0;
    agent.yaw = lerpAngle(agent.yaw, agent.dropOffYaw, 1 - Math.exp(-12 * clampedDt));
    return true;
  }

  const deliverSpeed = 2.05;
  const distToSeat = Math.hypot(agent.seatX - agent.x, agent.seatZ - agent.z);
  const distToEntry = Math.hypot(agent.seatEntryX - agent.x, agent.seatEntryZ - agent.z);
  const leavingOwnDesk = distToSeat < 0.78;
  const mustClearSeatFirst = distToSeat < 0.52 && distToEntry > 0.12;
  const goalX = mustClearSeatFirst ? agent.seatEntryX : agent.dropOffX;
  const goalZ = mustClearSeatFirst ? agent.seatEntryZ : agent.dropOffZ;

  let dirX = goalX - agent.x;
  let dirZ = goalZ - agent.z;
  const gDist = Math.hypot(dirX, dirZ) || 1;
  dirX /= gDist;
  dirZ /= gDist;

  const nearDropOff = distToDrop < 0.58;
  const peerWeight = nearDropOff ? 0.25 : 0.9;
  for (let j = 0; j < allAgents.length; j++) {
    if (agentIdx === j) continue;
    const other = allAgents[j];
    const sx = agent.x - other.x;
    const sz = agent.z - other.z;
    const sDist = Math.hypot(sx, sz);
    if (sDist > 0.001 && sDist < 0.7) {
      const push = ((0.7 - sDist) / 0.7) * peerWeight;
      dirX += (sx / sDist) * push;
      dirZ += (sz / sDist) * push;
    }
  }

  const ownDeskId = `desk_${agent.id}`;
  const ignoreId = leavingOwnDesk ? ownDeskId : undefined;
  if (!nearDropOff && isPointBlocked(agent.x + dirX * 0.4, agent.z + dirZ * 0.4, ignoreId, space)) {
    const cosA = Math.cos(0.95);
    const sinA = Math.sin(0.95);
    const rotX = dirX * cosA - dirZ * sinA;
    const rotZ = dirX * sinA + dirZ * cosA;
    dirX = rotX;
    dirZ = rotZ;
  }

  const norm = Math.hypot(dirX, dirZ) || 1;
  agent.vx = (dirX / norm) * deliverSpeed;
  agent.vz = (dirZ / norm) * deliverSpeed;

  const resolved = resolveObstacleCollision(
    agent.x + agent.vx * clampedDt,
    agent.z + agent.vz * clampedDt,
    ignoreId,
    space
  );
  agent.x = resolved.x;
  agent.z = resolved.z;
  agent.walkCycle += clampedDt * 10.5;

  const targetYaw = Math.atan2(agent.vx, agent.vz);
  agent.yaw = lerpAngle(agent.yaw, targetYaw, 1 - Math.exp(-10 * clampedDt));
  return false;
}

export function stepWorkerLocomotion<TId extends string>(
  agents: Array<WorkerLocomotionAgent<TId>>,
  mode: 'IDLE_ROAM' | 'RUSH_TO_DESK' | 'AT_DESK',
  dt: number,
  seedCounter: { value: number },
  space: LocomotionSpaceConfig = FLOOR1_SPACE
): { allArrivedAtDesk: boolean } {
  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  let allArrivedAtDesk = true;

  for (let i = 0; i < agents.length; i++) {
    const agent = agents[i];

    if (mode === 'AT_DESK') {
      stepSingleAgentAtDesk(agent, clampedDt);
      continue;
    }

    if (mode === 'IDLE_ROAM') {
      stepSingleAgentIdleRoam(agent, agents, i, clampedDt, seedCounter, space);
      allArrivedAtDesk = false;
      continue;
    }

    // mode === 'RUSH_TO_DESK'
    if (agent.arrivedAtDesk) {
      stepSingleAgentAtDesk(agent, clampedDt);
      continue;
    }

    allArrivedAtDesk = false;
    const distToEntry = Math.hypot(agent.seatEntryX - agent.x, agent.seatEntryZ - agent.z);
    const distToSeat = Math.hypot(agent.seatX - agent.x, agent.seatZ - agent.z);
    const approachingOwnSeat = distToEntry < 0.72 || distToSeat < 0.92;

    const goalX = approachingOwnSeat ? agent.seatX : agent.seatEntryX;
    const goalZ = approachingOwnSeat ? agent.seatZ : agent.seatEntryZ;
    const gx = goalX - agent.x;
    const gz = goalZ - agent.z;
    const gDist = Math.hypot(gx, gz);

    if (approachingOwnSeat && distToSeat < 0.12) {
      agent.x = agent.seatX;
      agent.z = agent.seatZ;
      agent.vx = 0;
      agent.vz = 0;
      agent.arrivedAtDesk = true;
      continue;
    }

    const rushSpeed = 2.45;
    let dirX = gDist > 0.001 ? gx / gDist : 0;
    let dirZ = gDist > 0.001 ? gz / gDist : 0;

    for (let j = 0; j < agents.length; j++) {
      if (i === j || agents[j].arrivedAtDesk) continue;
      const other = agents[j];
      const sx = agent.x - other.x;
      const sz = agent.z - other.z;
      const sDist = Math.hypot(sx, sz);
      if (sDist > 0.001 && sDist < 0.75) {
        const push = ((0.75 - sDist) / 0.75) * 1.1;
        dirX += (sx / sDist) * push;
        dirZ += (sz / sDist) * push;
      }
    }

    const ownDeskId = `desk_${agent.id}`;
    const ignoreId = approachingOwnSeat ? ownDeskId : undefined;
    if (isPointBlocked(agent.x + dirX * 0.45, agent.z + dirZ * 0.45, ignoreId, space)) {
      const cosA = Math.cos(1.0);
      const sinA = Math.sin(1.0);
      const rotX = dirX * cosA - dirZ * sinA;
      const rotZ = dirX * sinA + dirZ * cosA;
      dirX = rotX;
      dirZ = rotZ;
    }

    const norm = Math.hypot(dirX, dirZ) || 1;
    agent.vx = (dirX / norm) * rushSpeed;
    agent.vz = (dirZ / norm) * rushSpeed;

    const nextX = agent.x + agent.vx * clampedDt;
    const nextZ = agent.z + agent.vz * clampedDt;
    const resolved = approachingOwnSeat
      ? { x: nextX, z: nextZ }
      : resolveObstacleCollision(nextX, nextZ, ignoreId, space);

    agent.x = resolved.x;
    agent.z = resolved.z;
    agent.walkCycle += clampedDt * 12.5;

    const targetYaw = Math.atan2(agent.vx, agent.vz);
    agent.yaw = lerpAngle(agent.yaw, targetYaw, 1 - Math.exp(-12 * clampedDt));
  }

  return { allArrivedAtDesk };
}
