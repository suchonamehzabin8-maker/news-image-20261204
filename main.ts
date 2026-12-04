// THE WORLD TODAY - Friday 4 December 2026
// A broadsheet front page drawn entirely in code: RGB raster canvas,
// hand-made 5x7 bitmap font, hand-written PNG encoder (node:zlib + CRC32).
// Node standard library only. Fully deterministic: no clock, no randomness.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---------- canvas ----------
const px = new Uint8Array(W * H * 3);

type C = readonly [number, number, number];
const PAPER: C = [246, 238, 216];
const PANEL: C = [255, 253, 245];
const INK: C = [17, 17, 17];
const RED: C = [185, 28, 28];
const DARKRED: C = [140, 20, 20];
const BLUE: C = [30, 58, 95];
const MIDBLUE: C = [52, 102, 154];
const SKY: C = [168, 200, 225];
const DAWN: C = [247, 199, 120];
const GOLD: C = [201, 162, 39];
const GREEN: C = [44, 122, 62];
const TEAL: C = [22, 112, 112];
const GREY: C = [85, 80, 70];
const LIGHT: C = [232, 222, 196];
const WHITE: C = [255, 255, 255];
const RIVER: C = [86, 140, 180];
const SAND: C = [214, 196, 152];

function setP(x: number, y: number, c: C): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: C): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setP(i, j, c);
}
function strokeRect(x: number, y: number, w: number, h: number, c: C, t = 2): void {
  fillRect(x, y, w, t, c); fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
}
function fillCircle(cx: number, cy: number, r: number, c: C): void {
  for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) {
    const dx = i - cx, dy = j - cy;
    if (dx * dx + dy * dy <= r * r) setP(i, j, c);
  }
}
function strokeCircle(cx: number, cy: number, r: number, c: C, t = 2): void {
  for (let j = cy - r - t; j <= cy + r + t; j++) for (let i = cx - r - t; i <= cx + r + t; i++) {
    const dx = i - cx, dy = j - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= r && d > r - t) setP(i, j, c);
  }
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: C): void {
  for (let j = cy - ry; j <= cy + ry; j++) for (let i = cx - rx; i <= cx + rx; i++) {
    const dx = (i - cx) / rx, dy = (j - cy) / ry;
    if (dx * dx + dy * dy <= 1) setP(i, j, c);
  }
}
function line(x1: number, y1: number, x2: number, y2: number, c: C, t = 2): void {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x1 + (x2 - x1) * s / steps);
    const y = Math.round(y1 + (y2 - y1) * s / steps);
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: C): void {
  const minX = Math.min(x1, x2, x3), maxX = Math.max(x1, x2, x3);
  const minY = Math.min(y1, y2, y3), maxY = Math.max(y1, y2, y3);
  const area = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1);
  if (area === 0) return;
  for (let j = minY; j <= maxY; j++) for (let i = minX; i <= maxX; i++) {
    const a = ((x2 - i) * (y3 - j) - (x3 - i) * (y2 - j)) / area;
    const b = ((x3 - i) * (y1 - j) - (x1 - i) * (y3 - j)) / area;
    const d = 1 - a - b;
    if (a >= 0 && b >= 0 && d >= 0) setP(i, j, c);
  }
}
function halfDome(cx: number, baseY: number, r: number, c: C): void {
  for (let j = baseY - r; j <= baseY; j++) for (let i = cx - r; i <= cx + r; i++) {
    const dx = i - cx, dy = j - baseY;
    if (dx * dx + dy * dy <= r * r && j <= baseY) setP(i, j, c);
  }
}

