// The game's rules and state, with no drawing and no browser in it: the lamp-room puzzle —
// take the oil can, open the drawer for the winding key, pour the oil, wind the wick, light
// the lamp — plus the dialogue, the sleeping cat and the deterministic clock that drives the
// sea, the dust motes and the sweeping beam. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens or
// sound. Nothing here allocates after createWorld returns.
import { BRAM_LINES, DIALOGUE_SECONDS, FLAVOR, HOTSPOTS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

export const EVENT_PICKUP = 1;
export const EVENT_POUR = 2;
export const EVENT_WIND = 4;
export const EVENT_LIGHT = 8;
export const EVENT_CLICK = 16;
export const EVENT_PURR = 32;

const MOTES = 26;

/** The lamp's states, in the order the puzzle walks them. */
export const LAMP_DRY = 'dry';
export const LAMP_OILED = 'oiled';
export const LAMP_WOUND = 'wound';
export const LAMP_LIT = 'lit';

function contains(spot, x, y) {
  return x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h;
}

export function createWorld(random) {
  const motes = [];
  for (let index = 0; index < MOTES; index += 1) {
    motes.push({
      x: 620 + random() * 320,
      y: 180 + random() * 300,
      r: 1 + random() * 2.2,
      drift: 4 + random() * 10,
      phase: random() * Math.PI * 2,
    });
  }
  const waves = [];
  for (let index = 0; index < 5; index += 1) {
    waves.push({ y: 250 + index * 26, speed: 6 + index * 3, phase: random() * Math.PI * 2 });
  }

  const state = {
    screen: SCREEN_TITLE,
    time: 0, // animation clock, seconds
    elapsed: 0, // play time since leaving the title screen
    winTime: 0,
    hasOil: false,
    hasKey: false,
    drawerOpen: false,
    lamp: LAMP_DRY,
    bramLine: 0,
    dialogue: null, // { speaker, text, left }
    hoverId: null,
    focusId: null,
    muted: false,
    beamAngle: -0.5,
    shipX: 150,
    flash: 0, // ignition flash, 0..1
    catPurr: 0,
    bramTalk: 0,
    motes,
    waves,
  };

  function reset() {
    state.screen = SCREEN_TITLE;
    state.time = 0;
    state.elapsed = 0;
    state.winTime = 0;
    state.hasOil = false;
    state.hasKey = false;
    state.drawerOpen = false;
    state.lamp = LAMP_DRY;
    state.bramLine = 0;
    state.dialogue = null;
    state.hoverId = null;
    state.focusId = null;
    state.flash = 0;
    state.catPurr = 0;
    state.bramTalk = 0;
    state.beamAngle = -0.5;
    state.shipX = 150;
  }

  function say(speaker, text) {
    state.dialogue = { speaker, text, left: DIALOGUE_SECONDS };
    if (speaker === 'Old Bram') state.bramTalk = 1.2;
  }

  function startGame() {
    state.screen = SCREEN_PLAY;
    state.elapsed = 0;
    say('Old Bram', BRAM_LINES[0]);
  }

  function restart() {
    const muted = state.muted;
    reset();
    state.muted = muted;
    startGame();
  }

  /** The hotspot at logical point (x, y), or null. Usable hotspots win over flavour ones. */
  function hotspotAt(x, y) {
    const ids = ['oil', 'drawer', 'lamp', 'bram', 'window', 'logbook', 'cat'];
    for (const id of ids) {
      const spot = HOTSPOTS[id];
      if (id === 'oil' && state.hasOil) continue;
      if (contains(spot, x, y)) return id;
    }
    return null;
  }

  function useHotspot(id) {
    let events = EVENT_CLICK;
    if (id === 'oil') {
      state.hasOil = true;
      say('You', 'A brass oil can, still half full. Heavy. Good.');
      return events | EVENT_PICKUP;
    }
    if (id === 'drawer') {
      if (!state.drawerOpen) {
        state.drawerOpen = true;
        state.hasKey = true;
        say('You', 'Inside the drawer: a brass winding key, warm from the lamp’s old heat.');
        return events | EVENT_PICKUP;
      }
      say('You', 'The drawer is empty now, save for a pencil stub.');
      return events;
    }
    if (id === 'lamp') {
      if (state.lamp === LAMP_LIT) {
        say('Old Bram', FLAVOR.lampLit);
        return events;
      }
      if (state.lamp === LAMP_DRY) {
        if (!state.hasOil) {
          say('Old Bram', 'The lamp is dry. It needs oil.');
          return events;
        }
        state.lamp = LAMP_OILED;
        say('You', 'You pour the oil in, slow and steady. The wick drinks it up.');
        return events | EVENT_POUR;
      }
      if (state.lamp === LAMP_OILED) {
        if (!state.hasKey) {
          say('Old Bram', 'The lamp has oil, but the wick mechanism is jammed. It needs the winding key.');
          return events;
        }
        state.lamp = LAMP_WOUND;
        say('You', 'Click-click-click… the winding key turns, and the wick rises.');
        return events | EVENT_WIND;
      }
      // LAMP_WOUND: light it.
      state.lamp = LAMP_LIT;
      state.screen = SCREEN_WIN;
      state.winTime = state.elapsed;
      state.flash = 1;
      say('Old Bram', 'There she is! The light is lit — the ships will see her now!');
      return events | EVENT_LIGHT;
    }
    if (id === 'bram') {
      say('Old Bram', BRAM_LINES[state.bramLine]);
      state.bramLine = (state.bramLine + 1) % BRAM_LINES.length;
      return events;
    }
    if (id === 'window') {
      say('Old Bram', state.lamp === LAMP_LIT ? FLAVOR.windowLit : FLAVOR.windowDark);
      return events;
    }
    if (id === 'logbook') {
      say('Old Bram', FLAVOR.logbook);
      return events;
    }
    if (id === 'cat') {
      state.catPurr = 1.5;
      say('You', FLAVOR.cat);
      return events | EVENT_PURR;
    }
    return events;
  }

  /**
   * One fixed step. The clock always runs (dust, sea, beam); play time only runs while the
   * game is being played; a shown dialogue counts down and then clears itself.
   */
  function step(dt) {
    state.time += dt;
    if (state.screen === SCREEN_PLAY) state.elapsed += dt;
    if (state.dialogue !== null) {
      state.dialogue.left -= dt;
      if (state.dialogue.left <= 0) state.dialogue = null;
    }
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.4);
    if (state.catPurr > 0) state.catPurr = Math.max(0, state.catPurr - dt);
    if (state.bramTalk > 0) state.bramTalk = Math.max(0, state.bramTalk - dt);
    if (state.lamp === LAMP_LIT) {
      state.beamAngle = -0.55 + 0.5 * (0.5 + 0.5 * Math.sin(state.time * 0.45));
      // The ship turns toward the harbour once the beam finds her.
      state.shipX = Math.min(268, state.shipX + dt * 14);
    }
    for (const mote of state.motes) {
      mote.y -= mote.drift * dt;
      mote.x += Math.sin(state.time * 0.6 + mote.phase) * 6 * dt;
      if (mote.y < 170) {
        mote.y = 470;
        mote.x = 620 + random() * 320;
      }
    }
    return 0;
  }

  reset();
  return { state, reset, step, startGame, restart, say, hotspotAt, useHotspot };
}
