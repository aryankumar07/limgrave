export type Pixel = { x: number; y: number; size: number; alpha: number; life: number; maxLife: number };
type Pt = { x: number; y: number };

const MIN_SPEED = 40; // px/s
const SPACING = 6; // px travelled per pixel
const MAX_PER_CALL = 12;
const BASE = 11; // px
const SIZE_MIN = 0.8;
const SIZE_MAX = 2.6;
const STRAY = 0.15;
const STRAY_DIST = 30;

function pixel(x: number, y: number, rand: () => number, sizeMul = 1): Pixel {
  const maxLife = 0.6 + rand() * 0.5;
  return {
    x,
    y,
    size: BASE * (SIZE_MIN + rand() * (SIZE_MAX - SIZE_MIN)) * sizeMul,
    alpha: 0.25 + rand() * 0.45,
    life: maxLife,
    maxLife,
  };
}

/** Pixels dropped along the cursor's path for one frame. */
export function emitAlong(from: Pt, to: Pt, speed: number, rand: () => number): Pixel[] {
  if (speed < MIN_SPEED) return [];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const count = Math.min(MAX_PER_CALL, Math.max(1, Math.floor(dist / SPACING)));
  const nx = dist ? -dy / dist : 0;
  const ny = dist ? dx / dist : 0;
  const out: Pixel[] = [];
  for (let i = 0; i < count; i++) {
    const t = rand();
    const side = rand() < STRAY ? (rand() * 2 - 1) * STRAY_DIST : (rand() * 2 - 1) * 4;
    out.push(pixel(from.x + dx * t + nx * side, from.y + dy * t + ny * side, rand));
  }
  return out;
}

/** A ring of pixels for a click. */
export function burst(x: number, y: number, rand: () => number): Pixel[] {
  return Array.from({ length: 60 }, () => {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 90;
    return pixel(x + Math.cos(a) * r, y + Math.sin(a) * r, rand, 0.8);
  });
}

/** Advance by dt seconds: fade alpha with remaining life and drop dead pixels. */
export function stepPixels(ps: Pixel[], dt: number): Pixel[] {
  const out: Pixel[] = [];
  for (const p of ps) {
    const life = p.life - dt;
    if (life <= 0) continue;
    out.push({ ...p, life, alpha: p.alpha * (life / p.life) });
  }
  return out;
}
