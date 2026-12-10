/**
 * @deprecated Prefer getSolarSystem("title") from solarSystems.
 * Kept so older imports keep resolving during the multi-star rollout.
 */
export type { SolarBody, SolarBodyKind } from "./solarTypesLegacy";
export {
  COMMON_TASK_SUN,
  COMMON_TASK_PLANETS,
  COMMON_TASK_BODIES,
} from "./solarTypesLegacy";
