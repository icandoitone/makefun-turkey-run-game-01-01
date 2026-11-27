// Turkey Trot — the world: the turkey, the farmer who chases it, the farmyard,
// the barn and the kitchen it runs through, and everything it must dodge.
// One fixed step (1/60 s) advances the whole run; the renderer only paints.

import {
  ESCAPE_DISTANCE,
  FARMER,
  GRAVITY,
  GROUND_Y,
  SCORE,
  SPAWN,
  STEP,
  TURKEY,
  ZONES,
} from './config.js';

export const EVENT_CORN = 'corn';
export const EVENT_GOLDEN = 'golden';
export const EVENT_STUMBLE = 'stumble';
export const EVENT_NEAR_MISS = 'near-miss';
export const EVENT_SPOTTED = 'spotted';
export const EVENT_HIDDEN = 'hidden';
export const EVENT_CAUGHT = 'caught';
export const EVENT_ESCAPED = 'escaped';
export const EVENT_ZONE = 'zone';
export const EVENT_DASH = 'dash';

/** Pixels on screen for one metre of road. */
export const PX_PER_METRE = 55;

const OBSTACLE_KINDS = {
  fence: { width: 46, height: 74, hide: false, zone: 0 },
  mud: { width: 120, height: 18, hide: false, zone: 0 },
  haybale: { width: 72, height: 96, hide: true, zone: 0 },
  crate: { width: 76, height: 82, hide: true, zone: 1 },
  oven: { width: 80, height: 88, hide: false, zone: 2 },
  knife: { width: 40, height: 150, hide: false, zone: 2 },
};

function zoneIndexFor(distance) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (distance < ZONES[i].until) return i;
  }
  return ZONES.length - 1;
}

/** A fresh run: the turkey at the farmhouse door, the farmer already on its tail. */
export function createWorld(random) {
  return {
    random,
    time: 0,
    distance: 0,
    score: 0,
    best: 0,
    feathers: TURKEY.feathers,
    stamina: TURKEY.staminaMax,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    slowTime: 0,
    turkey: {
      x: TURKEY.x,
      y: 0,
      vy: 0,
      ducking: false,
      hidden: false,
      hidingSpot: null,
      grounded: true,
      runCycle: 0,
    },
    farmer: {
      gap: FARMER.startGap,
      state: 'chase',
      suspicion: 0,
      lostTimer: 0,
      burst: 0,
      stride: 0,
      shouting: 0,
    },
    zoneIndex: 0,
    zoneBanner: 0,
    obstacles: [],
    pickups: [],
    nextSpawnAt: SPAWN.firstObstacleAt,
    nextCornAt: 12,
    over: false,
    escaped: false,
    caughtReason: '',
    flash: 0,
    shake: 0,
    events: [],
  };
}

function pushEvent(state, type, data = null) {
  state.events.push({ type, data });
}

function spawnObstacle(state) {
  const zone = zoneIndexFor(state.distance);
  const random = state.random;
  const kinds = Object.keys(OBSTACLE_KINDS).filter((kind) => {
    const def = OBSTACLE_KINDS[kind];
    if (kind === 'knife' || kind === 'oven') return zone === 2;
    if (kind === 'crate') return zone >= 1;
    if (kind === 'mud') return zone === 0;
    return def.zone <= zone;
  });
  const kind = random.pick(kinds);
  const def = OBSTACLE_KINDS[kind];
  const at = state.nextSpawnAt;
  state.obstacles.push({
    kind,
    at,
    width: def.width,
    height: def.height,
    hide: def.hide,
    passed: false,
    hit: false,
    swing: random.range(0, Math.PI * 2),
    swingSpeed: random.range(1.6, 2.4),
  });
  // Corn arcs over jumpable obstacles, and a trail on open road.
  if (kind !== 'mud' && random.chance(0.7)) {
    const count = random.integer(3, 5);
    for (let i = 0; i < count; i += 1) {
      state.pickups.push({
        at: at - 0.9 + i * 0.55,
        y: kind === 'oven' ? 150 : 96,
        golden: false,
        taken: false,
      });
    }
  }
  // Later zones pack the hazards tighter — but the gap always stays positive,
  // or the spawner would loop forever chasing a distance it can never reach.
  const gap = Math.max(7, random.range(SPAWN.minGap, SPAWN.maxGap) - zone * 4);
  state.nextSpawnAt = at + gap;
}

