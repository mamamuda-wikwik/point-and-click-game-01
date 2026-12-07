// Every tuning number, colour and piece of text in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The room's vertical bands. */
export const ROOM = {
  wallBottom: 520, // where the wooden wall meets the floor
  floorBottom: 648, // where the floor meets the inventory strip
  inventoryTop: 648,
};

export const PALETTE = {
  backdrop: '#0c0f1a',
  wallDark: '#3a2a1c',
  wall: '#4a3624',
  wallLight: '#5d4630',
  floorDark: '#2e2013',
  floor: '#4a3a26',
  floorLight: '#5f4a2f',
  brass: '#c9973f',
  brassDark: '#8a6420',
  brassLight: '#f2c94c',
  lampGlow: '#ffb347',
  lampHot: '#ffe9a8',
  seaDeep: '#12263f',
  sea: '#1d4a6b',
  skyDusk: '#2c3e6e',
  skyHorizon: '#e8873f',
  fog: '#9db4c8',
  parchment: '#f3e3b3',
  parchmentDark: '#d9c48d',
  ink: '#2b2118',
  text: '#f3ead2',
  muted: '#b8a888',
  panel: '#1d150d',
  panelEdge: '#6b532e',
  slotEmpty: '#3a2f22',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Hotspot rectangles, in logical coordinates. */
export const HOTSPOTS = {
  oil: { id: 'oil', label: 'Brass oil can', x: 1052, y: 112, w: 72, h: 82, usable: true },
  drawer: { id: 'drawer', label: 'Drawer', x: 100, y: 488, w: 150, h: 80, usable: true },
  lamp: { id: 'lamp', label: 'The great lamp', x: 660, y: 168, w: 220, h: 252, usable: true },
  bram: { id: 'bram', label: 'Old Bram', x: 540, y: 322, w: 104, h: 238, usable: false },
  window: { id: 'window', label: 'Round window', x: 148, y: 108, w: 244, h: 244, usable: false },
  logbook: { id: 'logbook', label: "Keeper's logbook", x: 916, y: 492, w: 96, h: 44, usable: false },
  cat: { id: 'cat', label: 'Miri the cat', x: 362, y: 556, w: 118, h: 62, usable: false },
};

/** Tab order through the hotspots. */
export const TAB_ORDER = ['oil', 'drawer', 'lamp', 'bram', 'window', 'logbook', 'cat'];

/** The restart button on the victory screen, in logical coordinates. */
export const RESTART_BUTTON = { x: 540, y: 440, w: 200, h: 56 };

/** Bram's lines, cycled each time he is clicked. */
export const BRAM_LINES = [
  "The light's gone out, and the ships are coming in with the fog…",
  "Forty years I've kept this lamp, and tonight of all nights she goes dark.",
  "Oil her first, then wind the wick. The key's in the drawer, if my memory holds.",
];

export const FLAVOR = {
  windowDark: 'Fog rolling in off the sea. Somewhere out there, a ship is feeling its way home.',
  windowLit: 'The beam sweeps the fog — and there she is, turning safe toward the harbour.',
  logbook: "Last entry, in Bram's shaky hand: “Lamp trimmed. Oil low. Fog coming. God keep the sailors.”",
  cat: 'Miri opens one eye, purrs like a small engine, and goes straight back to sleep.',
  lampLit: 'She burns bright now. The ships will find their way home.',
};

export const DIALOGUE_SECONDS = 6;
