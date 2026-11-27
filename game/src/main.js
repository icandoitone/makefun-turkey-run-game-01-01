// Turkey Trot — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between five screens:
// title, play, paused, caught and escaped.
//
// ?seed=N fixes the random road. ?shot=start|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, SCREENS, STEP } from './config.js';
import { createSeededRandom } from './random.js';
import { createSoundBank } from './audio.js';
import {
  ACTION_CONFIRM,
  ACTION_DASH,
  ACTION_DUCK,
  ACTION_JUMP,
  ACTION_LEFT,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RIGHT,
  createInput,
} from './input.js';
import {
  EVENT_CAUGHT,
  EVENT_CORN,
  EVENT_DASH,
  EVENT_ESCAPED,
  EVENT_GOLDEN,
  EVENT_HIDDEN,
  EVENT_NEAR_MISS,
  EVENT_SPOTTED,
  EVENT_STUMBLE,
  EVENT_ZONE,
  createWorld,
  stepWorld,
  wholeScore,
} from './world.js';
import {
  END_BUTTONS,
  PAUSE_BUTTONS,
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  TITLE_BUTTONS,
  createRenderer,
  pointInRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sounds = createSoundBank();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function announce(message) {
  if (status) status.textContent = message;
}

function runShot(name) {
  const staged = stageShot(name, createSeededRandom(seed));
  if (!staged) return;
  let painted = 0;
  function paint() {
    renderer.draw(staged.state, staged.screen, readBest(), sounds.isMuted());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREENS.TITLE;
  let world = createWorld(createSeededRandom(seed));
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();

  function startRun() {
    world = createWorld(createSeededRandom(Math.floor(Math.random() * 4294967296)));
    screen = SCREENS.PLAY;
    sounds.gobble();
    announce('The run begins. The farmer is behind you — run!');
  }

  function endRun() {
    const score = wholeScore(world);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    screen = world.escaped ? SCREENS.ESCAPED : SCREENS.CAUGHT;
    if (world.escaped) sounds.escaped();
    else sounds.caught();
    announce(world.escaped ? `Escaped! Score ${score}.` : `Caught: ${world.caughtReason}. Score ${score}.`);
  }

  function playEventSound(event) {
    switch (event.type) {
      case EVENT_CORN:
        sounds.corn();
        break;
      case EVENT_GOLDEN:
        sounds.goldenCorn();
        break;
      case EVENT_STUMBLE:
        sounds.stumble();
        break;
      case EVENT_SPOTTED:
        sounds.spotted();
        break;
      case EVENT_HIDDEN:
        sounds.flap();
        break;
      case EVENT_NEAR_MISS:
        sounds.corn();
        break;
      case EVENT_DASH:
        sounds.dash();
        break;
      case EVENT_ZONE:
        sounds.gobble();
        break;
      default:
        break;
    }
  }

  function controlsFromInput() {
    return {
      jumpPressed: input.wasPressed(ACTION_JUMP),
      duckHeld: input.isHeld(ACTION_DUCK),
      dashPressed: input.wasPressed(ACTION_DASH),
      leftHeld: input.isHeld(ACTION_LEFT),
      rightHeld: input.isHeld(ACTION_RIGHT),
    };
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      sounds.unlock();
      if (screen === SCREENS.TITLE && pointInRect(click, TITLE_BUTTONS.start)) {
        startRun();
      } else if ((screen === SCREENS.CAUGHT || screen === SCREENS.ESCAPED) && pointInRect(click, END_BUTTONS.again)) {
        startRun();
      } else if (screen === SCREENS.PAUSED && pointInRect(click, PAUSE_BUTTONS.resume)) {
        screen = SCREENS.PLAY;
      } else if (screen === SCREENS.PLAY) {
        // A click anywhere else on the field is a jump (the pointer handler
        // already queued it as a jump press).
      }
    }
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    if (input.wasPressed(ACTION_MUTE)) {
      muted = sounds.toggleMuted();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }

    handleClicks();

    if (screen === SCREENS.TITLE) {
      if (input.wasPressed(ACTION_CONFIRM)) startRun();
      world.time += elapsed;
      renderer.draw(world, SCREEN_TITLE, best, muted);
    } else if (screen === SCREENS.PLAY) {
      if (input.wasPressed(ACTION_PAUSE)) {
        screen = SCREENS.PAUSED;
        announce('Paused.');
      } else {
        const controls = controlsFromInput();
        if (controls.jumpPressed && world.turkey.grounded && !world.turkey.hidden) sounds.jump();
        accumulator += elapsed;
        while (accumulator >= STEP && !world.over) {
          const events = stepWorld(world, controls, STEP);
          for (const event of events) playEventSound(event);
          if (world.over) break;
          // One-shot presses belong to the first step only; held keys stay live.
          controls.jumpPressed = false;
          controls.dashPressed = false;
          accumulator -= STEP;
        }
        if (world.over) endRun();
      }
      renderer.draw(world, SCREEN_PLAY, best, muted);
    } else if (screen === SCREENS.PAUSED) {
      if (input.wasPressed(ACTION_PAUSE) || input.wasPressed(ACTION_CONFIRM)) screen = SCREENS.PLAY;
      renderer.draw(world, SCREEN_PAUSED, best, muted);
    } else {
      if (input.wasPressed(ACTION_CONFIRM)) startRun();
      renderer.draw(world, SCREEN_OVER, best, muted);
    }

    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