// ---------- 5x7 bitmap font ----------
const FONT: Record<string, string[]> = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  D: ['11100','10010','10001','10001','10001','10010','11100'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01110','10001','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['01110','00100','00100','00100','00100','00100','01110'],
  J: ['00111','00010','00010','00010','00010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','10101','01010'],
  X: ['10001','01010','00100','00100','00100','01010','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00110','01000','10000','11111'],
  '3': ['11111','00010','00100','00010','00001','10001','01110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['00110','01000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00010','01100'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  '.': ['00000','00000','00000','00000','00000','01100','01100'],
  ',': ['00000','00000','00000','00000','01100','00100','01000'],
  "'": ['00100','00100','01000','00000','00000','00000','00000'],
  '-': ['00000','00000','00000','01110','00000','00000','00000'],
  ':': ['00000','01100','01100','00000','01100','01100','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '%': ['11001','11010','00010','00100','01000','01011','10011'],
  '+': ['00000','00100','00100','01110','00100','00100','00000'],
  '$': ['00100','01111','10100','01110','00101','11110','00100'],
  ';': ['00000','01100','01100','00000','01100','00100','01000'],
  '>': ['01000','00100','00010','00001','00010','00100','01000'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00110','00100','00000','00100'],
  '(': ['00010','00100','01000','01000','01000','00100','00010'],
  ')': ['01000','00100','00010','00010','00010','00100','01000'],
  '&': ['01100','10010','10100','01000','10101','10010','01101'],
  '*': ['00000','10101','01110','11111','01110','10101','00000'],
};

function textW(s: string, scale: number): number {
  if (s.length === 0) return 0;
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: C, bold = false): void {
  const up = s.toUpperCase();
  for (let n = 0; n < up.length; n++) {
    const g = FONT[up[n]!] ?? FONT['?']!;
    const gx = x + n * 6 * scale;
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r]![col] === '1') {
        fillRect(gx + col * scale, y + r * scale, scale, scale, c);
        if (bold) fillRect(gx + col * scale + 1, y + r * scale, scale, scale, c);
      }
    }
  }
}
function drawCenter(cx: number, y: number, s: string, scale: number, c: C, bold = false): void {
  drawText(cx - Math.floor(textW(s, scale) / 2), y, s, scale, c, bold);
}
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.toUpperCase().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textW(trial, scale) <= maxW) cur = trial;
    else { if (cur !== '') lines.push(cur); cur = w; }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawWrap(x: number, y: number, s: string, scale: number, c: C, maxW: number, lineH: number, bold = false): number {
  const lines = wrap(s, scale, maxW);
  lines.forEach((ln, i) => drawText(x, y + i * lineH, ln, scale, c, bold));
  return y + lines.length * lineH;
}

// ---------- panel helpers ----------
function panel(x: number, y: number, w: number, h: number, accent: C): void {
  fillRect(x, y, w, h, PANEL);
  strokeRect(x, y, w, h, INK, 2);
  fillRect(x, y, w, 6, accent);
}
function kicker(x: number, y: number, s: string, c: C): void {
  fillRect(x, y + 1, 10, 10, c);
  drawText(x + 16, y, s, 2, c, true);
}

// ---------- page ----------
fillRect(0, 0, W, H, PAPER);
strokeRect(10, 10, W - 20, H - 20, INK, 3);
strokeRect(18, 18, W - 36, H - 36, INK, 1);

// Masthead
fillRect(32, 24, W - 64, 4, RED);
drawCenter(512, 34, 'THE WORLD TODAY', 7, INK, true);
fillRect(32, 90, W - 64, 42, RED);
drawCenter(512, 98, 'FRIDAY 4 DECEMBER 2026', 4, WHITE, true);
drawCenter(512, 140, "THE WORLD'S NEWS IN ONE PAGE", 2, GREY, true);
fillRect(32, 162, W - 64, 3, INK);

// ---------- LEAD: Kim comes home ----------
panel(32, 170, 960, 220, RED);
kicker(48, 182, 'ASIA - CHINA AND NORTH KOREA', RED);
drawText(48, 200, "KIM'S TRAIN CROSSES HOME", 5, INK, true);
drawText(48, 242, "NORTH KOREA'S LEADER RETURNS HOME FROM BEIJING STATE VISIT.", 2, INK);
drawText(48, 260, "XI JINPING PLEDGES 'STEADFAST SUPPORT' AFTER SUMMIT AND TIANJIN TOUR.", 2, INK);

