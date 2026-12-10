import type { StarContent } from "@/lib/types";

/** One memorable motion/layout identity per star. */
export type SolarSignature =
  | "resonance" // Common Task — triangular alignment pulse
  | "expand" // Cosmism — outer world fades out; same story fades in at center
  | "helix" // Christianity — worlds rise on a helix
  | "temple" // Church — diamond paths, near-still
  | "stasis" // Noah — orbits pause then resume
  | "companion" // Cryopets — moon tethered to a parent world
  | "hydra" // HydraDAO — a world briefly splits
  | "refusion" // Dowell — ring gap that heals
  | "neural" // CryoDAO — synapse lines to the sun
  | "milestones" // CryoRat — flash each completed lap
  | "stream" // Space Biostasis — frozen worlds, streaming dust
  | "duality" // MTA — gold / cyan hemispheres
  | "portfolio" // WWE — irregular multicolor worlds
  | "territories" // Mission — open territorial arcs
  | "departure" // BYU — outer world peels off the path
  | "lodge"; // Freemasonry — square & compasses

/** Visual + motion identity for one star's system. */
export interface SolarTheme {
  holo: number;
  holoDim: number;
  holoCore: number;
  ambient: number;
  sunScale: number;
  /** Initial root tilt (radians). */
  tilt: number;
  idleSpin: number;
  glowStops: [number, string][];
  labelColor: string;
  /** Desktop camera end distance / height. */
  camZ: number;
  camY: number;
}

export interface SolarPlanetSpec {
  r: number;
  size: number;
  speed: number;
  spin: number;
  opacity: number;
  content: StarContent;
  /** Optional per-planet tint (portfolio / duality). */
  tint?: number;
}

export interface SolarSystemConfig {
  starId: string;
  theme: SolarTheme;
  sun: StarContent;
  planets: SolarPlanetSpec[];
  signature: SolarSignature;
}
