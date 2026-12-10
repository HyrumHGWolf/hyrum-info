import type { SolarTheme } from "./solarTypes";

const glow = (
  core: string,
  mid: string,
  outer: string
): [number, string][] => [
  [0, "rgba(255,255,255,1)"],
  [0.12, core],
  [0.32, mid],
  [0.55, outer],
  [0.7, "rgba(0,0,0,0)"],
];

/** Ice-blue hologram — Common Task default. */
export const THEME_HOLO_CYAN: SolarTheme = {
  holo: 0x7ec8ff,
  holoDim: 0x3d7eb8,
  holoCore: 0xd8f0ff,
  ambient: 0x6ab0e8,
  sunScale: 1.35,
  tilt: 0.52,
  idleSpin: 0.00085,
  glowStops: glow(
    "rgba(245,250,255,0.9)",
    "rgba(190,225,255,0.4)",
    "rgba(120,180,240,0.08)"
  ),
  labelColor: "#bcd6ff",
  camZ: 17.8,
  camY: 3.6,
};

/** Deep cosmic indigo — Cosmism. */
export const THEME_COSMIC: SolarTheme = {
  holo: 0x9b8cff,
  holoDim: 0x4a3d9e,
  holoCore: 0xe4deff,
  ambient: 0x7a6ec8,
  sunScale: 1.42,
  tilt: 0.62,
  idleSpin: 0.0007,
  glowStops: glow(
    "rgba(240,235,255,0.92)",
    "rgba(170,150,255,0.38)",
    "rgba(90,70,180,0.1)"
  ),
  labelColor: "#d4ccff",
  camZ: 18.4,
  camY: 3.8,
};

/** Warm candle / scripture gold — Christianity. */
export const THEME_FAITH_GOLD: SolarTheme = {
  holo: 0xe8c47a,
  holoDim: 0x8a6a30,
  holoCore: 0xfff0d0,
  ambient: 0xc9a85a,
  sunScale: 1.38,
  tilt: 0.48,
  idleSpin: 0.0006,
  glowStops: glow(
    "rgba(255,248,230,0.95)",
    "rgba(240,200,120,0.4)",
    "rgba(180,130,50,0.1)"
  ),
  labelColor: "#f0ddb0",
  camZ: 17.2,
  camY: 3.4,
};

/** Temple white-stone — The Church. */
export const THEME_TEMPLE: SolarTheme = {
  holo: 0xd8e4f0,
  holoDim: 0x6a7e94,
  holoCore: 0xffffff,
  ambient: 0xa8b8c8,
  sunScale: 1.4,
  tilt: 0.38,
  idleSpin: 0.00008,
  glowStops: glow(
    "rgba(255,255,255,0.95)",
    "rgba(220,230,240,0.42)",
    "rgba(140,160,180,0.1)"
  ),
  labelColor: "#e8eef5",
  camZ: 17.0,
  camY: 3.3,
};

/** Cryogenic ice — Noah / CryoDAO family. */
export const THEME_CRYO: SolarTheme = {
  holo: 0x6ad4e8,
  holoDim: 0x2a7a8a,
  holoCore: 0xd0f8ff,
  ambient: 0x5ab8c8,
  sunScale: 1.32,
  tilt: 0.58,
  idleSpin: 0.0009,
  glowStops: glow(
    "rgba(230,252,255,0.95)",
    "rgba(140,220,235,0.4)",
    "rgba(60,150,170,0.1)"
  ),
  labelColor: "#b8eef5",
  camZ: 17.6,
  camY: 3.5,
};

/** Soft companion warmth — Cryopets. */
export const THEME_COMPANION: SolarTheme = {
  holo: 0x8ec8e0,
  holoDim: 0x3d7088,
  holoCore: 0xe8f6ff,
  ambient: 0x7ab0c8,
  sunScale: 1.28,
  tilt: 0.5,
  idleSpin: 0.001,
  glowStops: glow(
    "rgba(250,245,255,0.92)",
    "rgba(180,210,230,0.38)",
    "rgba(100,140,170,0.1)"
  ),
  labelColor: "#c5dff0",
  camZ: 17.4,
  camY: 3.5,
};

/** Regenerative green-teal — HydraDAO. */
export const THEME_HYDRA: SolarTheme = {
  holo: 0x5ecf9a,
  holoDim: 0x2a7a58,
  holoCore: 0xd0ffe8,
  ambient: 0x4ab888,
  sunScale: 1.3,
  tilt: 0.55,
  idleSpin: 0.0008,
  glowStops: glow(
    "rgba(235,255,245,0.95)",
    "rgba(120,220,170,0.4)",
    "rgba(40,140,100,0.1)"
  ),
  labelColor: "#b8f0d4",
  camZ: 18.0,
  camY: 3.6,
};