// lead visual: dawn, skyline, bridge, train, river
const vx = 48, vy = 282, vw = 928, vh = 100;
fillRect(vx, vy, vw, vh, SKY);
fillRect(vx, vy + 50, vw, 18, DAWN);
fillCircle(vx + 660, vy + 34, 16, GOLD);
fillCircle(vx + 660, vy + 34, 11, DAWN);
// Beijing skyline (left)
const skyH = [22, 32, 18, 34, 26, 20, 28];
skyH.forEach((hh, i) => {
  fillRect(vx + 8 + i * 26, vy + 68 - hh, 20, hh, BLUE);
  fillRect(vx + 12 + i * 26, vy + 74 - hh, 4, 4, GOLD);
});
// Pyongyang skyline (right, smaller)
[18, 26, 16].forEach((hh, i) => fillRect(vx + 812 + i * 30, vy + 68 - hh, 22, hh, BLUE));
// river
fillRect(vx, vy + 80, vw, 20, RIVER);
for (let i = 0; i < 22; i++) fillRect(vx + 14 + i * 42, vy + 86 + (i % 2) * 6, 18, 2, WHITE);
// bridge deck + pillars + truss
fillRect(vx, vy + 68, vw, 5, INK);
[120, 360, 600, 840].forEach((off) => fillRect(vx + off, vy + 73, 8, 14, INK));
for (let i = 0; i < 12; i++) {
  line(vx + i * 78, vy + 68, vx + i * 78 + 39, vy + 48, INK, 2);
  line(vx + i * 78 + 39, vy + 48, vx + i * 78 + 78, vy + 68, INK, 2);
}
fillRect(vx, vy + 46, vw, 3, INK);
// train: locomotive + 3 cars crossing centre
const ty = vy + 50;
fillRect(vx + 330, ty, 52, 18, DARKRED);
fillRect(vx + 338, ty - 8, 24, 8, DARKRED);
fillRect(vx + 342, ty + 4, 8, 6, GOLD);
for (let car = 0; car < 3; car++) {
  const cxp = vx + 386 + car * 66;
  fillRect(cxp, ty, 60, 18, BLUE);
  for (let wn = 0; wn < 4; wn++) fillRect(cxp + 6 + wn * 14, ty + 5, 8, 7, GOLD);
}
fillCircle(vx + 342, ty + 20, 4, INK); fillCircle(vx + 372, ty + 20, 4, INK);
for (let car = 0; car < 3; car++) { fillCircle(vx + 396 + car * 66, ty + 20, 4, INK); fillCircle(vx + 436 + car * 66, ty + 20, 4, INK); }
// route dots + labels (labels get sky backing so skyline/sun never clash)
line(vx + 90, vy + 12, vx + 470, vy + 12, RED, 3);
line(vx + 470, vy + 12, vx + 850, vy + 12, RED, 3);
fillCircle(vx + 90, vy + 12, 6, RED); fillCircle(vx + 470, vy + 12, 6, RED); fillCircle(vx + 850, vy + 12, 6, RED);
[['BEIJING', 90], ['TIANJIN', 470], ['PYONGYANG', 850]].forEach(([label, off]) => {
  const w = textW(label as string, 2);
  fillRect(vx + (off as number) - Math.floor(w / 2) - 4, vy + 21, w + 8, 17, SKY);
  drawCenter(vx + (off as number), vy + 23, label as string, 2, BLUE, true);
});
fillRect(vx + 556, vy + 82, textW('YALU RIVER', 2) + 8, 17, RIVER);
drawText(vx + 560, vy + 84, 'YALU RIVER', 2, WHITE, true);
strokeRect(vx, vy, vw, vh, INK, 2);

// ---------- ROW 2: Israel + Ukraine ----------
const r2y = 398, r2h = 204;
// Israel
panel(32, r2y, 472, r2h, BLUE);
kicker(48, r2y + 12, 'MIDDLE EAST - ISRAEL', BLUE);
drawText(48, r2y + 30, 'EISENKOT RACES', 4, INK, true);
drawText(48, r2y + 64, 'SUNDAY DEADLINE', 4, INK, true);
drawWrap(48, r2y + 102, "Bid to replace Netanyahu revives as Bennett's six lawmakers defect. Bloc holds 48 of 120 seats.", 2, INK, 440, 17);
// visual: countdown box + knesset + seat bar
fillRect(48, r2y + 158, 132, 30, RED);
drawCenter(114, r2y + 166, 'SUN 6 DEC', 2, WHITE, true);
// knesset building
tri(192, r2y + 172, 292, r2y + 172, 242, r2y + 158, BLUE);
fillRect(192, r2y + 172, 100, 20, SAND);
for (let i = 0; i < 5; i++) fillRect(202 + i * 18, r2y + 176, 5, 12, BLUE);
// seat bar: 48 filled of 120, tick at 61
fillRect(306, r2y + 162, 182, 14, LIGHT);
fillRect(306, r2y + 162, 73, 14, RED);
fillRect(306 + 92, r2y + 158, 3, 22, INK);
drawText(306, r2y + 180, '48/120', 2, INK, true);
drawText(404, r2y + 180, 'NEED 61', 2, INK, true);

