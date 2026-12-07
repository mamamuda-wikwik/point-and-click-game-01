// The screenshot scenes behind ?shot=start|play|end. Each one sets the real world state
// directly (the same states a player reaches by playing) and advances the deterministic
// clock a fixed number of steps, so the frame is what the game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { LAMP_LIT, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';

/** Advance the clock `seconds` in fixed steps without changing the puzzle state. */
function idle(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-puzzle: both objects collected, the drawer open, the lamp still dry, and Bram's
    // opening line on screen — the moment the player must decide what to do next.
    world.state.screen = SCREEN_PLAY;
    world.state.hasOil = true;
    world.state.hasKey = true;
    world.state.drawerOpen = true;
    world.say('Old Bram', "The light's gone out, and the ships are coming in with the fog…");
    world.state.dialogue.left = 999; // hold the line for the screenshot
    idle(world, 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // Victory: the lamp lit, the beam sweeping, the ship turning home.
    world.state.screen = SCREEN_PLAY;
    world.state.hasOil = true;
    world.state.hasKey = true;
    world.state.drawerOpen = true;
    world.state.lamp = LAMP_LIT;
    world.state.screen = SCREEN_WIN;
    world.state.winTime = 154; // 2:34
    world.state.flash = 0; // the ignition flash has already faded
    idle(world, 3);
    return { screen: SCREEN_WIN };
  }
  // start: the title screen over the lamplit room.
  idle(world, 2);
  return { screen: SCREEN_TITLE };
}
