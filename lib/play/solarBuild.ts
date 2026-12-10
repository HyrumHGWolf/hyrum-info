import type { Section, StarContent } from "@/lib/types";
import type {
  SolarPlanetSpec,
  SolarSignature,
  SolarSystemConfig,
  SolarTheme,
} from "./solarTypes";

type Orbit = Pick<
  SolarPlanetSpec,
  "r" | "size" | "speed" | "spin" | "opacity" | "tint"
>;

/** Compact two-world layout. */
export const ORBITS_2: Orbit[] = [
  { r: 2.15, size: 0.1, speed: 0.32, spin: 0.032, opacity: 0.5 },
  { r: 3.85, size: 0.125, speed: 0.17, spin: 0.018, opacity: 0.46 },
];

/** Classic three-world layout (Common Task). */
export const ORBITS_3: Orbit[] = [
  { r: 1.7, size: 0.07, speed: 0.4, spin: 0.04, opacity: 0.5 },
  { r: 3.05, size: 0.095, speed: 0.24, spin: 0.025, opacity: 0.48 },
  { r: 4.55, size: 0.12, speed: 0.13, spin: 0.014, opacity: 0.45 },
];

/** Wide four-world layout. */
export const ORBITS_4: Orbit[] = [
  { r: 1.55, size: 0.065, speed: 0.42, spin: 0.042, opacity: 0.5 },
  { r: 2.65, size: 0.085, speed: 0.28, spin: 0.03, opacity: 0.48 },
  { r: 3.85, size: 0.105, speed: 0.18, spin: 0.02, opacity: 0.46 },
  { r: 5.15, size: 0.125, speed: 0.11, spin: 0.012, opacity: 0.44 },
];

/** Lodge — slow ceremonial pair. */
export const ORBITS_LODGE: Orbit[] = [
  { r: 2.4, size: 0.09, speed: 0.12, spin: 0.01, opacity: 0.52 },
  { r: 4.1, size: 0.13, speed: 0.07, spin: 0.008, opacity: 0.48 },
];

/** Portfolio — irregular spacing + distinct tints. */
export const ORBITS_PORTFOLIO: Orbit[] = [
  { r: 1.9, size: 0.08, speed: 0.35, spin: 0.05, opacity: 0.55, tint: 0xff8a5c },
  { r: 3.4, size: 0.14, speed: 0.15, spin: 0.02, opacity: 0.5, tint: 0x6ec8ff },
];

/** CryoRat — fast inner milestone racer. */
export const ORBITS_MILESTONES: Orbit[] = [
  { r: 1.6, size: 0.07, speed: 0.55, spin: 0.05, opacity: 0.55 },
  { r: 3.0, size: 0.095, speed: 0.28, spin: 0.03, opacity: 0.5 },
  { r: 4.6, size: 0.12, speed: 0.14, spin: 0.015, opacity: 0.46 },
];

export function makeSun(
  star: StarContent,
  body: string,
  overrides?: Partial<StarContent>
): StarContent {
  return {
    ...star,
    id: `solar-${star.id}-core`,
    body,
    link: star.link ?? null,
    ...overrides,
  };
}

export function makePlanet(
  starId: string,
  slug: string,
  base: {
    node: string;
    section: Section;
    meta?: string;
  },
  name: string,
  subtitle: string,
  body: string,
  extras?: Partial<StarContent>
): StarContent {
  return {
    id: `solar-${starId}-${slug}`,
    node: base.node,
    section: base.section,
    name,
    subtitle,
    meta: base.meta,
    body,
    link: null,
    ...extras,
  };
}

export function packSystem(
  starId: string,
  theme: SolarTheme,
  sun: StarContent,
  planetContents: StarContent[],
  orbits: Orbit[],
  signature: SolarSignature
): SolarSystemConfig {
  if (planetContents.length !== orbits.length) {
    throw new Error(
      `solar ${starId}: ${planetContents.length} planets vs ${orbits.length} orbits`
    );
  }
  const wide = planetContents.length >= 4 || signature === "expand" || signature === "stream";
  return {
    starId,
    signature,
    theme: wide
      ? { ...theme, camZ: theme.camZ + 1.2, camY: theme.camY + 0.25 }
      : theme,
    sun,
    planets: planetContents.map((content, i) => ({
      ...orbits[i],
      content,
    })),
  };
}
