// Turkey Trot — the screenshot scenes behind ?shot=start|play|kitchen|end.
// Each one plays the real rules forward from a fresh world for a fixed time,
// steered by a simple autopilot (jump the obstacle ahead, dash when the farmer
// closes in, hide when a bale is near and the farmer is close), so the frame is
// what a short game really looks like and the same seed always gives the same frame.

import { ESCAPE_DISTANCE, GRAVITY, GROUND_Y, STEP, TURKEY } from './config.js';
import { createWorld, screenXOf, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 14;
const END_LIMIT_SECONDS = 600;

/**
 * The leap's shape: with jump velocity V and gravity G, the turkey is above
 * `height` pixels from tA to tB after take-off. The pilot jumps at the latest
 * moment that still has it above the hazard when the hazard's far edge passes.
 */
function leapWindowAbove(height) {
  // y(t) = V t - (G/2) t^2, so y = height solves (G/2) t^2 - V t + height = 0.
  const discriminant = TURKEY.jumpVelocity * TURKEY.jumpVelocity - 2 * GRAVITY * height;
  if (discriminant <= 0) return null;
  const root = Math.sqrt(discriminant);
  return {
    from: (TURKEY.jumpVelocity - root) / GRAVITY,
    until: (TURKEY.jumpVelocity + root) / GRAVITY,
  };
}

/** Is the knife's blade down at `seconds` from now? */
function knifeDownAt(state, obstacle, seconds) {
  return Math.sin((state.time + seconds) * obstacle.swingSpeed + obstacle.swing) > 0.25;
}

/**
 * The nearest hazard ahead: when its near edge reaches the turkey (tLeft) and
 * when its far edge passes (tRight), and how high the turkey must be to clear
 * it (need). A knife only counts while its blade is down during the crossing.
 * Null when nothing is close.
 */
function nextHazard(state) {
  const turkey = state.turkey;
  let best = null;
  for (const obstacle of state.obstacles) {
    const leftX = turkey.x + (obstacle.at - state.distance) * 55;
    const rightX = leftX + obstacle.width;
    const tLeft = (leftX - (turkey.x + TURKEY.width / 2)) / (TURKEY.runSpeed * 55);
    const tRight = (rightX - (turkey.x - TURKEY.width / 2)) / (TURKEY.runSpeed * 55);
    if (tRight < 0 || tLeft > 1.2) continue;
    let need;
    if (obstacle.kind === 'knife') {
      const down = [tLeft, (tLeft + tRight) / 2, tRight].some((t) => knifeDownAt(state, obstacle, Math.max(0, t)));
      if (!down) continue;
      need = 120;
    } else {
      need = obstacle.height + 10;
    }
    if (best === null || tLeft < best.tLeft) best = { tLeft, tRight, need };
  }
  return best;
}

/** The autopilot's move for this step: jump, hide, dash or just run. */
function autopilotControls(state) {
  const turkey = state.turkey;
  const controls = { jumpPressed: false, duckHeld: false, dashPressed: false, leftHeld: false, rightHeld: false };

  // Hide when a bale or crate is right beside the turkey and the farmer is close.
  for (const obstacle of state.obstacles) {
    if (!obstacle.hide) continue;
    const x = screenXOf(state, obstacle.at);
    if (Math.abs(x - turkey.x) < 46 && turkey.grounded && state.farmer.gap < 150) {
      controls.duckHeld = true;
      return controls;
    }
  }
  if (turkey.hidden) {
    controls.duckHeld = true;
    return controls;
  }

  // Jump at the latest moment that clears the hazard: when its far edge will
  // pass just as the leap drops back below the height it needs.
  const hazard = nextHazard(state);
  if (hazard && turkey.grounded) {
    const window = leapWindowAbove(hazard.need);
    if (window && hazard.tRight <= window.until - 0.02 && hazard.tLeft > -0.05) {
      controls.jumpPressed = true;
    }
  }
  if (state.farmer.gap < 90 && state.dashCooldown <= 0 && state.stamina >= 30) controls.dashPressed = true;
  return controls;
}

/** Play the world forward for `seconds`, steered by the autopilot. */
function playForward(state, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps && !state.over; i += 1) {
    stepWorld(state, autopilotControls(state), STEP);
  }
}

/**
 * Nudge the world forward until a hazard or a corn trail sits mid-screen,
 * so the captured frame shows the game at its busiest — at most two seconds.
 * `wantedKinds` narrows the hunt to those obstacle kinds (the kitchen shot
 * wants a knife or an oven in frame, not just any crate).
 */
function settleToBusyFrame(state, wantedKinds = null, maxSteps = 120) {
  for (let i = 0; i < maxSteps && !state.over; i += 1) {
    const busy = state.obstacles.some((obstacle) => {
      const x = screenXOf(state, obstacle.at);
      if (x < 260 || x > 1000) return false;
      return wantedKinds === null || wantedKinds.includes(obstacle.kind);
    }) || (wantedKinds === null && state.pickups.some((pickup) => {
      const x = screenXOf(state, pickup.at);
      return x > 260 && x < 1000;
    }));
    if (busy) return;
    stepWorld(state, autopilotControls(state), STEP);
  }
}

/** Play forward until the run ends (caught or escaped), or the limit is hit. */
function playUntilOver(state, limitSeconds) {
  const steps = Math.round(limitSeconds / STEP);
  for (let i = 0; i < steps && !state.over; i += 1) {
    // A hurried pilot: it jumps far too late, never dashes and never hides,
    // so it trips on the tall hazards, loses feathers and is caught.
    const controls = { jumpPressed: false, duckHeld: false, dashPressed: false, leftHeld: false, rightHeld: false };
    const hazard = nextHazard(state);
    if (state.turkey.grounded && hazard && hazard.tLeft < 0.08) controls.jumpPressed = true;
    stepWorld(state, controls, STEP);
  }
}

/**
 * Stage one named scene and return { screen, state } for the renderer.
 * start: the title screen. play: mid-run in the farmyard. kitchen: mid-run in
 * the kitchen, knives swinging and the oven glowing. end: the caught screen.
 */
export function stageShot(name, random) {
  if (name === 'start') {
    const state = createWorld(random);
    state.time = 1.2;
    return { screen: SCREEN_TITLE, state };
  }
  if (name === 'play') {
    const state = createWorld(random);
    playForward(state, PLAY_SECONDS);
    settleToBusyFrame(state);
    return { screen: SCREEN_PLAY, state };
  }
  if (name === 'kitchen') {
    const state = createWorld(random);
    // Fast-forward the road into the kitchen, then play a stretch of it.
    state.distance = 880;
    state.nextSpawnAt = 900;
    state.nextCornAt = 905;
    state.farmer.gap = 190;
    playForward(state, KITCHEN_SECONDS);
    settleToBusyFrame(state, ['knife', 'oven'], 420);
    return { screen: SCREEN_PLAY, state };
  }
  if (name === 'end') {
    const state = createWorld(random);
    playUntilOver(state, END_LIMIT_SECONDS);
    return { screen: SCREEN_OVER, state };
  }
  return null;
}

/** Keep the compiler honest about the constants this file relies on. */
export const SHOT_GROUND = GROUND_Y;
export const SHOT_ESCAPE = ESCAPE_DISTANCE;
