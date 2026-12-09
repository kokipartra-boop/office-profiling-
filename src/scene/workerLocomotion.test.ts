import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialAgents,
  createInitialFloor2Agents,
  FLOOR2_ROOM_BOUNDS,
  FLOOR2_SPACE,
  isPointBlocked,
  ROOM_BOUNDS,
  stepAgentDeliverToTable,
  stepWorkerLocomotion
} from './workerLocomotion';

const U_DESK_SPECS = [
  {
    id: 'parser' as const,
    seatX: -3.43,
    seatZ: 0.65,
    seatEntryX: -2.85,
    seatEntryZ: 0.65,
    deskFacingYaw: -Math.PI / 2,
    dropOffX: -1.46,
    dropOffZ: 0.85,
    dropOffYaw: Math.PI / 2
  },
  {
    id: 'quality' as const,
    seatX: -1.35,
    seatZ: -1.43,
    seatEntryX: -1.35,
    seatEntryZ: -0.85,
    deskFacingYaw: Math.PI,
    dropOffX: -0.45,
    dropOffZ: -0.08,
    dropOffYaw: 0
  },
  {
    id: 'stats' as const,
    seatX: 1.35,
    seatZ: -1.43,
    seatEntryX: 1.35,
    seatEntryZ: -0.85,
    deskFacingYaw: Math.PI,
    dropOffX: 0.45,
    dropOffZ: -0.08,
    dropOffYaw: 0
  },
  {
    id: 'summary' as const,
    seatX: 3.43,
    seatZ: 0.65,
    seatEntryX: 2.85,
    seatEntryZ: 0.65,
    deskFacingYaw: Math.PI / 2,
    dropOffX: 1.46,
    dropOffZ: 0.85,
    dropOffYaw: -Math.PI / 2
  }
];

const FLOOR2_DESK_SPECS = [
  {
    id: 'architect' as const,
    seatX: -3.13,
    seatZ: -0.35,
    seatEntryX: -2.55,
    seatEntryZ: -0.35,
    deskFacingYaw: -Math.PI / 2,
    dropOffX: -1.34,
    dropOffZ: 0.35,
    dropOffYaw: Math.PI / 2
  },
  {
    id: 'designer' as const,
    seatX: 0.0,
    seatZ: -1.63,
    seatEntryX: 0.0,
    seatEntryZ: -1.05,
    deskFacingYaw: Math.PI,
    dropOffX: 0.0,
    dropOffZ: -0.52,
    dropOffYaw: 0
  },
  {
    id: 'crafter' as const,
    seatX: 3.13,
    seatZ: -0.35,
    seatEntryX: 2.55,
    seatEntryZ: -0.35,
    deskFacingYaw: Math.PI / 2,
    dropOffX: 1.34,
    dropOffZ: 0.35,
    dropOffYaw: -Math.PI / 2
  }
];

test('IDLE_ROAM keeps all workers inside room boundaries and out of U-desks & center table', () => {
  const agents = createInitialAgents(U_DESK_SPECS);
  const seed = { value: 1 };

  for (let step = 0; step < 320; step++) {
    const res = stepWorkerLocomotion(agents, 'IDLE_ROAM', 0.05, seed);
    assert.equal(res.allArrivedAtDesk, false);
    for (const a of agents) {
      assert.ok(a.x >= ROOM_BOUNDS.minX && a.x <= ROOM_BOUNDS.maxX);
      assert.ok(a.z >= ROOM_BOUNDS.minZ && a.z <= ROOM_BOUNDS.maxZ);
      assert.equal(isPointBlocked(a.x, a.z), false, `Worker ${a.id} entered obstacle at (${a.x}, ${a.z})`);
    }
  }
});

