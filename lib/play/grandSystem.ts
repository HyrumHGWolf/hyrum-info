/**
 * /play2 — one system for the whole constellation.
 * Sun = The Common Task. Major stories = planets. Related stories = moons.
 */
import { STARS } from "@/lib/content";
import { BODIES } from "@/lib/storyBodies";
import type { StarContent } from "@/lib/types";

export type GrandBodyKind = "sun" | "planet" | "moon";

/** Motion / look cue rendered in GrandSolarCanvas. */
export type PlanetPersonality =
  | "radiant" // Cosmism — soft pulse
  | "warm" // Christianity — steady gold glow
  | "cryo" // Noah — slow frost shimmer
  | "regen" // HydraDAO — split-tinge pulse
  | "neural" // CryoDAO — quick emissive ticks
  | "stasis" // Space Biostasis — almost still, faint drift
  | "dual" // MTA — warm/cool flicker
  | "academic" // BYU — tight, small, precise
  | "ceremonial"; // Freemasonry — slow majestic spin

export interface GrandMoonDef {
  starId: string;
  /** Orbit radius around the parent planet. */
  r: number;
  size: number;
  speed: number;
  /** Optional moon tint; defaults to a dimmer parent tint. */
  tint?: number;
  /** `belt` = asteroid ring (still clickable / hoverable like a moon). */
  kind?: "moon" | "belt";
}

export interface GrandPlanetDef {
  starId: string;
  r: number;
  size: number;
  speed: number;
  spin: number;
  tint: number;
  emissive: number;
  /** 0 = circle; higher = flatter oval in the orbital plane. */
  eccentricity: number;
  orbitOpacity: number;
  personality: PlanetPersonality;
  moons: GrandMoonDef[];
  /** Optional starting angle (radians). Defaults to an irregular hash of the id. */
  phase?: number;
}

export interface GrandSystemDef {
  sunId: string;
  sunScale: number;
  tilt: number;
  /** Multiplier applied to all orbital advances in the canvas. */
  timeScale: number;
  idleSpin: number;
  planets: GrandPlanetDef[];
}

const star = (id: string): StarContent => {
  const s = STARS.find((x) => x.id === id);
  if (!s) throw new Error(`grandSystem: missing star ${id}`);
  return s;
};

/** Resolve panel content with inline body from storyBodies. */
export function grandContent(id: string): StarContent {
  const s = star(id);
  return {
    ...s,
    id: `grand-${s.id}`,
    body: BODIES[s.id] ?? s.body ?? "",
    connectsTo: s.connectsTo,
  };
}

/** Map grand-* panel ids back to constellation star ids. */
export function grandSourceId(panelId: string): string {
  return panelId.startsWith("grand-") ? panelId.slice(6) : panelId;
}

/**
 * Roster (must equal STARS.length — currently 16):
 *
 *   ★ Sun
 *     title — The Common Task
 *
 *   Inner — Background
 *     mission, byu, freemasonry
 *
 *   Middle — Motivations
 *     cosmism
 *     christianity → moon: church
 *
 *   Outer — Work / I.I.C.
 *     noah → moon: cryopets
 *     hydradao → moon: dowellbio
 *     cryodao → moon: cryorat
 *     spacebiostasis
 *     mta → belt: wwe (asteroid ring)
 *
 * Moons follow each star's `connectsTo` pair. Say if you want any swapped.
 */
/**
 * Sizes loosely follow solar-system proportions (sun dominant; tiny inners;
 * gas-giant-scale mid/outer worlds). Tints match each story's /play theme.
 */
