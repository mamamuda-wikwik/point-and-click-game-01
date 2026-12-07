// Keyboard and pointer input. Pointer moves report a logical position (the renderer maps
// window pixels back to the 1280x720 field); clicks are queued once and taken by the loop, so
// a click between two frames is never lost and never counted twice. Tab cycles the hotspots,
// Enter uses the focused one, M mutes, R restarts.

import { TAB_ORDER } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;
export const ACTION_RESTART = 4;
export const ACTION_TAB = 8;

export function createInput(canvas, toLogical) {
  let actions = 0;
  let pointer = { x: -1, y: -1, inside: false };
  const clicks = [];

  function logicalFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = logicalFromEvent(event);
    pointer = { x: p.x, y: p.y, inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = logicalFromEvent(event);
    pointer = { x: p.x, y: p.y, inside: true };
    clicks.push(p);
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') {
      if (!event.repeat) actions |= ACTION_TAB;
      event.preventDefault();
    } else if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    }
  });

  return {
    /** The pointer's logical position, or inside === false when it has left the canvas. */
    pointer() {
      return pointer;
    },
    /** The clicks since the last call, as logical points, oldest first. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** The one-shot key presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

/** The next hotspot id in Tab order after `current` (null starts at the first). */
export function nextTabStop(current) {
  if (current === null) return TAB_ORDER[0];
  const index = TAB_ORDER.indexOf(current);
  return TAB_ORDER[(index + 1) % TAB_ORDER.length];
}