// Ukraine
panel(520, r2y, 472, r2h, RED);
kicker(536, r2y + 12, 'EUROPE - UKRAINE', RED);
drawText(536, r2y + 28, 'KYIV HIT FOR', 4, INK, true);
drawText(536, r2y + 60, 'THIRD DAY', 4, INK, true);
drawText(536, r2y + 92, "MALL STRIKE KILLS 4. RUSSIA'S", 2, INK);
drawText(536, r2y + 107, 'RASSVET SATELLITES NOW 48,', 2, INK);
drawText(536, r2y + 122, 'GUIDING DRONES. POLAND WARNS', 2, INK);
drawText(536, r2y + 137, 'NATO AIR DEFENCE TOO THIN.', 2, INK);
// visual: skyline + shield + satellites
const ux = 536, uy = r2y + 156;
[26, 38, 20, 32, 24].forEach((hh, i) => {
  fillRect(ux + i * 32, uy + 42 - hh, 25, hh, BLUE);
  fillRect(ux + 6 + i * 32, uy + 46 - hh, 5, 5, GOLD);
  fillRect(ux + 15 + i * 32, uy + 52 - hh, 5, 5, GOLD);
});
// strike burst over the skyline
fillCircle(ux + 66, uy + 8, 6, RED);
line(ux + 66, uy - 2, ux + 66, uy + 4, RED, 2);
line(ux + 56, uy + 8, ux + 60, uy + 8, RED, 2);
line(ux + 72, uy + 8, ux + 76, uy + 8, RED, 2);
// guidance lines first, labels drawn over them with backing
line(ux + 286, uy + 10, ux + 110, uy + 40, RED, 1);
line(ux + 382, uy + 8, ux + 130, uy + 40, RED, 1);
// shield with NATO inside
fillRect(ux + 188, uy + 2, 52, 20, TEAL);
tri(ux + 188, uy + 22, ux + 240, uy + 22, ux + 214, uy + 38, TEAL);
drawCenter(ux + 214, uy + 5, 'NATO', 2, WHITE, true);
// satellites (bigger)
[[262, 2], [310, 10], [358, 0], [406, 8]].forEach(([ox, oy]) => {
  fillRect(ux + ox, uy + oy, 14, 9, GOLD);
  fillRect(ux + ox - 11, uy + oy + 2, 10, 6, MIDBLUE);
  fillRect(ux + ox + 15, uy + oy + 2, 10, 6, MIDBLUE);
});
fillRect(ux + 262, uy + 23, textW('RASSVET 48', 2) + 8, 17, PANEL);
drawText(ux + 266, uy + 25, 'RASSVET 48', 2, RED, true);

// ---------- INDIA strip ----------
const iy = 610;
panel(32, iy, 960, 104, GREEN);
kicker(48, iy + 10, 'SOUTH ASIA - INDIA', GREEN);
drawText(48, iy + 26, "WOMEN'S RESERVATION CLEARS PARLIAMENT", 3, INK, true);
drawWrap(48, iy + 52, 'Rajya Sabha passes delimitation bills 177-65. 33% of seats for women; battle moves to states.', 2, INK, 640, 17);
// visual: dome + seat chart (right)
halfDome(792, iy + 72, 32, BLUE);
fillRect(788, iy + 32, 8, 12, GOLD);
fillRect(752, iy + 72, 80, 6, BLUE);
for (let i = 0; i < 4; i++) fillRect(758 + i * 19, iy + 78, 6, 12, BLUE);
fillRect(852, iy + 42, 120, 16, LIGHT);
fillRect(852, iy + 42, 40, 16, GREEN);
drawText(852, iy + 62, '33% WOMEN', 2, GREEN, true);
drawText(852, iy + 80, '177-65', 2, INK, true);

