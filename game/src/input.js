// Turkey Trot — keyboard and mouse input, read fresh every frame.
// Arrow keys / WASD to move and duck, Space to jump, Shift to dash,
// Enter to confirm, P to pause, M to mute. Clicking the canvas jumps;
// clicking a menu button presses it.

export const ACTION_JUMP = 'jump';
export const ACTION_DUCK = 'duck';
export const ACTION_DASH = 'dash';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_LEFT = 'left';
export const ACTION_RIGHT = 'right';

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_DUCK,
  KeyS: ACTION_DUCK,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  ArrowRight: ACTION_DASH,
  KeyD: ACTION_DASH,
  ArrowLeft: ACTION_LEFT,
  KeyA: ACTION_LEFT,
  Enter: ACTION_CONFIRM,
  NumpadEnter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_CONFIRM,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) held.delete(action);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    clicks.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
    pressed.add(ACTION_JUMP);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** True while the action's key is held down. */
    isHeld(action) {
      return held.has(action);
    },
    /** True only on the frame the action's key went down. */
    wasPressed(action) {
      return pressed.has(action);
    },
    /** Clicks since the last frame, in canvas coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Forget this frame's one-shot presses; call once per frame. */
    endFrame() {
      pressed.clear();
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
