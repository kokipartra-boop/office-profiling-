import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialAgents,
  isPointBlocked,
  ROOM_BOUNDS,
  stepWorkerLocomotion
} from './workerLocomotion';

const DESK_SPECS = [
  { id: 'parser' as const, seatX: -3.39, seatZ: 1.54, seatEntryX: -3.2, seatEntryZ: 2.1, deskFacingYaw: -2.82 },
  { id: 'quality' as const, seatX: -1.15, seatZ: -0.73, seatEntryX: -1.1, seatEntryZ: 0.1, deskFacingYaw: -3.04 },
  { id: 'stats' as const, seatX: 1.25, seatZ: -0.73, seatEntryX: 1.2, seatEntryZ: 0.1, deskFacingYaw: 3.04 },
  { id: 'summary' as const, seatX: 3.39, seatZ: 1.54, seatEntryX: 3.2, seatEntryZ: 2.1, deskFacingYaw: 2.82 }
];

test('IDLE_ROAM keeps all workers inside room boundaries and out of desk/shelf obstacles', () => {
  const agents = createInitialAgents(DESK_SPECS);
  const seed = { value: 1 };

  for (let step = 0; step < 300; step++) {
    const res = stepWorkerLocomotion(agents, 'IDLE_ROAM', 0.05, seed);
    assert.equal(res.allArrivedAtDesk, false);
    for (const a of agents) {
      assert.ok(a.x >= ROOM_BOUNDS.minX && a.x <= ROOM_BOUNDS.maxX);
      assert.ok(a.z >= ROOM_BOUNDS.minZ && a.z <= ROOM_BOUNDS.maxZ);
      assert.equal(isPointBlocked(a.x, a.z), false, `Worker ${a.id} entered obstacle at (${a.x}, ${a.z})`);
    }
  }
});

test('RUSH_TO_DESK guides all 4 workers cleanly to their assigned desk seats', () => {
  const agents = createInitialAgents(DESK_SPECS);
  const seed = { value: 1 };

  // Roam first
  for (let step = 0; step < 60; step++) {
    stepWorkerLocomotion(agents, 'IDLE_ROAM', 0.05, seed);
  }

  // Trigger RUSH_TO_DESK
  let arrived = false;
  for (let step = 0; step < 240; step++) {
    const res = stepWorkerLocomotion(agents, 'RUSH_TO_DESK', 0.05, seed);
    if (res.allArrivedAtDesk) {
      arrived = true;
      break;
    }
  }

  assert.equal(arrived, true, 'All 4 workers must arrive at their desks within 12s');
  for (let i = 0; i < agents.length; i++) {
    assert.ok(Math.hypot(agents[i].x - DESK_SPECS[i].seatX, agents[i].z - DESK_SPECS[i].seatZ) < 0.01);
  }
});

test('IDLE_ROAM pauses produce natural head-look variation before resuming walk', () => {
  const agents = createInitialAgents(DESK_SPECS);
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