export const GRAND_SYSTEM: GrandSystemDef = {
  sunId: "title",
  // Core sprite scale — white disk reads large; glow is tight in the texture.
  sunScale: 4.5,
  tilt: 0.48,
  timeScale: 0.8,
  idleSpin: 0.0007,
  // Speeds are magnitudes (clockwise). Kept near the current pace but
  // intentionally uneven so worlds drift apart instead of locking in formation.
  // `phase` = starting angle (radians) — also irregular on purpose.
  planets: [
    // —— Background (innermost) ——
    {
      starId: "mission",
      r: 2.35,
      size: 0.13,
      speed: 0.445,
      phase: 0.35,
      spin: 0.035,
      // Utah earth / sandstone
      tint: 0xd4a574,
      emissive: 0x7a5538,
      eccentricity: 0.04,
      orbitOpacity: 0.22,
      personality: "warm",
      moons: [],
    },
    {
      starId: "byu",
      r: 3.15,
      size: 0.13,
      speed: 0.312,
      phase: 2.1,
      spin: 0.03,
      // Academic navy
      tint: 0x4a7ec8,
      emissive: 0x2a4a78,
      eccentricity: 0.03,
      orbitOpacity: 0.2,
      personality: "academic",
      moons: [],
    },
    {
      starId: "freemasonry",
      r: 3.95,
      size: 0.15,
      speed: 0.267,
      phase: 4.4,
      spin: 0.01,
      // Lodge gold
      tint: 0xc9a227,
      emissive: 0x6a5818,
      eccentricity: 0.03,
      orbitOpacity: 0.2,
      personality: "ceremonial",
      moons: [],
    },
    // —— Motivations (center band) ——
    {
      starId: "cosmism",
      r: 5.15,
      size: 0.135,
      speed: 0.238,
      phase: 5.7,
      spin: 0.04,
      // Cosmic indigo / violet
      tint: 0x9b8cff,
      emissive: 0x4a3d9e,
      eccentricity: 0.04,
      orbitOpacity: 0.2,
      personality: "radiant",
      moons: [],
    },
    {
      starId: "christianity",
      r: 6.25,
      size: 0.185,
      speed: 0.171,
      phase: 1.2,
      spin: 0.025,
      // Scripture / candle gold
      tint: 0xe8c47a,
      emissive: 0x8a6a30,
      eccentricity: 0.04,
      orbitOpacity: 0.2,
      personality: "warm",
      moons: [
        // Temple white-stone
        { starId: "church", r: 0.38, size: 0.042, speed: 1.72, tint: 0xd8e4f0 },
      ],
    },
    // —— Work / I.I.C. (outer) ——
    {
      starId: "noah",
      r: 7.55,
      size: 0.38,
      speed: 0.153,
      phase: 3.6,
      spin: 0.018,
      // Cryogenic ice
      tint: 0x6ad4e8,
      emissive: 0x2a7a8a,
      eccentricity: 0.05,
      orbitOpacity: 0.18,
      personality: "cryo",
      moons: [
        // Soft companion blue
        { starId: "cryopets", r: 0.62, size: 0.055, speed: 1.28, tint: 0x8ec8e0 },
      ],
    },
    {
      starId: "hydradao",
      r: 8.75,
      size: 0.34,
      speed: 0.109,
      phase: 0.85,
      spin: 0.02,
      // Regenerative green-teal
      tint: 0x5ecf9a,
      emissive: 0x2a7a58,
      eccentricity: 0.05,
      orbitOpacity: 0.18,
      personality: "regen",
      moons: [
        // Clinical mint
        { starId: "dowellbio", r: 0.55, size: 0.048, speed: 1.47, tint: 0x7ad4b8 },
      ],
    },
    {
      starId: "cryodao",
      r: 9.9,
      size: 0.33,
      speed: 0.124,
      phase: 5.15,
      spin: 0.02,
      // Neural violet-cyan
      tint: 0x8a9cff,
      emissive: 0x3d4a9e,
      eccentricity: 0.04,
      orbitOpacity: 0.16,
      personality: "neural",
      moons: [
        { starId: "cryorat", r: 0.48, size: 0.045, speed: 1.61, tint: 0xa8b4ff },
      ],
    },
    {
      starId: "spacebiostasis",
      r: 10.95,
      size: 0.32,
      speed: 0.078,
      phase: 2.55,
      spin: 0.012,
      // Deep-space indigo
      tint: 0x6a8cff,
      emissive: 0x2a3a8a,
      eccentricity: 0.04,
      orbitOpacity: 0.15,
      personality: "stasis",
      moons: [],
    },
    {
      starId: "mta",
      r: 12.05,
      size: 0.36,
      speed: 0.091,
      phase: 4.05,
      spin: 0.016,
      // Faith + frontier amalgam (warm gold)
      tint: 0xc8a868,
      emissive: 0x6a5830,
      eccentricity: 0.04,
      orbitOpacity: 0.16,
      personality: "dual",
      moons: [
        // Worlds Without End — asteroid belt (first take)
        {
          starId: "wwe",
          r: 0.72,
          size: 0.028,
          speed: 0.55,
          tint: 0xff9a6a,
          kind: "belt",
        },
      ],
    },
  ],
};

export const GRAND_THEME = {
  holo: 0x9ec8ff,
  holoDim: 0x2a4a78,
  holoCore: 0xe8f2ff,
  ambient: 0x5a7aaa,
  labelColor: "#d8e6ff",
  camZ: 32,
  camY: 6.8,
} as const;

/** Every body id in the grand system (sun + planets + moons), constellation ids. */
export function grandBodyIds(): string[] {
  return [
    GRAND_SYSTEM.sunId,
    ...GRAND_SYSTEM.planets.flatMap((p) => [
      p.starId,
      ...p.moons.map((m) => m.starId),
    ]),
  ];
}

/** All bodies in the grand system, original constellation ids (for Legend). */
export function grandLegendStars(): StarContent[] {
  return grandBodyIds().map((id) => star(id));
}

/** Dev check: one body per constellation star, no extras, no missing. */
export function assertGrandMatchesStars(): void {
  const bodies = grandBodyIds();
  const starIds = STARS.map((s) => s.id);
  const bodySet = new Set(bodies);
  const starSet = new Set(starIds);
  const missing = starIds.filter((id) => !bodySet.has(id));
  const extra = bodies.filter((id) => !starSet.has(id));
  const dupes = bodies.filter((id, i) => bodies.indexOf(id) !== i);
  if (
    bodies.length !== starIds.length ||
    missing.length ||
    extra.length ||
    dupes.length
  ) {
    throw new Error(
      `grandSystem must mirror STARS 1:1 (got ${bodies.length}, want ${starIds.length}).` +
        (missing.length ? ` Missing: ${missing.join(", ")}.` : "") +
        (extra.length ? ` Extra: ${extra.join(", ")}.` : "") +
        (dupes.length ? ` Dupes: ${dupes.join(", ")}.` : "")
    );
  }
}

assertGrandMatchesStars();
