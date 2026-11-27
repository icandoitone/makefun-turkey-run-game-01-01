// Turkey Trot — tuning: every number that shapes how the run feels lives here.
// Distances are in metres, speeds in metres per second, heights in pixels.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const GROUND_Y = 660;
export const STEP = 1 / 60;
export const GRAVITY = 2350;
export const BEST_KEY = 'turkey-trot-best';

// The three stages of the escape, by distance. The open window waits at the end.
export const ZONES = [
  { name: 'THE FARMYARD', until: 380, sky: '#f6b352', ground: '#8a5a2b', far: '#c97e2e' },
  { name: 'THE BARN', until: 760, sky: '#3a2a1e', ground: '#5d3d24', far: '#2e2015' },
  { name: 'THE KITCHEN', until: 1100, sky: '#7a3b22', ground: '#6b4a35', far: '#4a2418' },
];
export const ESCAPE_DISTANCE = 1100;

export const TURKEY = {
  x: 300,
  width: 74,
  height: 86,
  runSpeed: 7.2,
  dashSpeed: 12.5,
  dashSeconds: 0.55,
  dashCooldown: 1.6,
  staminaMax: 100,
  jumpVelocity: 850,
  feathers: 3,
};

export const FARMER = {
  startGap: 210,
  catchGap: 26,
  baseSpeed: 6.55,
  chaseBonus: 0.85,
  searchSpeed: 3.4,
  suspicionMax: 100,
};

export const SPAWN = {
  firstObstacleAt: 25,
  minGap: 14,
  maxGap: 30,
  cornChance: 0.62,
  goldenChance: 0.1,
};

export const SCORE = {
  corn: 10,
  goldenCorn: 50,
  nearMiss: 25,
  perMetre: 1,
  escapeBonus: 500,
  hideTick: 2,
};

export const SCREENS = {
  TITLE: 'title',
  PLAY: 'play',
  PAUSED: 'paused',
  CAUGHT: 'caught',
  ESCAPED: 'escaped',
};
