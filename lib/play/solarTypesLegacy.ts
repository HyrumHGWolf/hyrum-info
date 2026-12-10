/** Thin shim — old Common Task exports mapped onto the new registry. */
import { getSolarSystem } from "./solarSystems";
import type { StarContent } from "@/lib/types";

export type SolarBodyKind = "sun" | "planet";

export interface SolarBody {
  kind: SolarBodyKind;
  planetIndex?: number;
  content: StarContent;
}

const title = getSolarSystem("title")!;

export const COMMON_TASK_SUN: SolarBody = {
  kind: "sun",
  content: title.sun,
};

export const COMMON_TASK_PLANETS: SolarBody[] = title.planets.map((p, i) => ({
  kind: "planet" as const,
  planetIndex: i,
  content: p.content,
}));

export const COMMON_TASK_BODIES: SolarBody[] = [
  COMMON_TASK_SUN,
  ...COMMON_TASK_PLANETS,
];