function spawnCornTrail(state) {
  const random = state.random;
  const count = random.integer(3, 6);
  for (let i = 0; i < count; i += 1) {
    state.pickups.push({
      at: state.nextCornAt + i * 0.55,
      y: random.chance(0.35) ? 130 : 30,
      golden: random.chance(SPAWN.goldenChance),
      taken: false,
    });
  }
  state.nextCornAt += random.range(26, 48);
}

/** Screen x of a thing sitting at a road distance. */
export function screenXOf(state, at) {
  return state.turkey.x + (at - state.distance) * PX_PER_METRE;
}

function turkeySpeed(state) {
  const turkey = state.turkey;
  if (turkey.hidden) return 0;
  if (state.slowTime > 0) return 4.0;
  if (state.dashTime > 0) return TURKEY.dashSpeed;
  return TURKEY.runSpeed;
}

function farmerSpeed(state) {
  const farmer = state.farmer;
  const zoneBonus = state.zoneIndex * 0.3;
  const burstBonus = farmer.burst > 0 ? 2.2 : 0;
  // Rubber-banding: when the turkey pulls far ahead, the farmer finds a
  // second wind, so the chase stays on screen and stays tense.
  const rubberBonus = farmer.gap > 240 ? Math.min(1.8, (farmer.gap - 240) / 60) : 0;
  if (farmer.state === 'search') return FARMER.searchSpeed;
  if (farmer.state === 'lost') return 0;
  return FARMER.baseSpeed + zoneBonus + burstBonus + rubberBonus + FARMER.chaseBonus * (state.slowTime > 0 ? 1 : 0);
}