/** Clinical mint — Dowell Bio. */
export const THEME_CLINICAL: SolarTheme = {
  holo: 0x7ad4b8,
  holoDim: 0x3a7a68,
  holoCore: 0xe0fff4,
  ambient: 0x5ab898,
  sunScale: 1.26,
  tilt: 0.4,
  idleSpin: 0.00075,
  glowStops: glow(
    "rgba(240,255,250,0.95)",
    "rgba(140,220,190,0.38)",
    "rgba(50,140,110,0.1)"
  ),
  labelColor: "#c0eedc",
  camZ: 18.2,
  camY: 3.7,
};

/** Neural violet-cyan — CryoDAO / CryoRat. */
export const THEME_NEURAL: SolarTheme = {
  holo: 0x8a9cff,
  holoDim: 0x3d4a9e,
  holoCore: 0xdce0ff,
  ambient: 0x6a78c8,
  sunScale: 1.34,
  tilt: 0.6,
  idleSpin: 0.00095,
  glowStops: glow(
    "rgba(240,242,255,0.95)",
    "rgba(160,170,255,0.38)",
    "rgba(80,90,180,0.1)"
  ),
  labelColor: "#c8ceff",
  camZ: 17.8,
  camY: 3.6,
};

/** Deep-space indigo — Space Biostasis. */
export const THEME_SPACE: SolarTheme = {
  holo: 0x6a8cff,
  holoDim: 0x2a3a8a,
  holoCore: 0xd0dcff,
  ambient: 0x5068c0,
  sunScale: 1.48,
  tilt: 0.95,
  idleSpin: 0.00018,
  glowStops: glow(
    "rgba(245,248,255,0.95)",
    "rgba(140,170,255,0.42)",
    "rgba(50,70,160,0.12)"
  ),
  labelColor: "#b8c8ff",
  camZ: 19.0,
  camY: 4.0,
};

/** Faith + frontier amalgam — MTA. */
export const THEME_TRANSFIGURISM: SolarTheme = {
  holo: 0xc8a868,
  holoDim: 0x6a5830,
  holoCore: 0xfff0d8,
  ambient: 0xa89060,
  sunScale: 1.36,
  tilt: 0.46,
  idleSpin: 0.00065,
  glowStops: glow(
    "rgba(255,250,240,0.95)",
    "rgba(220,180,100,0.4)",
    "rgba(140,110,50,0.1)"
  ),
  labelColor: "#e8d4a8",
  camZ: 17.5,
  camY: 3.5,
};

/** Multicolor planetary — Worlds Without End. */
export const THEME_WORLDS: SolarTheme = {
  holo: 0xff9a6a,
  holoDim: 0x8a4a30,
  holoCore: 0xffe0d0,
  ambient: 0xc87858,
  sunScale: 1.44,
  tilt: 0.68,
  idleSpin: 0.00045,
  glowStops: glow(
    "rgba(255,245,235,0.95)",
    "rgba(255,160,100,0.4)",
    "rgba(180,80,40,0.1)"
  ),
  labelColor: "#ffd0b8",
  camZ: 18.6,
  camY: 3.9,
};

/** Utah earth / mission — Mission. */
export const THEME_MISSION: SolarTheme = {
  holo: 0xd4a574,
  holoDim: 0x7a5538,
  holoCore: 0xffe8d0,
  ambient: 0xb88860,
  sunScale: 1.3,
  tilt: 0.42,
  idleSpin: 0.0007,
  glowStops: glow(
    "rgba(255,248,235,0.95)",
    "rgba(220,170,120,0.4)",
    "rgba(140,90,50,0.1)"
  ),
  labelColor: "#ecd4b0",
  camZ: 17.2,
  camY: 3.4,
};

/** Academic navy — BYU. */
export const THEME_ACADEMIC: SolarTheme = {
  holo: 0x4a7ec8,
  holoDim: 0x2a4a78,
  holoCore: 0xd0e0ff,
  ambient: 0x4a6a98,
  sunScale: 1.22,
  tilt: 0.38,
  idleSpin: 0.0008,
  glowStops: glow(
    "rgba(240,245,255,0.95)",
    "rgba(100,150,210,0.4)",
    "rgba(40,80,140,0.1)"
  ),
  labelColor: "#b0c8e8",
  camZ: 16.5,
  camY: 3.2,
};

/** Lodge navy + gold — Freemasonry. */
export const THEME_LODGE: SolarTheme = {
  holo: 0xc9a227,
  holoDim: 0x6a5818,
  holoCore: 0xffe8a0,
  ambient: 0x8a7828,
  sunScale: 1.33,
  tilt: 0.28,
  idleSpin: 0.00022,
  glowStops: glow(
    "rgba(255,250,220,0.95)",
    "rgba(220,180,60,0.4)",
    "rgba(140,110,20,0.1)"
  ),
  labelColor: "#e8d080",
  camZ: 16.8,
  camY: 3.3,
};