test('RUSH_TO_DESK guides all 4 workers cleanly to their assigned U-formation desk seats', () => {
  const agents = createInitialAgents(U_DESK_SPECS);
  const seed = { value: 1 };

  for (let step = 0; step < 60; step++) {
    stepWorkerLocomotion(agents, 'IDLE_ROAM', 0.05, seed);
  }

  let arrived = false;
  for (let step = 0; step < 260; step++) {
    const res = stepWorkerLocomotion(agents, 'RUSH_TO_DESK', 0.05, seed);
    if (res.allArrivedAtDesk) {
      arrived = true;
      break;
    }
  }

  assert.equal(arrived, true, 'All 4 workers must arrive at their U-formation desks');
  for (let i = 0; i < agents.length; i++) {
    assert.ok(Math.hypot(agents[i].x - U_DESK_SPECS[i].seatX, agents[i].z - U_DESK_SPECS[i].seatZ) < 0.01);
  }
});

test('stepAgentDeliverToTable guides each seated worker cleanly to center table drop-off', () => {
  const agents = createInitialAgents(U_DESK_SPECS);
  const seed = { value: 1 };

  for (let step = 0; step < 30; step++) {
    stepWorkerLocomotion(agents, 'AT_DESK', 0.05, seed);
  }

  for (let i = 0; i < agents.length; i++) {
    let delivered = false;
    for (let step = 0; step < 200; step++) {
      if (stepAgentDeliverToTable(agents[i], agents, i, 0.05)) {
        delivered = true;
        break;
      }
    }
    assert.equal(delivered, true, `Worker ${agents[i].id} must reach center table drop-off`);
    assert.ok(
      Math.hypot(agents[i].x - U_DESK_SPECS[i].dropOffX, agents[i].z - U_DESK_SPECS[i].dropOffZ) < 0.2
    );
  }
});

test('IDLE_ROAM pauses produce natural head-look variation before resuming walk', () => {
  const agents = createInitialAgents(U_DESK_SPECS);
  const seed = { value: 1 };
  let sawLookVariation = false;
  for (let step = 0; step < 80; step++) {
    stepWorkerLocomotion(agents, 'IDLE_ROAM', 0.05, seed);
    if (agents.some((a) => a.pauseTimer > 0 && Math.abs(a.idleLookYawOffset) > 0.05)) {
      sawLookVariation = true;
    }
  }
  assert.equal(sawLookVariation, true);
});

test('Floor 2 Creative PPT Studio workers roam collision-free, rush to studio desks, and deliver to studio table', () => {
  const f2Agents = createInitialFloor2Agents(FLOOR2_DESK_SPECS);
  const seed = { value: 7 };

  for (let step = 0; step < 260; step++) {
    stepWorkerLocomotion(f2Agents, 'IDLE_ROAM', 0.05, seed, FLOOR2_SPACE);
    for (const a of f2Agents) {
      assert.ok(a.x >= FLOOR2_ROOM_BOUNDS.minX && a.x <= FLOOR2_ROOM_BOUNDS.maxX);
      assert.ok(a.z >= FLOOR2_ROOM_BOUNDS.minZ && a.z <= FLOOR2_ROOM_BOUNDS.maxZ);
      assert.equal(
        isPointBlocked(a.x, a.z, undefined, FLOOR2_SPACE),
        false,
        `Floor 2 worker ${a.id} entered obstacle at (${a.x}, ${a.z})`
      );
    }
  }

  let arrived = false;
  for (let step = 0; step < 260; step++) {
    const res = stepWorkerLocomotion(f2Agents, 'RUSH_TO_DESK', 0.05, seed, FLOOR2_SPACE);
    if (res.allArrivedAtDesk) {
      arrived = true;
      break;
    }
  }
  assert.equal(arrived, true, 'All 3 Floor 2 workers must reach their studio desks');

  for (let i = 0; i < f2Agents.length; i++) {
    let delivered = false;
    for (let step = 0; step < 200; step++) {
      if (stepAgentDeliverToTable(f2Agents[i], f2Agents, i, 0.05, FLOOR2_SPACE)) {
        delivered = true;
        break;
      }
    }
    assert.equal(delivered, true, `Floor 2 worker ${f2Agents[i].id} must reach studio table drop-off`);
  }
});