function stepTurkey(state, controls, dt) {
  const turkey = state.turkey;
  turkey.ducking = controls.duckHeld && turkey.grounded && !turkey.hidden;

  if (controls.dashPressed && state.dashCooldown <= 0 && state.stamina >= 30 && !turkey.hidden) {
    state.dashTime = TURKEY.dashSeconds;
    state.dashCooldown = TURKEY.dashCooldown;
    state.stamina -= 30;
    pushEvent(state, EVENT_DASH);
  }

  // Nudge forward or back along the road.
  if (controls.leftHeld) turkey.x = Math.max(170, turkey.x - 260 * dt);
  if (controls.rightHeld) turkey.x = Math.min(560, turkey.x + 260 * dt);

  if (controls.jumpPressed && turkey.grounded && !turkey.hidden) {
    turkey.vy = TURKEY.jumpVelocity;
    turkey.grounded = false;
    turkey.ducking = false;
  }
  if (!turkey.grounded) {
    // y is the turkey's height above the ground, in pixels: positive is up.
    turkey.vy -= GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y <= 0) {
      turkey.y = 0;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
  turkey.runCycle += dt * (turkey.grounded ? 11 : 4);
}

function stepFarmer(state, dt) {
  const farmer = state.farmer;
  const turkey = state.turkey;
  const speedPx = farmerSpeed(state) * PX_PER_METRE;
  const turkeyPx = turkeySpeed(state) * PX_PER_METRE;
  farmer.gap += (turkeyPx - speedPx) * dt;
  farmer.stride += dt * (farmer.state === 'chase' ? 11 : 6);
  if (farmer.burst > 0) farmer.burst -= dt;
  if (farmer.shouting > 0) farmer.shouting -= dt;

  if (farmer.state === 'chase' && turkey.hidden && farmer.gap < 150) {
    farmer.state = 'search';
    farmer.suspicion = 10;
    pushEvent(state, EVENT_SPOTTED);
  }

  if (farmer.state === 'search') {
    if (turkey.hidden) {
      // He creeps up on the hiding spot, sniffing the air.
      if (farmer.gap < 150) farmer.suspicion += 26 * dt;
      else farmer.suspicion += 6 * dt;
      if (farmer.suspicion >= FARMER.suspicionMax) {
        state.over = true;
        state.caughtReason = 'found hiding in the hay';
        pushEvent(state, EVENT_CAUGHT);
        return;
      }
      // He walks past the spot without looking behind it: the trail goes cold.
      const spot = turkey.hidingSpot;
      if (spot && screenXOf(state, spot.at) + spot.width < state.turkey.x - farmer.gap - 60) {
        farmer.state = 'lost';
        farmer.lostTimer = 1.4;
        farmer.suspicion = 0;
        turkey.hidden = false;
        turkey.hidingSpot = null;
      }
    } else {
      farmer.state = 'chase';
      farmer.suspicion = 0;
    }
  }

  if (farmer.state === 'lost') {
    farmer.lostTimer -= dt;
    if (farmer.lostTimer <= 0) {
      // He spots the turkey down the road again and sprints to close the gap.
      farmer.state = 'chase';
      farmer.burst = 1.6;
    }
  }

  // He cannot catch a turkey he cannot see: while the bird hides and he is
  // still searching, he walks on past instead of grabbing it.
  const hiddenFromSearch = turkey.hidden && farmer.state === 'search';
  if (farmer.gap <= FARMER.catchGap && !hiddenFromSearch) {
    state.over = true;
    state.caughtReason = 'caught by the farmer';
    pushEvent(state, EVENT_CAUGHT);
  }
}

function stepObstacles(state, dt) {
  const turkey = state.turkey;
  const turkeyLeft = turkey.x - TURKEY.width / 2;
  const turkeyRight = turkey.x + TURKEY.width / 2;
  const turkeyTop = GROUND_Y - turkey.y - TURKEY.height * (turkey.ducking ? 0.55 : 1);
  const turkeyBottom = GROUND_Y - turkey.y;

  for (const obstacle of state.obstacles) {
    const x = screenXOf(state, obstacle.at);
    const left = x;
    const right = x + obstacle.width;
    const top = GROUND_Y - obstacle.height;
    const overlapsX = turkeyRight > left + 6 && turkeyLeft < right - 6;

    if (obstacle.kind === 'knife') {
      // The blade swings down on its own rhythm; only a down blade hurts.
      const phase = Math.sin(state.time * obstacle.swingSpeed + obstacle.swing);
      obstacle.bladeDown = phase > 0.25;
      if (overlapsX && obstacle.bladeDown && turkeyBottom > GROUND_Y - 120 && state.invulnerable <= 0) {
        hitTurkey(state, obstacle, 'sliced by the carving knife');
        continue;
      }
    } else if (obstacle.kind === 'mud') {
      if (overlapsX && turkey.grounded && state.invulnerable <= 0 && !obstacle.hit) {
        // Mud grabs the feet once per patch: no feather lost, but the farmer gains.
        state.slowTime = 0.9;
        obstacle.hit = true;
        pushEvent(state, EVENT_STUMBLE);
      }
    } else if (overlapsX && turkeyBottom > top + 10 && state.invulnerable <= 0 && !turkey.hidden) {
      if (obstacle.hide && turkey.ducking && turkey.grounded) {
        // Ducking behind a bale or crate: the farmer runs on past.
        turkey.hidden = true;
        turkey.hidingSpot = obstacle;
        pushEvent(state, EVENT_HIDDEN);
        continue;
      }
      hitTurkey(state, obstacle, obstacle.kind === 'oven' ? 'roasted by the oven' : `tripped on a ${obstacle.kind}`);
      continue;
    }

    if (!obstacle.passed && right < turkeyLeft) {
      obstacle.passed = true;
      if (!obstacle.hit && obstacle.kind !== 'mud') {
        // Cleared cleanly and close: a near miss pays extra.
        if (turkeyBottom < top + 60) {
          state.score += SCORE.nearMiss;
          pushEvent(state, EVENT_NEAR_MISS);
        }
      }
    }
  }

  state.obstacles = state.obstacles.filter((o) => screenXOf(state, o.at) + o.width > -120);
}

function hitTurkey(state, obstacle, reason) {
  obstacle.hit = true;
  state.feathers -= 1;
  state.invulnerable = 1.4;
  state.slowTime = 0.9;
  state.farmer.gap = Math.max(FARMER.catchGap + 8, state.farmer.gap - 55);
  state.flash = 0.35;
  state.shake = 0.4;
  pushEvent(state, EVENT_STUMBLE);
  if (state.feathers <= 0) {
    state.over = true;
    state.caughtReason = reason;
    pushEvent(state, EVENT_CAUGHT);
  }
}

function stepPickups(state) {
  const turkey = state.turkey;
  const turkeyLeft = turkey.x - TURKEY.width / 2;
  const turkeyRight = turkey.x + TURKEY.width / 2;
  const turkeyTop = GROUND_Y - turkey.y - TURKEY.height;
  const turkeyBottom = GROUND_Y - turkey.y;

  for (const pickup of state.pickups) {
    if (pickup.taken) continue;
    const x = screenXOf(state, pickup.at);
    const y = GROUND_Y - pickup.y;
    if (x > turkeyLeft - 24 && x < turkeyRight + 24 && y > turkeyTop - 24 && y < turkeyBottom + 24) {
      pickup.taken = true;
      state.score += pickup.golden ? SCORE.goldenCorn : SCORE.corn;
      pushEvent(state, pickup.golden ? EVENT_GOLDEN : EVENT_CORN);
    }
  }
  state.pickups = state.pickups.filter((p) => !p.taken && screenXOf(state, p.at) > -80);
}

/** Advance the run one fixed step. Returns the events that fired this step. */
export function stepWorld(state, controls, dt = STEP) {
  state.events = [];
  if (state.over) return state.events;
  state.time += dt;

  stepTurkey(state, controls, dt);
  if (state.dashTime > 0) state.dashTime -= dt;
  if (state.dashCooldown > 0) state.dashCooldown -= dt;
  if (state.invulnerable > 0) state.invulnerable -= dt;
  if (state.slowTime > 0) state.slowTime -= dt;
  if (state.flash > 0) state.flash -= dt;
  if (state.shake > 0) state.shake -= dt;
  state.stamina = Math.min(TURKEY.staminaMax, state.stamina + 9 * dt);

  const speed = turkeySpeed(state);
  const before = state.distance;
  state.distance += speed * dt;
  state.score += (state.distance - before) * SCORE.perMetre;
  if (state.turkey.hidden) state.score += SCORE.hideTick * dt;

  const zone = zoneIndexFor(state.distance);
  if (zone !== state.zoneIndex) {
    state.zoneIndex = zone;
    state.zoneBanner = 2.6;
    pushEvent(state, EVENT_ZONE, { zone });
  }
  if (state.zoneBanner > 0) state.zoneBanner -= dt;

  // Spawn what the road ahead needs. The caps are a safety net: a spawner
  // that could not keep up must never spin the frame forever.
  let spawns = 0;
  while (state.nextSpawnAt < state.distance + 26 && spawns < 40) {
    spawnObstacle(state);
    spawns += 1;
  }
  let trails = 0;
  while (state.nextCornAt < state.distance + 26 && trails < 40) {
    spawnCornTrail(state);
    trails += 1;
  }

  stepObstacles(state, dt);
  stepPickups(state);
  stepFarmer(state, dt);

  if (!state.over && state.distance >= ESCAPE_DISTANCE) {
    state.over = true;
    state.escaped = true;
    state.score += SCORE.escapeBonus;
    pushEvent(state, EVENT_ESCAPED);
  }
  return state.events;
}

/** The turkey's score, whole points. */
export function wholeScore(state) {
  return Math.floor(state.score);
}
