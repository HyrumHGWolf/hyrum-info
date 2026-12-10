/**
 * Tiny equirectangular planet maps generated on the client.
 * One texture per body — low GPU cost, no network assets, each world unique.
 */
import * as THREE from "three";

type Rgb = [number, number, number];

const CACHE_REV = 5;

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function noise2(x: number, y: number, seed: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi * 19.1 + yi * 47.3 + seed);
  const b = hash((xi + 1) * 19.1 + yi * 47.3 + seed);
  const c = hash(xi * 19.1 + (yi + 1) * 47.3 + seed);
  const d = hash((xi + 1) * 19.1 + (yi + 1) * 47.3 + seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, seed: number, octaves = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2(x * freq, y * freq, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

/** Ridged multifractal — good for canyons, ice cracks, veins. */
function ridged(x: number, y: number, seed: number, octaves = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise2(x * freq, y * freq, seed + i * 19) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return sum / norm;
}

function warp(
  x: number,
  y: number,
  seed: number,
  strength = 0.35
): [number, number] {
  const wx = fbm(x * 1.4, y * 1.4, seed, 3);
  const wy = fbm(x * 1.4 + 40, y * 1.4 + 17, seed + 5, 3);
  return [x + (wx - 0.5) * strength, y + (wy - 0.5) * strength];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function clampRgb(c: Rgb): Rgb {
  return [
    Math.max(0, Math.min(255, c[0] | 0)),
    Math.max(0, Math.min(255, c[1] | 0)),
    Math.max(0, Math.min(255, c[2] | 0)),
  ];
}

function shade(c: Rgb, mul: number): Rgb {
  return clampRgb([c[0] * mul, c[1] * mul, c[2] * mul]);
}

/** Soft polar darkening so equirect maps read rounder on a sphere. */
function limb(v: number) {
  const edge = Math.abs(v * 2 - 1);
  return 1 - edge * edge * 0.22;
}

function paint(
  kind: string,
  seed: number
): (u: number, v: number) => Rgb {
  switch (kind) {
    case "mission": {
      // Utah earth — Wasatch sandstone dunes + canyon ridges
      const deep: Rgb = [86, 52, 34];
      const dune: Rgb = [196, 148, 96];
      const crest: Rgb = [236, 204, 158];
      const shadow: Rgb = [110, 70, 44];
      return (u, v) => {
        const [x, y] = warp(u * 5.5, v * 3.2, seed, 0.55);
        const dunes = fbm(x, y * 1.6, seed, 5);
        const canyons = ridged(x * 1.4, y * 0.9, seed + 2, 4);
        let c = mix(deep, dune, dunes);
        c = mix(c, shadow, canyons * 0.55);
        c = mix(c, crest, Math.pow(dunes, 2.2) * 0.55);
        return shade(c, limb(v));
      };
    }
    case "byu": {
      // Academic navy — marble, white veins, faint Y mark, campus greens
      const ink: Rgb = [14, 28, 68];
      const base: Rgb = [42, 86, 158];
      const stone: Rgb = [120, 158, 210];
      const vein: Rgb = [228, 236, 248];
      const lawn: Rgb = [72, 140, 92];
      const page: Rgb = [210, 198, 160];
      return (u, v) => {
        const [x, y] = warp(u * 4.2, v * 2.4, seed, 0.4);
        const n = fbm(x, y, seed, 5);
        const veins = Math.pow(
          1 - Math.abs(ridged(x * 1.8, y * 1.2, seed + 4) - 0.55) * 2,
          3
        );
        const lines = Math.pow(
          Math.abs(Math.sin(y * 38 + n * 2)),
          12
        );
        // Soft Y: stem + two arms
        const cx = u - 0.52;
        const cy = v - 0.48;
        const stem = Math.exp(-Math.pow(cx * 28, 2) - Math.pow((cy - 0.08) * 14, 2));
        const armL = Math.exp(
          -Math.pow((cx + cy * 0.7) * 22, 2) - Math.pow((cy + 0.06) * 18, 2)
        );
        const armR = Math.exp(
          -Math.pow((cx - cy * 0.7) * 22, 2) - Math.pow((cy + 0.06) * 18, 2)
        );
        const yMark = Math.max(stem, armL * 0.85, armR * 0.85);
        const greenPatch = fbm(u * 9, v * 5, seed + 21, 3);
        let c = mix(ink, mix(base, stone, n), 0.5 + n * 0.5);
        c = mix(c, vein, veins * 0.75);
        c = mix(c, page, lines * 0.22);
        if (greenPatch > 0.68) c = mix(c, lawn, (greenPatch - 0.68) * 1.4);
        c = mix(c, vein, yMark * 0.55);
        return shade(c, limb(v) * (0.92 + n * 0.1));
      };
    }
    case "freemasonry": {
      // Lodge navy + ceremonial gold flecks / compass arcs
      const slate: Rgb = [18, 28, 52];
      const mid: Rgb = [42, 56, 88];
      const gold: Rgb = [201, 162, 39];
      const bright: Rgb = [255, 230, 140];
      return (u, v) => {
        const n = fbm(u * 3.8, v * 2.2, seed, 4);
        const grain = fbm(u * 14, v * 7, seed + 8, 2);
        const cx = u - 0.5;
        const cy = v - 0.5;
        const ang = Math.atan2(cy, cx);
        const rad = Math.hypot(cx, cy * 1.6);
        const arc =
          Math.abs(Math.sin(ang * 3 + seed * 0.01)) *
          (1 - Math.abs(rad - 0.28) * 8);
        const fleck = hash(Math.floor(u * 90) + Math.floor(v * 45) * 11 + seed);
        let c = mix(slate, mid, n * 0.85 + grain * 0.15);
        if (arc > 0.48) c = mix(c, gold, Math.min(1, (arc - 0.48) * 1.8));
        if (fleck > 0.92) c = mix(c, bright, 0.8);
        return shade(c, limb(v));
      };
    }
    case "cosmism": {
      // Cosmic indigo nebula — violet gas + luminous cores
      const voidC: Rgb = [14, 10, 48];
      const gas: Rgb = [88, 72, 188];
      const glow: Rgb = [170, 150, 255];
      const hot: Rgb = [236, 228, 255];
      return (u, v) => {
        const [x, y] = warp(u * 3.2, v * 2.1, seed, 0.85);
        const base = fbm(x, y, seed, 5);
        const fil = ridged(x * 1.6 + base, y * 1.3, seed + 3, 4);
        const core = Math.pow(fbm(x * 0.8, y * 0.8, seed + 7, 3), 2.4);
        let c = mix(voidC, gas, base);
        c = mix(c, glow, fil * 0.7);
        c = mix(c, hot, core * 0.9);
        return shade(c, limb(v) * (0.88 + core * 0.2));
      };
    }
    case "christianity": {
      // Candle / scripture gold — parchment land, stained-glass flares, soft cross glow
      const deep: Rgb = [92, 62, 28];
      const sea: Rgb = [168, 124, 58];
      const shelf: Rgb = [198, 158, 88];
      const land: Rgb = [228, 198, 140];
      const high: Rgb = [248, 232, 190];
      const cloud: Rgb = [255, 246, 220];
      const rose: Rgb = [200, 90, 110];
      const glass: Rgb = [90, 140, 200];
      return (u, v) => {
        const [x, y] = warp(u * 3.6, v * 2.2, seed, 0.5);
        const n = fbm(x, y, seed, 5);
        const detail = fbm(x * 2.2, y * 2.2, seed + 2, 3);
        let c: Rgb;
        if (n > 0.56) {
          const t = (n - 0.56) / 0.44;
          c = mix(land, high, t * 0.7 + detail * 0.3);
        } else if (n > 0.48) {
          c = mix(shelf, land, (n - 0.48) / 0.08);
        } else {
          c = mix(deep, sea, n / 0.48);
        }
        const clouds = fbm(u * 5 + 2, v * 2.4, seed + 11, 3);
        if (clouds > 0.64) c = mix(c, cloud, (clouds - 0.64) * 1.5);
        const cx = u - 0.5;
        const cy = v - 0.45;
        const cross =
          Math.exp(-Math.pow(cx * 40, 2) - Math.pow(cy * 12, 2)) +
          Math.exp(-Math.pow(cx * 12, 2) - Math.pow((cy + 0.02) * 36, 2)) * 0.85;
        const shard = fbm(u * 12, v * 8, seed + 30, 2);
        if (shard > 0.72) {
          c = mix(c, shard > 0.86 ? rose : glass, (shard - 0.72) * 1.2);
        }
        c = mix(c, high, cross * 0.45);
        return shade(c, limb(v));
      };
    }
    case "church": {
      // Temple white-stone — granite panels, spire light, soft gold inlay
      const maria: Rgb = [118, 128, 142];
      const highland: Rgb = [210, 218, 228];
      const rim: Rgb = [248, 250, 252];
      const floor: Rgb = [158, 168, 180];
      const gold: Rgb = [220, 190, 120];
      return (u, v) => {
        const n = fbm(u * 6, v * 3.2, seed, 5);
        const panel =
          Math.pow(Math.abs(Math.sin(u * Math.PI * 16)), 10) *
          Math.pow(Math.abs(Math.sin(v * Math.PI * 8)), 8);
        const spire = Math.exp(
          -Math.pow((u - 0.5) * 18, 2) - Math.pow((v - 0.22) * 10, 2)
        );
        const ray = Math.pow(
          Math.max(0, 1 - Math.abs(u - 0.5) * 6),
          3
        ) * Math.pow(Math.max(0, 0.55 - v), 2);
        let c = mix(maria, highland, n);
        c = mix(c, floor, panel * 0.45);
        for (let i = 0; i < 5; i++) {
          const cx = hash(seed + i * 13);
          const cy = 0.2 + hash(seed + i * 29) * 0.6;
          const r = 0.04 + hash(seed + i * 41) * 0.07;
          const d = Math.hypot((u - cx) * 1.6, v - cy);
          if (d < r) {
            const t = d / r;
            if (t > 0.72) c = mix(c, rim, (t - 0.72) / 0.28);
            else c = mix(c, floor, 1 - t / 0.72);
          }
        }
        c = mix(c, rim, spire * 0.7);
        c = mix(c, gold, ray * 0.55 + spire * 0.25);
        return shade(c, limb(v));
      };
    }
    case "noah": {
      // Cryogenic ice giant — cyan bands + frost storm
      const dark: Rgb = [22, 88, 108];
      const mid: Rgb = [74, 196, 220];
      const light: Rgb = [160, 232, 244];
      const ice: Rgb = [220, 248, 255];
      const storm: Rgb = [32, 140, 168];
      return (u, v) => {
        const wobble = fbm(u * 2.5, v * 1.5, seed, 3);
        const band =
          0.5 +
          0.5 *
            Math.sin(
              v * Math.PI * 11 + wobble * 3.2 + Math.sin(u * Math.PI * 2) * 0.4
            );
        const grain = fbm(u * 8, v * 14, seed + 4, 3);
        let c = mix(dark, mix(mid, light, grain), band);
        c = mix(c, ice, Math.pow(band, 3) * 0.4);
        const sx = ((u + 0.18) % 1) - 0.5;
        const sy = v - 0.42;
        const sd = Math.hypot(sx * 2.8, sy * 5.5);
        if (sd < 0.22) {
          const swirl = 0.5 + 0.5 * Math.sin(Math.atan2(sy, sx) * 5 + sd * 20);
          c = mix(c, mix(storm, ice, swirl), 1 - sd / 0.22);
        }
        return shade(c, limb(v));
      };
    }
    case "cryopets": {
      // Soft companion frost — fur bands, collar ring, playful spots
      const deep: Rgb = [54, 108, 138];
      const ice: Rgb = [170, 212, 230];
      const frost: Rgb = [236, 246, 252];
      const blush: Rgb = [220, 168, 188];
      const collar: Rgb = [255, 200, 120];
      return (u, v) => {
        const [x, y] = warp(u * 6, v * 3.2, seed, 0.45);
        const n = fbm(x, y, seed, 5);
        const cracks = ridged(x * 1.8, y * 1.8, seed + 3, 3);
        const fur =
          0.5 +
          0.5 *
            Math.sin(v * Math.PI * 14 + fbm(u * 3, v * 2, seed + 8, 2) * 4);
        const ring = Math.exp(
          -Math.pow(Math.abs(v - 0.55) * 22, 2) -
            Math.pow(Math.sin(u * Math.PI * 2) * 0.15, 2)
        );
        let c = mix(deep, ice, n);
        c = mix(c, frost, Math.pow(n, 1.6) * 0.5);
        c = mix(c, blush, Math.pow(1 - n, 2) * 0.28 + fur * 0.12);
        c = mix(c, deep, cracks * 0.3);
        c = mix(c, mix(ice, frost, fur), fur * 0.22);
        c = mix(c, collar, ring * 0.55);
        for (let i = 0; i < 7; i++) {
          const sx = hash(seed + i * 17);
          const sy = 0.25 + hash(seed + i * 31) * 0.5;
          const d = Math.hypot((u - sx) * 2.2, (v - sy) * 1.4);
          if (d < 0.06) c = mix(c, blush, (1 - d / 0.06) * 0.65);
        }
        return shade(c, limb(v));
      };
    }
    case "hydradao": {
      // Regenerative green-teal — living hydra veins
      const deep: Rgb = [10, 58, 48];
      const body: Rgb = [34, 168, 120];
      const bloom: Rgb = [94, 220, 168];
      const tip: Rgb = [200, 255, 230];
      return (u, v) => {
        const [x, y] = warp(u * 4.2, v * 3.1, seed, 0.7);
        const n = fbm(x, y, seed, 5);
        const veins = ridged(x * 2.2, y * 2.4, seed + 5, 4);
        const pulse = Math.pow(veins, 1.8);
        let c = mix(deep, body, n);
        c = mix(c, bloom, pulse * 0.8);
        c = mix(c, tip, Math.pow(pulse, 2.5) * 0.55);
        return shade(c, limb(v));
      };
    }
    case "dowellbio": {
      // Clinical mint — hex cells, glowing nuclei, spinal meridian
      const deep: Rgb = [16, 58, 52];
      const cell: Rgb = [74, 180, 148];
      const light: Rgb = [168, 232, 208];
      const nucleus: Rgb = [230, 255, 236];
      const tip: Rgb = [120, 255, 200];
      return (u, v) => {
        const [x, y] = warp(u * 7, v * 4, seed, 0.35);
        const n = fbm(x, y, seed, 4);
        const hex =
          Math.max(
            Math.abs(Math.sin(x * 11)),
            Math.abs(Math.sin(y * 9 + x * 0.5))
          );
        const wall = Math.pow(hex, 8);
        const nuclei = hash(Math.floor(u * 28) + Math.floor(v * 14) * 7 + seed);
        const spine = Math.exp(-Math.pow((u - 0.5) * 16, 2)) *
          (0.55 + 0.45 * Math.sin(v * Math.PI * 18));
        let c = mix(deep, cell, n);
        c = mix(c, deep, wall * 0.55);
        c = mix(c, light, (1 - wall) * 0.35);
        if (nuclei > 0.82 && wall < 0.35) c = mix(c, nucleus, 0.7);
        c = mix(c, tip, spine * 0.65);
        return shade(c, limb(v));
      };
    }
    case "cryodao": {
      // Neural violet — axon lattice + bright nodes
      const voidC: Rgb = [16, 18, 72];
      const cortex: Rgb = [68, 72, 180];
      const axon: Rgb = [150, 160, 255];
      const node: Rgb = [230, 234, 255];
      return (u, v) => {
        const [x, y] = warp(u * 4.5, v * 2.8, seed, 0.55);
        const n = fbm(x, y, seed, 4);
        const lattice = ridged(x * 2.4, y * 2.1, seed + 6, 4);
        const nodes = hash(Math.floor(u * 36) + Math.floor(v * 18) * 9 + seed);
        let c = mix(voidC, cortex, n);
        c = mix(c, axon, lattice * 0.75);
        if (nodes > 0.9 && lattice > 0.45) c = mix(c, node, 0.85);
        return shade(c, limb(v));
      };
    }
    case "cryorat": {
      // Soft neural moon — lilac fur streaks, ear blush, whisker lines
      const a: Rgb = [40, 44, 118];
      const b: Rgb = [148, 154, 220];
      const speck: Rgb = [220, 224, 255];
      const ear: Rgb = [210, 150, 190];
      const whisker: Rgb = [200, 210, 255];
      return (u, v) => {
        const [x, y] = warp(u * 5.5, v * 3, seed, 0.4);
        const n = fbm(x, y, seed, 4);
        const fur = 0.5 + 0.5 * Math.sin(x * 22 + n * 3);
        const earL = Math.exp(
          -Math.pow((u - 0.32) * 14, 2) - Math.pow((v - 0.28) * 10, 2)
        );
        const earR = Math.exp(
          -Math.pow((u - 0.68) * 14, 2) - Math.pow((v - 0.28) * 10, 2)
        );
        const whisk =
          Math.pow(Math.abs(Math.sin((v - 0.55) * 40 + (u - 0.5) * 8)), 16) *
          Math.exp(-Math.pow((v - 0.55) * 8, 2));
        let c = mix(a, b, n);
        c = mix(c, speck, fur * 0.2);
        const s = hash(Math.floor(u * 70) + Math.floor(v * 35) * 5 + seed);
        if (s > 0.86) c = mix(c, speck, 0.75);
        c = mix(c, ear, Math.max(earL, earR) * 0.7);
        c = mix(c, whisker, whisk * 0.85);
        return shade(c, limb(v));
      };
    }
    case "spacebiostasis": {
      // Deep-space indigo — cryo pods, frozen veins, aurora rim
      const deep: Rgb = [6, 10, 48];
      const plate: Rgb = [42, 58, 150];
      const facet: Rgb = [120, 150, 230];
      const gloss: Rgb = [190, 210, 255];
      const aurora: Rgb = [100, 255, 210];
      const pod: Rgb = [70, 100, 220];
      return (u, v) => {
        const [x, y] = warp(u * 3, v * 2, seed, 0.3);
        const n = fbm(x, y, seed, 3);
        const crystal = ridged(x * 2.8, y * 2.2, seed + 9, 4);
        const frost = fbm(u * 10, v * 5, seed + 12, 2);
        const chamber =
          Math.pow(Math.abs(Math.sin(u * Math.PI * 7)), 6) *
          Math.pow(Math.abs(Math.sin(v * Math.PI * 5)), 5);
        const auroraBand =
          Math.pow(Math.max(0, 1 - Math.abs(v - 0.18) * 7), 2) *
          (0.4 + 0.6 * fbm(u * 6, v * 2, seed + 20, 2));
        let c = mix(deep, plate, n);
        c = mix(c, facet, crystal * 0.65);
        c = mix(c, gloss, Math.pow(frost, 2) * crystal * 0.45);
        c = mix(c, pod, chamber * 0.55);
        c = mix(c, gloss, chamber * crystal * 0.35);
        c = mix(c, aurora, auroraBand * 0.55);
        return shade(c, limb(v) * 0.95);
      };
    }
    case "mta": {
      // Faith + frontier — gold / violet dual hemispheres
      const coolDeep: Rgb = [52, 48, 120];
      const coolHigh: Rgb = [140, 130, 220];
      const warmDeep: Rgb = [120, 78, 36];
      const warmHigh: Rgb = [220, 178, 100];
      const seam: Rgb = [180, 170, 150];
      return (u, v) => {
        const n = fbm(u * 3.5, v * 2.2, seed, 4);
        const cool = mix(coolDeep, coolHigh, n);
        const warm = mix(warmDeep, warmHigh, n);
        const side = THREE.MathUtils.smoothstep(0.38, 0.62, u);
        let c = mix(cool, warm, side);
        const nearSeam = 1 - Math.abs(u - 0.5) * 4;
        if (nearSeam > 0) c = mix(c, seam, nearSeam * 0.28);
        return shade(c, limb(v));
      };
    }
    case "wwe": {
      // Worlds Without End — warm coral continents under soft cloud
      const deep: Rgb = [98, 42, 28];
      const mid: Rgb = [210, 118, 72];
      const land: Rgb = [255, 170, 110];
      const cloud: Rgb = [255, 228, 208];
      return (u, v) => {
        const [x, y] = warp(u * 4.5, v * 2.4, seed, 0.6);
        const n = fbm(x, y, seed, 4);
        const bands = 0.5 + 0.5 * Math.sin(v * Math.PI * 5 + n * 2);
        let c = mix(deep, mix(mid, land, n), bands);
        c = mix(c, cloud, Math.pow(n, 1.5) * 0.55);
        return shade(c, limb(v));
      };
    }
    default: {
      const a: Rgb = [40, 70, 120];
      const b: Rgb = [140, 170, 210];
      return (u, v) => shade(mix(a, b, fbm(u * 4, v * 2, seed)), limb(v));
    }
  }
}

const cache = new Map<string, THREE.CanvasTexture>();

/** Build (or reuse) a small equirectangular map for a planet/moon id. */
export function getPlanetTexture(starId: string): THREE.CanvasTexture {
  const key = `${CACHE_REV}:${starId}`;
  const hit = cache.get(key);
  if (hit) return hit;

  // 256×128 is enough once workshopped; keeps upload + fill cheap.
  const W = 256;
  const H = 128;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 2;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  cache.set(key, tex);
  if (!ctx) return tex;

  const seed = starId.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 13, 7);
  const sample = paint(starId, seed);
  const img = ctx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const v = y / H;
      const [r, g, b] = sample(u, v);
      const i = (y * W + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.needsUpdate = true;
  return tex;
}

export function disposePlanetTextures() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}
