// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and win.
//
// ?seed=N fixes the dust, the waves and the fog. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { FIELD, RESTART_BUTTON, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LIGHT, EVENT_PICKUP, EVENT_POUR, EVENT_PURR, EVENT_WIND, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, ACTION_TAB, createInput, nextTabStop } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// For the play-test harness and debugging: the live world, always reachable.
window.__game = { world, FIELD };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playSound(events) {
    if (events & EVENT_LIGHT) {
      audio.ignite();
      audio.victory();
    } else if (events & EVENT_PICKUP) audio.chime();
    else if (events & EVENT_POUR) audio.pour();
    else if (events & EVENT_WIND) audio.wind();
    else if (events & EVENT_PURR) audio.purr();
    else audio.click();
  }

  function useHotspot(id) {
    const events = world.useHotspot(id);
    playSound(events);
    if (events & EVENT_LIGHT) {
      screen = SCREEN_WIN;
      announce(`The light is lit! Lit in ${Math.floor(world.state.winTime / 60)} minutes ${Math.floor(world.state.winTime % 60)} seconds.`);
    }
  }

  function handleClick(point) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      world.startGame();
      screen = SCREEN_PLAY;
      announce('Playing. Help Old Bram relight the great lamp.');
      return;
    }
    if (screen === SCREEN_WIN) {
      const b = RESTART_BUTTON;
      if (point.x >= b.x && point.x < b.x + b.w && point.y >= b.y && point.y < b.y + b.h) {
        world.restart();
        screen = SCREEN_PLAY;
        announce('Playing again.');
      }
      return;
    }
    const id = world.hotspotAt(point.x, point.y);
    if (id !== null) {
      world.state.focusId = id;
      useHotspot(id);
    } else {
      world.state.focusId = null;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
      announce(world.state.muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_WIN)) {
      world.restart();
      screen = SCREEN_PLAY;
      announce('Playing again.');
      return;
    }
    if (actions & ACTION_TAB && screen === SCREEN_PLAY) {
      const next = nextTabStop(world.state.focusId);
      world.state.focusId = next;
      announce(`Focused: ${next}. Press Enter to use it.`);
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) {
        world.startGame();
        screen = SCREEN_PLAY;
        announce('Playing. Help Old Bram relight the great lamp.');
      } else if (screen === SCREEN_WIN) {
        world.restart();
        screen = SCREEN_PLAY;
        announce('Playing again.');
      } else if (world.state.focusId !== null) {
        useHotspot(world.state.focusId);
      }
    }
  }

  function step() {
    world.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    for (const point of input.takeClicks()) handleClick(point);
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE || screen === SCREEN_WIN) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Hover: which hotspot, if any, the pointer rests on.
    const pointer = input.pointer();
    const state = world.state;
    state.pointer = pointer;
    state.pointerInside = pointer.inside;
    if (screen === SCREEN_PLAY && pointer.inside) {
      state.hoverId = world.hotspotAt(pointer.x, pointer.y);
      canvas.style.cursor = state.hoverId !== null ? 'pointer' : 'default';
    } else {
      state.hoverId = null;
      canvas.style.cursor = screen === SCREEN_TITLE || screen === SCREEN_WIN ? 'pointer' : 'default';
    }
    renderer.draw(state, screen);
  }

  // Leaving the tab stops the clock from racing ahead unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  announce('The Lighthouse Keeper’s Last Light. Click or press Enter to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
