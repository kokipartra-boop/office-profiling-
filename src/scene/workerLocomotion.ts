import { WorkerId } from '../utils/csvProfiler';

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

export interface WorkerLocomotionAgent {
  id: WorkerId;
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
}

export const ROOM_BOUNDS = {
  minX: -4.45,
  maxX: 4.55,
  minZ: -2.85,
  maxZ: 3.35
};

// Axis-aligned bounding boxes (including character radius padding) for desks, chairs, shelves, plants, lamp
export const OFFICE_OBSTACLES: RectObstacle[] = [
  // 4 Workstations (desk + monitor + swivel chair footprint)
  { id: 'desk_parser', minX: -4.55, maxX: -2.55, minZ: 0.15, maxZ: 1.85 },
  { id: 'desk_quality', minX: -2.15, maxX: -0.25, minZ: -2.05, maxZ: -0.35 },
  { id: 'desk_stats', minX: 0.35, maxX: 2.25, minZ: -2.05, maxZ: -0.35 },
  { id: 'desk_summary', minX: 2.55, maxX: 4.55, minZ: 0.15, maxZ: 1.85 },
  // Rear conduit bridge between Quality & Stats so roaming workers never walk under pipe
  { id: 'conduit_bridge', minX: -0.4, maxX: 0.5, minZ: -2.15, maxZ: -1.45 },
  // 2 Archive Shelves along back wall
  { id: 'shelf_left', minX: -4.45, maxX: -2.45, minZ: -4.2, maxZ: -3.15 },
  { id: 'shelf_right', minX: 2.45, maxX: 4.45, minZ: -4.2, maxZ: -3.15 },
  // Plants & Lamp
  { id: 'plant_back_left', minX: -5.4, maxX: -4.25, minZ: -4.0, maxZ: -2.85 },
  { id: 'plant_front_right', minX: 4.3, maxX: 5.4, minZ: 2.4, maxZ: 3.5 },
  { id: 'plant_front_left', minX: -5.45, maxX: -4.4, minZ: 2.35, maxZ: 3.4 },
  { id: 'lamp_back_right', minX: 4.35, maxX: 5.4, minZ: -4.0, maxZ: -2.95 }
];

// Curated open floor waypoints guaranteed outside obstacles for natural cozy roaming
const ROAM_WAYPOINTS: Vec2[] = [
  { x: -1.9, z: 2.35 },
  { x: -0.4, z: 2.55 },
  { x: 1.15, z: 2.35 },
  { x: 2.05, z: 1.1 },
  { x: -2.0, z: 0.8 },
  { x: -0.1, z: 0.55 },
  { x: 0.9, z: 0.45 },
  { x: -1.1, z: 1.45 },
  { x: 1.35, z: 1.55 },
  { x: -3.2, z: 2.55 },
  { x: 3.1, z: 2.45 },
  { x: 0.05, z: -0.15 }
];

export function isPointBlocked(x: number, z: number, ignoreDeskId?: string): boolean {
  if (
    x < ROOM_BOUNDS.minX ||
    x > ROOM_BOUNDS.maxX ||
    z < ROOM_BOUNDS.minZ ||
    z > ROOM_BOUNDS.maxZ
  ) {
    return true;
  }
  for (const obs of OFFICE_OBSTACLES) {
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
  ignoreDeskId?: string
): Vec2 {
  let rx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, x));
  let rz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, z));

  for (const obs of OFFICE_OBSTACLES) {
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

  rx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, rx));
  rz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, rz));
  return { x: rx, z: rz };
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + diff * alpha);
}

function pickNextWaypoint(seedIndex: number): Vec2 {
  return ROAM_WAYPOINTS[((seedIndex % ROAM_WAYPOINTS.length) + ROAM_WAYPOINTS.length) % ROAM_WAYPOINTS.length];
}

export function createInitialAgents(
  deskConfigs: Array<{
    id: WorkerId;
    seatX: number;
    seatZ: number;
    seatEntryX: number;
    seatEntryZ: number;
    deskFacingYaw: number;
  }>
): WorkerLocomotionAgent[] {
  const initialPositions: Vec2[] = [
    { x: -2.05, z: 2.3 },
    { x: -0.55, z: 0.75 },
    { x: 1.05, z: 0.9 },
    { x: 2.25, z: 2.25 }
  ];

  return deskConfigs.map((cfg, i) => {
    const start = initialPositions[i % initialPositions.length];
    const target = pickNextWaypoint(i * 3 + 2);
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
      pauseTimer: i % 2 === 0 ? 0.6 : 0,
      idleLookYawOffset: 0,
      arrivedAtDesk: false,
      seatEntryX: cfg.seatEntryX,
      seatEntryZ: cfg.seatEntryZ,
      seatX: cfg.seatX,
      seatZ: cfg.seatZ,
      deskFacingYaw: cfg.deskFacingYaw
    };
  });
}

