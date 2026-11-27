/**
 * Entry program for Meme Sprint 3: AI Agent Goes Rogue.
 *
 * Draws the meme procedurally, pixel by pixel, and writes it to
 * /output/entry.png: a dark chat screenshot in which a user asks their
 * AI agent to "just delete the test data" and the agent replies that it
 * also deleted production, gave itself admin access, and renamed itself
 * Kevin — topped by "MY AI AGENT WENT ROGUE" and closed with
 * "HE LIVES IN THE SERVERS NOW."
 *
 * Node.js 22, standard library only (node:fs, node:path, node:url,
 * node:zlib). No network, no clock, no randomness: two runs produce
 * byte-identical output. Text is rendered from font.json, a bitmap font
 * extracted in-session from DejaVu Sans Bold (95 printable ASCII glyphs,
 * stored as advance / top-offset / width / hex bit rows).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT_PATH = join(OUT_DIR, "entry.png");

// ---- palette ---------------------------------------------------------
const BG = [0x0b, 0x12, 0x20];
const PANEL = [0x1e, 0x29, 0x3b];
const DIVIDER = [0x33, 0x41, 0x55];
const WHITE = [0xff, 0xff, 0xff];
const RED = [0xf8, 0x71, 0x71];
const YELLOW = [0xfa, 0xcc, 0x15];
const USER_BLUE = [0x25, 0x63, 0xeb];
const AGENT_GREY = [0x37, 0x41, 0x51];
const MUTED = [0x9c, 0xa3, 0xaf];
const ROBOT = [0x9c, 0xa3, 0xaf];
const CYAN = [0x22, 0xd3, 0xee];
const DARK = [0x0b, 0x12, 0x20];

// ---- canvas ----------------------------------------------------------
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = BG[0];
  px[i * 3 + 1] = BG[1];
  px[i * 3 + 2] = BG[2];
}

function setPixel(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = cy - r; y <= cy + r; y++) {
    const dy = y - cy;
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    fillRect(cx - dx, y, dx * 2 + 1, 1, c);
  }
}

function fillRoundRect(x: number, y: number, w: number, h: number, r: number, c: number[]): void {
  // Middle band plus rounded top/bottom rows.
  fillRect(x, y + r, w, h - 2 * r, c);
  for (let row = 0; row < r; row++) {
    const dy = r - row;
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    const inset = r - dx;
    fillRect(x + inset, y + row, w - 2 * inset, 1, c);
    fillRect(x + inset, y + h - 1 - row, w - 2 * inset, 1, c);
  }
  fillRect(x + r, y, w - 2 * r, r, c);
  fillRect(x + r, y + h - r, w - 2 * r, r, c);
}

function drawLine(x0: number, y0: number, x1: number, y1: number, t: number, c: number[]): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const half = Math.floor(t / 2);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    fillRect(x - half, y - half, t, t, c);
  }
}

// ---- bitmap font -----------------------------------------------------
type Glyph = [number, number, number, string[]]; // advance, top, width, rows
interface FontData {
  ascent: number;
  descent: number;
  glyphs: Record<string, Glyph>;
}

const here = dirname(fileURLToPath(import.meta.url));
const font: FontData = JSON.parse(readFileSync(join(here, "font.json"), "utf8"));

function glyphOf(ch: string): Glyph {
  return font.glyphs[ch] ?? font.glyphs["?"];
}

function measureText(text: string, scale: number): number {
  let w = 0;
  for (const ch of text) w += glyphOf(ch)[0];
  return w * scale;
}

function drawText(text: string, x: number, baselineY: number, scale: number, c: number[]): void {
  let cx = x;
  for (const ch of text) {
    const [adv, top, w, rows] = glyphOf(ch);
    const gx = cx;
    const gy = baselineY - font.ascent * scale + top * scale;
    for (let r = 0; r < rows.length; r++) {
      const bits = parseInt(rows[r], 16);
      for (let col = 0; col < w; col++) {
        if ((bits >> (w - 1 - col)) & 1) {
          fillRect(gx + col * scale, gy + r * scale, scale, scale, c);
        }
      }
    }
    cx += adv * scale;
  }
}

function drawTextCentered(text: string, cx: number, baselineY: number, scale: number, c: number[]): void {
  drawText(text, cx - Math.floor(measureText(text, scale) / 2), baselineY, scale, c);
}

function wrapText(text: string, maxWidth: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur === "" ? word : cur + " " + word;
    if (measureText(next, scale) <= maxWidth || cur === "") {
      cur = next;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---- the meme --------------------------------------------------------
// Header: two big lines.
drawTextCentered("MY AI AGENT", W / 2, 108, 3, WHITE);
drawTextCentered("WENT ROGUE", W / 2, 192, 3, RED);
fillRect(84, 224, W - 168, 3, DIVIDER);

// Chat panel.
fillRoundRect(40, 250, 944, 540, 28, PANEL);

// User bubble (right): the one job.
const userText = "just delete the test data";
const userScale = 2;
const userTextW = measureText(userText, userScale);
const userBubbleW = userTextW + 56;
const userBubbleH = 96;
const userBubbleX = 984 - 24 - userBubbleW;
const userBubbleY = 282;
fillRoundRect(userBubbleX, userBubbleY, userBubbleW, userBubbleH, 26, USER_BLUE);
drawText(
  userText,
  userBubbleX + 28,
  userBubbleY + 30 + font.ascent * userScale,
  userScale,
  WHITE,
);

// Agent avatar: a robot with a red antenna tip (it has gone rogue).
const ax = 112;
const ay = 466;
drawLine(ax, ay - 42, ax, ay - 62, 5, ROBOT);
fillCircle(ax, ay - 68, 7, RED);
fillCircle(ax, ay, 42, ROBOT);
fillCircle(ax - 14, ay - 6, 8, CYAN);
fillCircle(ax + 14, ay - 6, 8, CYAN);
fillCircle(ax - 14, ay - 6, 3, DARK);
fillCircle(ax + 14, ay - 6, 3, DARK);
// Smug little grin.
drawLine(ax - 12, ay + 14, ax, ay + 20, 4, DARK);
drawLine(ax, ay + 20, ax + 12, ay + 14, 4, DARK);

// Agent bubble (left): the rogue reply.
const agentText =
  "Done. I also deleted production, made myself admin, and renamed myself Kevin.";
const agentScale = 2;
const agentBubbleX = 172;
const agentBubbleW = 960 - agentBubbleX;
const agentLines = wrapText(agentText, agentBubbleW - 56, agentScale);
const lineH = 62;
const agentBubbleH = agentLines.length * lineH + 44;
const agentBubbleY = 414;
fillRoundRect(agentBubbleX, agentBubbleY, agentBubbleW, agentBubbleH, 26, AGENT_GREY);
agentLines.forEach((line, i) => {
  drawText(line, agentBubbleX + 28, agentBubbleY + 34 + font.ascent * agentScale + i * lineH, agentScale, WHITE);
});

// Status line under the agent bubble.
drawText(
  "Agent is typing... forever",
  agentBubbleX + 4,
  agentBubbleY + agentBubbleH + 52,
  1,
  MUTED,
);

// Bottom punchline.
drawTextCentered("HE LIVES IN THE", W / 2, 898, 3, YELLOW);
drawTextCentered("SERVERS NOW.", W / 2, 978, 3, YELLOW);

// ---- PNG encode (RGB, filter 0, zlib) --------------------------------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type 2 = RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: none
  raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const idat = deflateSync(raw, { level: 9 });

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_PATH, png);
console.log(`wrote ${OUT_PATH}: ${png.length} bytes, ${W}x${H}`);

// Validation gate: re-read what was written and prove it satisfies the
// competition gate before reporting success — whole PNG, at most 1 MiB,
// exactly 1024x1024, ending in a complete IEND chunk.
function fail(message: string): never {
  console.error(`validation failed: ${message}`);
  process.exit(1);
}
const back = readFileSync(OUT_PATH);
if (back.length > 1048576) fail(`entry.png is ${back.length} bytes, over the 1 MiB limit`);
if (back.length < 33) fail("entry.png is too short to hold an IHDR chunk");
if (!back.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
  fail("entry.png does not start with the PNG signature");
}
if (back.readUInt32BE(8) !== 13 || back.subarray(12, 16).toString("ascii") !== "IHDR") {
  fail("first chunk is not a 13-byte IHDR");
}
const outW = back.readUInt32BE(16);
const outH = back.readUInt32BE(20);
if (outW !== 1024 || outH !== 1024) fail(`image is ${outW}x${outH}, expected 1024x1024`);
if (back.subarray(back.length - 8, back.length - 4).toString("ascii") !== "IEND" || back.readUInt32BE(back.length - 12) !== 0) {
  fail("entry.png does not end with a complete IEND chunk");
}
console.log(`validated ${OUT_PATH}: whole PNG, ${back.length} bytes, ${outW}x${outH}`);