// ---------- FOUR SMALL PANELS ----------
const sy = 722, sh = 158, sw = 228;
const small: { k: string; h1: string; h2: string; s: string; a: C }[] = [
  { k: 'NORWAY', h1: 'PEACE PRIZE', h2: 'CHIEF OUSTED', s: "Trump calls ouster proof prize is 'politically controlled'.", a: GOLD },
  { k: 'TECH - USA', h1: 'HUANG: CHIPS', h2: 'SMUGGLED TO CHINA', s: 'Nvidia chief tells US Senate AI chips diverted via supply chains.', a: BLUE },
  { k: 'CANADA', h1: 'CANADA TO MISS', h2: 'CLIMATE TARGETS', s: 'Carney unveils new plan, admits emissions goals out of reach.', a: GREEN },
  { k: 'VATICAN', h1: 'PANEL: CHURCH', h2: "'GASLIT' VICTIMS", s: 'Report finds nuns and friars abused by superiors worldwide.', a: RED },
];
small.forEach((p, i) => {
  const x = 32 + i * (sw + 16);
  panel(x, sy, sw, sh, p.a);
  // compact icon in the kicker row, top-right (headline starts below it)
  const icx = x + sw - 30, icy = sy + 23;
  if (i === 0) { // medal
    tri(icx - 10, icy - 14, icx - 2, icy - 14, icx - 6, icy - 3, RED);
    tri(icx + 2, icy - 14, icx + 10, icy - 14, icx + 6, icy - 3, BLUE);
    fillCircle(icx, icy + 6, 11, GOLD);
    strokeCircle(icx, icy + 6, 11, INK, 2);
    fillCircle(icx, icy + 6, 4, DAWN);
  } else if (i === 1) { // chip
    fillRect(icx - 11, icy - 9, 22, 22, BLUE);
    fillRect(icx - 5, icy - 3, 10, 10, GOLD);
    for (let pin = 0; pin < 3; pin++) {
      fillRect(icx - 8 + pin * 7, icy - 14, 3, 5, INK);
      fillRect(icx - 8 + pin * 7, icy + 13, 3, 5, INK);
      fillRect(icx - 16, icy - 6 + pin * 7, 5, 3, INK);
      fillRect(icx + 11, icy - 6 + pin * 7, 5, 3, INK);
    }
  } else if (i === 2) { // thermometer + leaf
    fillRect(icx - 8, icy - 14, 7, 24, WHITE);
    strokeRect(icx - 8, icy - 14, 7, 24, INK, 2);
    fillRect(icx - 6, icy - 2, 3, 10, RED);
    fillCircle(icx - 4, icy + 12, 7, RED);
    fillEllipse(icx + 10, icy - 8, 8, 5, GREEN);
  } else { // vatican dome
    halfDome(icx, icy + 6, 13, BLUE);
    fillRect(icx - 2, icy - 14, 4, 9, GOLD);
    fillRect(icx - 15, icy + 6, 30, 4, BLUE);
    for (let col = 0; col < 3; col++) fillRect(icx - 11 + col * 9, icy + 10, 4, 8, BLUE);
  }
  kicker(x + 12, sy + 12, p.k, p.a === GOLD ? [150, 115, 10] : p.a);
  drawText(x + 12, sy + 44, p.h1, 2, INK, true);
  drawText(x + 12, sy + 61, p.h2, 2, INK, true);
  drawWrap(x + 12, sy + 81, p.s, 2, INK, sw - 24, 15);
});

// ---------- TICKER ----------
const tiy = 888;
fillRect(32, tiy, 960, 84, BLUE);
drawText(44, tiy + 5, 'ALSO TODAY', 2, GOLD, true);
drawWrap(44, tiy + 23, 'Sharif in Tehran for ECO summit - Turkey 5.5 quake shakes Corum - Prince Harry loses state security fight - Hasina delays Bangladesh return - Gukesh draws Game 7 in Geneva - UAE quits Sudan Quad - UN seeks $2.8bn for Horn of Africa hunger - Bombardier jet fastest since Concorde', 2, WHITE, 936, 15);

// ---------- FOOTER ----------
drawCenter(512, 978, 'FRIDAY 4 DECEMBER 2026 - ALL STORIES REPORTED 4 DECEMBER 2026', 2, INK, true);

// ---------- PNG encoder ----------
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePng());
