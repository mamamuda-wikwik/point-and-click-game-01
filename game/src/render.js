// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Every picture is painted in code — gradients, arcs and polygons — so the game
// needs no image files and no network.
import { FIELD, FONT, HOTSPOTS, PALETTE, RESTART_BUTTON, ROOM, UI_FONT } from './config.js';
import { LAMP_LIT, LAMP_WOUND, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const LAMP = { x: 770, y: 300, r: 88 };
const WINDOW = { x: 270, y: 230, r: 118 };

function rr(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function wrapText(context, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (context.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Window pixels to logical field coordinates. */
  function toLogical(px, py) {
    return { x: (px * (window.devicePixelRatio || 1) - view.x) / view.scale, y: (py * (window.devicePixelRatio || 1) - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font ?? FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawRoom(state) {
    // Walls: warm vertical planks.
    const wallGrad = context.createLinearGradient(0, 0, 0, ROOM.wallBottom);
    wallGrad.addColorStop(0, PALETTE.wallDark);
    wallGrad.addColorStop(1, PALETTE.wall);
    context.fillStyle = wallGrad;
    context.fillRect(0, 0, FIELD.width, ROOM.wallBottom);
    context.strokeStyle = 'rgba(0,0,0,0.25)';
    context.lineWidth = 2;
    for (let x = 64; x < FIELD.width; x += 64) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, ROOM.wallBottom);
      context.stroke();
    }
    // Wainscot rail.
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(0, ROOM.wallBottom - 14, FIELD.width, 14);
    // Floor: horizontal planks.
    const floorGrad = context.createLinearGradient(0, ROOM.wallBottom, 0, ROOM.floorBottom);
    floorGrad.addColorStop(0, PALETTE.floorLight);
    floorGrad.addColorStop(1, PALETTE.floorDark);
    context.fillStyle = floorGrad;
    context.fillRect(0, ROOM.wallBottom, FIELD.width, ROOM.floorBottom - ROOM.wallBottom);
    context.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let y = ROOM.wallBottom + 32; y < ROOM.floorBottom; y += 32) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
      context.stroke();
    }
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(0, ROOM.floorBottom - 6, FIELD.width, 6);
  }

  function drawWindow(state) {
    context.save();
    context.beginPath();
    context.arc(WINDOW.x, WINDOW.y, WINDOW.r, 0, Math.PI * 2);
    context.clip();
    // Dusk sky.
    const sky = context.createLinearGradient(0, WINDOW.y - WINDOW.r, 0, WINDOW.y + 30);
    sky.addColorStop(0, PALETTE.skyDusk);
    sky.addColorStop(0.62, '#7a5a7e');
    sky.addColorStop(0.8, PALETTE.skyHorizon);
    sky.addColorStop(1, PALETTE.skyHorizon);
    context.fillStyle = sky;
    context.fillRect(WINDOW.x - WINDOW.r, WINDOW.y - WINDOW.r, WINDOW.r * 2, 190);
    // Low sun, half sunk.
    context.fillStyle = '#ffd98a';
    context.beginPath();
    context.arc(WINDOW.x + 62, WINDOW.y + 18, 22, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,217,138,0.35)';
    context.beginPath();
    context.arc(WINDOW.x + 62, WINDOW.y + 18, 34, 0, Math.PI * 2);
    context.fill();
    // Sea.
    const sea = context.createLinearGradient(0, WINDOW.y + 30, 0, WINDOW.y + WINDOW.r);
    sea.addColorStop(0, PALETTE.sea);
    sea.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = sea;
    context.fillRect(WINDOW.x - WINDOW.r, WINDOW.y + 30, WINDOW.r * 2, WINDOW.r - 30);
    // Sun glitter on the water.
    context.fillStyle = 'rgba(255,190,90,0.5)';
    context.fillRect(WINDOW.x + 50, WINDOW.y + 34, 24, 3);
    context.fillRect(WINDOW.x + 56, WINDOW.y + 44, 12, 2);
    // Waves.
    context.strokeStyle = 'rgba(190,220,240,0.55)';
    context.lineWidth = 2;
    for (const wave of state.waves) {
      context.beginPath();
      for (let x = WINDOW.x - WINDOW.r; x <= WINDOW.x + WINDOW.r; x += 8) {
        const y = wave.y + Math.sin(x * 0.05 + state.time * 1.2 + wave.phase) * 3;
        if (x === WINDOW.x - WINDOW.r) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    // The ship, feeling her way in through the fog.
    const lit = state.lamp === LAMP_LIT;
    const sx = state.shipX;
    const sy = WINDOW.y + 62;
    context.fillStyle = lit ? '#3a2c1c' : 'rgba(30,28,34,0.75)';
    context.beginPath();
    context.moveTo(sx - 26, sy);
    context.lineTo(sx + 26, sy);
    context.lineTo(sx + 18, sy + 12);
    context.lineTo(sx - 18, sy + 12);
    context.closePath();
    context.fill();
    context.fillRect(sx - 2, sy - 26, 4, 26);
    context.fillStyle = lit ? '#f3e3b3' : 'rgba(220,220,210,0.6)';
    context.beginPath();
    context.moveTo(sx + 2, sy - 26);
    context.lineTo(sx + 2, sy - 4);
    context.lineTo(sx + 18, sy - 4);
    context.closePath();
    context.fill();
    // Fog banks drifting across the glass.
    context.fillStyle = 'rgba(157,180,200,0.28)';
    for (let index = 0; index < 3; index += 1) {
      const fx = WINDOW.x - 90 + ((state.time * 6 + index * 90) % 200);
      context.beginPath();
      context.ellipse(fx, WINDOW.y + 6 + index * 22, 52, 12, 0, 0, Math.PI * 2);
      context.fill();
    }
    // The beam sweeps the sea once the lamp is lit.
    if (lit) {
      context.save();
      context.translate(WINDOW.x - WINDOW.r, WINDOW.y);
      context.rotate(state.beamAngle);
      const beam = context.createLinearGradient(0, 0, WINDOW.r * 2.2, 0);
      beam.addColorStop(0, 'rgba(255,233,168,0.75)');
      beam.addColorStop(1, 'rgba(255,233,168,0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(WINDOW.r * 2.2, -62);
      context.lineTo(WINDOW.r * 2.2, 62);
      context.closePath();
      context.fill();
      context.restore();
      // A soft wash of lamplight over the whole sea.
      context.fillStyle = 'rgba(255,220,140,0.14)';
      context.fillRect(WINDOW.x - WINDOW.r, WINDOW.y - WINDOW.r, WINDOW.r * 2, WINDOW.r * 2);
    }
    context.restore();
    // Brass ring and mullions.
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 10;
    context.beginPath();
    context.arc(WINDOW.x, WINDOW.y, WINDOW.r, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(WINDOW.x, WINDOW.y, WINDOW.r - 6, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(WINDOW.x - WINDOW.r, WINDOW.y);
    context.lineTo(WINDOW.x + WINDOW.r, WINDOW.y);
    context.moveTo(WINDOW.x, WINDOW.y - WINDOW.r);
    context.lineTo(WINDOW.x, WINDOW.y + WINDOW.r);
    context.stroke();
    // Sill.
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(WINDOW.x - WINDOW.r - 8, WINDOW.y + WINDOW.r + 2, WINDOW.r * 2 + 16, 12);
  }

  function drawOilCan(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    const brass = context.createLinearGradient(0, 0, 44, 0);
    brass.addColorStop(0, PALETTE.brassDark);
    brass.addColorStop(0.5, PALETTE.brassLight);
    brass.addColorStop(1, PALETTE.brassDark);
    context.fillStyle = brass;
    rr(context, 0, 10, 44, 40, 6);
    context.fill();
    // Spout.
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(40, 18);
    context.lineTo(58, 2);
    context.stroke();
    // Handle.
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(4, 26, 12, Math.PI * 0.5, Math.PI * 1.5);
    context.stroke();
    // Cap.
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(16, 2, 12, 9);
    context.restore();
  }

  function drawKey(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.strokeStyle = PALETTE.brassLight;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(8, 8, 7, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(14, 12);
    context.lineTo(38, 36);
    context.stroke();
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(30, 28);
    context.lineTo(36, 22);
    context.moveTo(34, 32);
    context.lineTo(40, 26);
    context.stroke();
    context.restore();
  }

  function drawShelf(state) {
    // Plank and brackets.
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(996, 196, 248, 12);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(1010, 208, 10, 18);
    context.fillRect(1220, 208, 10, 18);
    // Jars and a tin beside the oil can.
    context.fillStyle = '#7a4a3a';
    rr(context, 1150, 158, 30, 38, 5);
    context.fill();
    context.fillStyle = '#5d6e46';
    rr(context, 1190, 166, 26, 30, 5);
    context.fill();
    if (!state.hasOil) drawOilCan(1062, 146, 1);
  }

  function drawCabinet(state) {
    // Chest of drawers, bottom left.
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(88, 466, 176, 134);
    context.fillStyle = PALETTE.wall;
    context.fillRect(94, 472, 164, 122);
    context.strokeStyle = 'rgba(0,0,0,0.3)';
    context.lineWidth = 2;
    context.strokeRect(94, 472, 164, 122);
    // Top drawer (shut) and the puzzle drawer below it.
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(104, 480, 144, 34);
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(176, 497, 5, 0, Math.PI * 2);
    context.fill();
    if (!state.drawerOpen) {
      context.fillStyle = PALETTE.wallLight;
      context.fillRect(104, 522, 144, 40);
      context.fillStyle = PALETTE.brassDark;
      context.beginPath();
      context.arc(176, 542, 6, 0, Math.PI * 2);
      context.fill();
    } else {
      // Drawer pulled open toward the viewer, the key's old home empty.
      context.fillStyle = '#241a10';
      context.fillRect(104, 522, 144, 40);
      context.fillStyle = PALETTE.wallLight;
      context.fillRect(100, 556, 152, 34);
      context.fillStyle = PALETTE.brassDark;
      context.beginPath();
      context.arc(176, 573, 6, 0, Math.PI * 2);
      context.fill();
    }
    // A candle stub on top.
    context.fillStyle = '#e8dcc0';
    context.fillRect(226, 448, 10, 20);
    context.fillStyle = '#ffb347';
    context.beginPath();
    context.arc(231, 444, 4, 0, Math.PI * 2);
    context.fill();
  }

  function drawLogbookTable() {
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(906, 524, 116, 10);
    context.fillStyle = PALETTE.wallDark;
    context.fillRect(916, 534, 8, 66);
    context.fillRect(1004, 534, 8, 66);
    // The open logbook.
    context.fillStyle = PALETTE.parchment;
    context.beginPath();
    context.moveTo(924, 500);
    context.lineTo(964, 494);
    context.lineTo(964, 522);
    context.lineTo(924, 526);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(964, 494);
    context.lineTo(1004, 500);
    context.lineTo(1004, 526);
    context.lineTo(964, 522);
    context.closePath();
    context.fill();
    context.strokeStyle = 'rgba(43,33,24,0.6)';
    context.lineWidth = 1;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.moveTo(930, 504 + index * 6);
      context.lineTo(958, 501 + index * 6);
      context.stroke();
      context.beginPath();
      context.moveTo(970, 501 + index * 6);
      context.lineTo(998, 504 + index * 6);
      context.stroke();
    }
    // Quill.
    context.strokeStyle = '#e8e2d0';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(1000, 488);
    context.lineTo(1018, 506);
    context.stroke();
  }

  function drawLamp(state) {
    // Pedestal.
    context.fillStyle = '#241a10';
    context.fillRect(724, 470, 92, 50);
    context.fillStyle = PALETTE.wallLight;
    context.fillRect(716, 460, 108, 14);
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(742, 420, 56, 44);
    // Brass housing around the lens.
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(LAMP.x, LAMP.y, LAMP.r + 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(LAMP.x, LAMP.y, LAMP.r + 4, 0, Math.PI * 2);
    context.fill();
    // The lens: cold and dark while the lamp is out, warm gold once lit.
    const lit = state.lamp === LAMP_LIT;
    const lens = context.createRadialGradient(LAMP.x - 20, LAMP.y - 24, 8, LAMP.x, LAMP.y, LAMP.r);
    if (lit) {
      lens.addColorStop(0, '#fff6cf');
      lens.addColorStop(0.5, PALETTE.lampGlow);
      lens.addColorStop(1, '#c97e1e');
    } else if (state.lamp === LAMP_WOUND) {
      lens.addColorStop(0, '#8a7a52');
      lens.addColorStop(1, '#4a3a22');
    } else {
      lens.addColorStop(0, '#5d6a72');
      lens.addColorStop(1, '#2c3438');
    }
    context.fillStyle = lens;
    context.beginPath();
    context.arc(LAMP.x, LAMP.y, LAMP.r, 0, Math.PI * 2);
    context.fill();
    // Fresnel rings.
    context.strokeStyle = lit ? 'rgba(255,240,190,0.75)' : 'rgba(255,255,255,0.18)';
    context.lineWidth = 3;
    for (const r of [28, 52, 74]) {
      context.beginPath();
      context.arc(LAMP.x, LAMP.y, r, 0, Math.PI * 2);
      context.stroke();
    }
    // Wick and flame.
    if (lit) {
      context.fillStyle = '#fff3b0';
      context.beginPath();
      context.ellipse(LAMP.x, LAMP.y - 6, 12, 26 + Math.sin(state.time * 9) * 3, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ff9d2e';
      context.beginPath();
      context.ellipse(LAMP.x, LAMP.y + 4, 7, 14, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      context.strokeStyle = '#1c1a16';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(LAMP.x, LAMP.y + 10);
      context.lineTo(LAMP.x, LAMP.y + 34);
      context.stroke();
    }
    // Cap and vent on top.
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.moveTo(LAMP.x - 46, LAMP.y - LAMP.r - 8);
    context.lineTo(LAMP.x + 46, LAMP.y - LAMP.r - 8);
    context.lineTo(LAMP.x + 28, LAMP.y - LAMP.r - 34);
    context.lineTo(LAMP.x - 28, LAMP.y - LAMP.r - 34);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(LAMP.x - 6, LAMP.y - LAMP.r - 48, 12, 16);
    // Warm light spilling into the room.
    const glowR = lit ? 340 : 150;
    const glow = context.createRadialGradient(LAMP.x, LAMP.y, 20, LAMP.x, LAMP.y, glowR);
    glow.addColorStop(0, lit ? 'rgba(255,190,90,0.34)' : 'rgba(255,180,90,0.07)');
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    context.fillStyle = glow;
    context.fillRect(LAMP.x - glowR, LAMP.y - glowR, glowR * 2, glowR * 2);
  }

  function drawBram(state) {
    const x = 592;
    const talking = state.bramTalk > 0 && Math.floor(state.time * 8) % 2 === 0;
    // Coat.
    context.fillStyle = '#232c3d';
    context.beginPath();
    context.moveTo(x - 34, 408);
    context.lineTo(x + 34, 408);
    context.lineTo(x + 46, 560);
    context.lineTo(x - 46, 560);
    context.closePath();
    context.fill();
    // Coat buttons and collar.
    context.fillStyle = PALETTE.brass;
    for (const by of [436, 466, 496]) {
      context.beginPath();
      context.arc(x, by, 4, 0, Math.PI * 2);
      context.fill();
    }
    // Arm reaching toward the lamp.
    context.strokeStyle = '#232c3d';
    context.lineWidth = 18;
    context.beginPath();
    context.moveTo(x + 28, 428);
    context.lineTo(x + 66, 470);
    context.stroke();
    // Boots.
    context.fillStyle = '#1a120a';
    context.fillRect(x - 40, 552, 34, 12);
    context.fillRect(x + 8, 552, 34, 12);
    // Head.
    context.fillStyle = '#d9a986';
    context.beginPath();
    context.arc(x, 372, 26, 0, Math.PI * 2);
    context.fill();
    // White beard.
    context.fillStyle = '#e8e2d4';
    context.beginPath();
    context.moveTo(x - 22, 378);
    context.quadraticCurveTo(x, 386, x + 22, 378);
    context.quadraticCurveTo(x + 16, 420, x, 428);
    context.quadraticCurveTo(x - 16, 420, x - 22, 378);
    context.closePath();
    context.fill();
    // Moustache and mouth.
    context.fillStyle = '#e8e2d4';
    context.fillRect(x - 12, 384, 24, 5);
    if (talking) {
      context.fillStyle = '#5a2e22';
      context.beginPath();
      context.ellipse(x, 396, 4, 6, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Eyes and nose.
    context.fillStyle = '#241a10';
    context.beginPath();
    context.arc(x - 9, 368, 2.5, 0, Math.PI * 2);
    context.arc(x + 9, 368, 2.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b98a68';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, 370);
    context.lineTo(x - 2, 380);
    context.stroke();
    // Bushy eyebrows and cap.
    context.strokeStyle = '#e8e2d4';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x - 14, 360);
    context.lineTo(x - 4, 358);
    context.moveTo(x + 4, 358);
    context.lineTo(x + 14, 360);
    context.stroke();
    context.fillStyle = '#2e3a2e';
    context.beginPath();
    context.arc(x, 352, 26, Math.PI, 0);
    context.closePath();
    context.fill();
    context.fillRect(x - 30, 348, 60, 7);
  }

  function drawCat(state) {
    // Rug.
    context.fillStyle = '#6e2f2f';
    context.beginPath();
    context.ellipse(420, 604, 116, 24, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#c9973f';
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(420, 604, 104, 18, 0, 0, Math.PI * 2);
    context.stroke();
    // Curled-up tabby, breathing slowly.
    const breathe = Math.sin(state.time * 1.1) * 1.6;
    context.fillStyle = '#c47b33';
    context.beginPath();
    context.ellipse(418, 590, 50, 17 + breathe, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#8a5420';
    context.lineWidth = 3;
    for (const sx of [-24, -8, 8, 24]) {
      context.beginPath();
      context.moveTo(418 + sx, 576);
      context.lineTo(418 + sx, 602);
      context.stroke();
    }
    // Head, tucked against the body.
    context.fillStyle = '#c47b33';
    context.beginPath();
    context.arc(464, 582, 15, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(454, 570);
    context.lineTo(458, 558);
    context.lineTo(464, 568);
    context.closePath();
    context.moveTo(474, 570);
    context.lineTo(470, 558);
    context.lineTo(464, 568);
    context.closePath();
    context.fill();
    // Closed eye, nose.
    context.strokeStyle = '#5a3410';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(468, 580, 4, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    context.fillStyle = '#a34d5e';
    context.beginPath();
    context.arc(478, 584, 2.5, 0, Math.PI * 2);
    context.fill();
    // Tail curled round.
    context.strokeStyle = '#c47b33';
    context.lineWidth = 8;
    context.beginPath();
    context.arc(388, 598, 22, Math.PI * 0.9, Math.PI * 1.9);
    context.stroke();
    // Purr marks.
    if (state.catPurr > 0) {
      context.strokeStyle = 'rgba(243,234,210,0.9)';
      context.lineWidth = 2;
      for (let index = 0; index < 3; index += 1) {
        const px = 452 + index * 10;
        const py = 556 - index * 6 + Math.sin(state.time * 6 + index) * 2;
        context.beginPath();
        context.arc(px, py, 4, Math.PI * 1.1, Math.PI * 1.9);
        context.stroke();
      }
    }
  }

  function drawMotes(state) {
    context.fillStyle = 'rgba(255,220,140,0.55)';
    for (const mote of state.motes) {
      context.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(state.time + mote.phase));
      context.beginPath();
      context.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawInventory(state) {
    context.fillStyle = '#171008';
    context.fillRect(0, ROOM.inventoryTop, FIELD.width, FIELD.height - ROOM.inventoryTop);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, ROOM.inventoryTop, FIELD.width, 3);
    text('INVENTORY', 28, ROOM.inventoryTop + 46, 20, PALETTE.muted, 'left', UI_FONT);
    const slots = [
      { x: 180, label: 'Oil can', has: state.hasOil, draw: () => drawOilCan(206, 660, 0.62) },
      { x: 300, label: 'Winding key', has: state.hasKey, draw: () => drawKey(318, 662, 0.85) },
    ];
    for (const slot of slots) {
      context.fillStyle = PALETTE.slotEmpty;
      rr(context, slot.x, ROOM.inventoryTop + 10, 92, 52, 8);
      context.fill();
      if (slot.has) {
        context.strokeStyle = PALETTE.brass;
        context.lineWidth = 2;
        rr(context, slot.x, ROOM.inventoryTop + 10, 92, 52, 8);
        context.stroke();
        slot.draw();
      } else {
        context.setLineDash([5, 5]);
        context.strokeStyle = 'rgba(184,168,136,0.5)';
        context.lineWidth = 1.5;
        rr(context, slot.x, ROOM.inventoryTop + 10, 92, 52, 8);
        context.stroke();
        context.setLineDash([]);
        text(slot.label, slot.x + 46, ROOM.inventoryTop + 42, 13, 'rgba(184,168,136,0.65)', 'center', UI_FONT);
      }
    }
    const hint = state.muted ? 'Tab: next hotspot · Enter: use · M: sound off · R: restart' : 'Tab: next hotspot · Enter: use · M: mute · R: restart';
    text(hint, FIELD.width - 28, ROOM.inventoryTop + 46, 16, PALETTE.muted, 'right', UI_FONT);
    if (state.muted) text('Muted', FIELD.width - 28, ROOM.inventoryTop + 22, 14, PALETTE.danger, 'right', UI_FONT);
  }

  function drawDialogue(state) {
    const d = state.dialogue;
    if (d === null) return;
    const x = 290;
    const y = 14;
    const w = 700;
    context.fillStyle = 'rgba(243,227,179,0.97)';
    rr(context, x, y, w, 104, 10);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    rr(context, x, y, w, 104, 10);
    context.stroke();
    text(d.speaker, x + 24, y + 32, 20, '#8a6420', 'left', UI_FONT);
    context.font = `21px ${FONT}`;
    context.fillStyle = PALETTE.ink;
    context.textAlign = 'left';
    const lines = wrapText(context, `“${d.text}”`, w - 48);
    for (let index = 0; index < lines.length; index += 1) {
      context.fillText(lines[index], x + 24, y + 62 + index * 26);
    }
  }

  function drawHotspots(state) {
    const pulse = 0.45 + 0.3 * Math.sin(state.time * 3);
    const usable = [];
    if (!state.hasOil) usable.push('oil');
    if (!state.hasKey) usable.push('drawer');
    if (state.lamp !== LAMP_LIT) usable.push('lamp');
    for (const id of usable) {
      const spot = HOTSPOTS[id];
      context.save();
      context.globalAlpha = pulse;
      context.strokeStyle = PALETTE.brassLight;
      context.lineWidth = 3;
      rr(context, spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 12);
      context.stroke();
      // A four-point sparkle above the hotspot.
      const sx = spot.x + spot.w / 2;
      const sy = spot.y - 16;
      context.fillStyle = PALETTE.brassLight;
      context.beginPath();
      context.moveTo(sx, sy - 8);
      context.lineTo(sx + 2.5, sy - 2.5);
      context.lineTo(sx + 8, sy);
      context.lineTo(sx + 2.5, sy + 2.5);
      context.lineTo(sx, sy + 8);
      context.lineTo(sx - 2.5, sy + 2.5);
      context.lineTo(sx - 8, sy);
      context.lineTo(sx - 2.5, sy - 2.5);
      context.closePath();
      context.fill();
      context.restore();
    }
    const focusId = state.focusId ?? state.hoverId;
    if (focusId !== null) {
      const spot = HOTSPOTS[focusId];
      if (spot) {
        context.save();
        context.strokeStyle = state.focusId !== null ? '#ffffff' : PALETTE.brassLight;
        context.lineWidth = state.focusId !== null ? 2.5 : 3.5;
        if (state.focusId !== null) context.setLineDash([8, 6]);
        rr(context, spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 12);
        context.stroke();
        context.restore();
      }
    }
  }

  function drawTooltip(state) {
    const hoverId = state.hoverId;
    if (hoverId === null || !state.pointerInside) return;
    const spot = HOTSPOTS[hoverId];
    if (!spot) return;
    const label = spot.label;
    context.font = `16px ${UI_FONT}`;
    const w = context.measureText(label).width + 24;
    let x = Math.min(Math.max(state.pointer.x + 14, 8), FIELD.width - w - 8);
    let y = Math.min(state.pointer.y + 18, FIELD.height - 40);
    context.fillStyle = 'rgba(20,14,8,0.92)';
    rr(context, x, y, w, 30, 7);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 1.5;
    rr(context, x, y, w, 30, 7);
    context.stroke();
    text(label, x + 12, y + 21, 16, PALETTE.text, 'left', UI_FONT);
  }

  function drawTitle(state) {
    context.fillStyle = 'rgba(8,8,16,0.62)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = 'rgba(29,21,13,0.96)';
    rr(context, 300, 130, 680, 430, 16);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    rr(context, 300, 130, 680, 430, 16);
    context.stroke();
    text('THE LIGHTHOUSE KEEPER’S', 640, 218, 40, PALETTE.brassLight, 'center');
    text('LAST LIGHT', 640, 272, 58, PALETTE.text, 'center');
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(420, 300);
    context.lineTo(860, 300);
    context.stroke();
    const story = [
      'Dusk is falling, the fog is rolling in, and the great',
      'lamp has gone dark — with ships already on their way home.',
      'Find the oil, wind the wick, and light the lamp',
      'before the night swallows the sea.',
    ];
    for (let index = 0; index < story.length; index += 1) {
      text(story[index], 640, 344 + index * 28, 21, PALETTE.text, 'center');
    }
    text('Click a glowing hotspot to use it · Hover to see its name', 640, 470, 17, PALETTE.muted, 'center', UI_FONT);
    text('Tab cycles hotspots · Enter uses · M mute · R restart', 640, 496, 17, PALETTE.muted, 'center', UI_FONT);
    const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
    context.globalAlpha = blink;
    text('Click or press Enter to begin', 640, 540, 22, PALETTE.brassLight, 'center', UI_FONT);
    context.globalAlpha = 1;
  }

  function drawWin(state) {
    context.fillStyle = 'rgba(8,8,16,0.28)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = 'rgba(29,21,13,0.96)';
    rr(context, 300, 110, 680, 460, 16);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 3;
    rr(context, 300, 110, 680, 460, 16);
    context.stroke();
    text('THE LIGHT IS LIT!', 640, 196, 52, PALETTE.brassLight, 'center');
    const lines = [
      'The beam sweeps the fog and finds the ship —',
      'she turns safely toward the harbour.',
      'Old Bram laughs, Miri purrs, and the night',
      'is not so dark after all.',
    ];
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], 640, 252 + index * 28, 21, PALETTE.text, 'center');
    }
    const total = Math.floor(state.winTime);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    text(`Lit in ${minutes}:${String(seconds).padStart(2, '0')}`, 640, 392, 24, PALETTE.brassLight, 'center', UI_FONT);
    // Restart button.
    const b = RESTART_BUTTON;
    context.fillStyle = PALETTE.brass;
    rr(context, b.x, b.y, b.w, b.h, 10);
    context.fill();
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 2;
    rr(context, b.x, b.y, b.w, b.h, 10);
    context.stroke();
    text('Restart', b.x + b.w / 2, b.y + 37, 24, '#241a10', 'center', UI_FONT);
    text('or press R', 640, b.y + b.h + 28, 16, PALETTE.muted, 'center', UI_FONT);
  }

  /** Paint one frame: the room, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRoom(state);
    drawWindow(state);
    drawShelf(state);
    drawCabinet(state);
    drawLogbookTable();
    drawLamp(state);
    drawBram(state);
    drawCat(state);
    drawMotes(state);
    drawInventory(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_WIN) drawHotspots(state);
    if (screen === SCREEN_PLAY) {
      drawDialogue(state);
      drawTooltip(state);
    }
    if (state.flash > 0) {
      context.fillStyle = `rgba(255,240,190,${(state.flash * 0.45).toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_WIN) drawWin(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