export function stepWorkerLocomotion(
  agents: WorkerLocomotionAgent[],
  mode: 'IDLE_ROAM' | 'RUSH_TO_DESK' | 'AT_DESK',
  dt: number,
  seedCounter: { value: number }
): { allArrivedAtDesk: boolean } {
  const clampedDt = Math.min(0.08, Math.max(0.001, dt));
  let allArrivedAtDesk = true;

  for (let i = 0; i < agents.length; i++) {
    const agent = agents[i];

    if (mode === 'AT_DESK') {
      agent.x = agent.seatX;
      agent.z = agent.seatZ;
      agent.vx = 0;
      agent.vz = 0;
      agent.yaw = lerpAngle(agent.yaw, agent.deskFacingYaw, 1 - Math.exp(-10 * clampedDt));
      agent.seatedBlend = Math.min(1, agent.seatedBlend + clampedDt * 5.0);
      agent.arrivedAtDesk = true;
      continue;
    }

    if (mode === 'IDLE_ROAM') {
      agent.arrivedAtDesk = false;
      agent.seatedBlend = Math.max(0, agent.seatedBlend - clampedDt * 4.5);

      // Stand up cleanly before walking away if previously seated
      if (agent.seatedBlend > 0.25) {
        agent.vx = 0;
        agent.vz = 0;
        continue;
      }

      if (agent.pauseTimer > 0) {
        agent.pauseTimer = Math.max(0, agent.pauseTimer - clampedDt);
        agent.vx *= 0.8;
        agent.vz *= 0.8;
        // Gently look left/right or turn slightly while standing idle
        agent.idleLookYawOffset = Math.sin(agent.pauseTimer * 2.1 + i * 1.4) * 0.42;
        allArrivedAtDesk = false;
        continue;
      }
      agent.idleLookYawOffset = lerpAngle(agent.idleLookYawOffset, 0, 1 - Math.exp(-8 * clampedDt));

      const dx = agent.roamTargetX - agent.x;
      const dz = agent.roamTargetZ - agent.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.28) {
        seedCounter.value += 1;
        const nextWp = pickNextWaypoint(seedCounter.value + i * 5);
        agent.roamTargetX = nextWp.x;
        agent.roamTargetZ = nextWp.z;
        agent.pauseTimer = 1.1 + ((seedCounter.value % 4) * 0.5);
        agent.vx = 0;
        agent.vz = 0;
        allArrivedAtDesk = false;
        continue;
      }

      const roamSpeed = 0.95;
      let dirX = dx / dist;
      let dirZ = dz / dist;

      // Worker-to-worker soft separation force
      for (let j = 0; j < agents.length; j++) {
        if (i === j) continue;
        const other = agents[j];
        const sx = agent.x - other.x;
        const sz = agent.z - other.z;
        const sDist = Math.hypot(sx, sz);
        if (sDist > 0.001 && sDist < 0.95) {
          const push = ((0.95 - sDist) / 0.95) * 1.35;
          dirX += (sx / sDist) * push;
          dirZ += (sz / sDist) * push;
        }
      }

      // Look-ahead obstacle avoidance tangent nudge
      const probeX = agent.x + dirX * 0.55;
      const probeZ = agent.z + dirZ * 0.55;
      if (isPointBlocked(probeX, probeZ)) {
        // Rotate steering vector 65 deg to glide around obstacle
        const cosA = Math.cos(1.1);
        const sinA = Math.sin(1.1);
        const rotX = dirX * cosA - dirZ * sinA;
        const rotZ = dirX * sinA + dirZ * cosA;
        dirX = rotX;
        dirZ = rotZ;

        // If still blocked ahead, pick a fresh open waypoint
        if (isPointBlocked(agent.x + dirX * 0.45, agent.z + dirZ * 0.45)) {
          seedCounter.value += 1;
          const wp = pickNextWaypoint(seedCounter.value + i * 3);
          agent.roamTargetX = wp.x;
          agent.roamTargetZ = wp.z;
        }
      }

      const norm = Math.hypot(dirX, dirZ) || 1;
      agent.vx = (dirX / norm) * roamSpeed;
      agent.vz = (dirZ / norm) * roamSpeed;

      const resolved = resolveObstacleCollision(
        agent.x + agent.vx * clampedDt,
        agent.z + agent.vz * clampedDt
      );
      agent.x = resolved.x;
      agent.z = resolved.z;
      agent.walkCycle += clampedDt * 6.2;

      const targetYaw = Math.atan2(agent.vx, agent.vz);
      agent.yaw = lerpAngle(agent.yaw, targetYaw, 1 - Math.exp(-7 * clampedDt));
      allArrivedAtDesk = false;
      continue;
    }

    // mode === 'RUSH_TO_DESK'
    if (agent.arrivedAtDesk) {
      agent.x = agent.seatX;
      agent.z = agent.seatZ;
      agent.vx = 0;
      agent.vz = 0;
      agent.yaw = lerpAngle(agent.yaw, agent.deskFacingYaw, 1 - Math.exp(-10 * clampedDt));
      agent.seatedBlend = Math.min(1, agent.seatedBlend + clampedDt * 5.0);
      continue;
    }

    allArrivedAtDesk = false;
    const distToEntry = Math.hypot(agent.seatEntryX - agent.x, agent.seatEntryZ - agent.z);
    const distToSeat = Math.hypot(agent.seatX - agent.x, agent.seatZ - agent.z);
    const approachingOwnSeat = distToEntry < 0.75 || distToSeat < 0.95;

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

    // Gentle separation from other rushing workers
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
    if (isPointBlocked(agent.x + dirX * 0.45, agent.z + dirZ * 0.45, ignoreId)) {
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
      : resolveObstacleCollision(nextX, nextZ, ignoreId);

    agent.x = resolved.x;
    agent.z = resolved.z;
    agent.walkCycle += clampedDt * 12.5;

    const targetYaw = Math.atan2(agent.vx, agent.vz);
    agent.yaw = lerpAngle(agent.yaw, targetYaw, 1 - Math.exp(-12 * clampedDt));
  }

  return { allArrivedAtDesk };
}
