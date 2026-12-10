/**
 * Play-only solar systems — one per constellation star (except Moroni).
 * Sun = full original panel copy. Planets = deeper dives from existing prose
 * (same star + linked stars). No invented biography.
 */
import { STARS } from "@/lib/content";
import { BODIES } from "@/lib/storyBodies";
import type { StarContent } from "@/lib/types";
import {
  ORBITS_2,
  ORBITS_3,
  ORBITS_4,
  ORBITS_LODGE,
  ORBITS_MILESTONES,
  ORBITS_PORTFOLIO,
  makePlanet,
  makeSun,
  packSystem,
} from "./solarBuild";
import {
  THEME_ACADEMIC,
  THEME_CLINICAL,
  THEME_COMPANION,
  THEME_COSMIC,
  THEME_CRYO,
  THEME_FAITH_GOLD,
  THEME_HOLO_CYAN,
  THEME_HYDRA,
  THEME_LODGE,
  THEME_MISSION,
  THEME_NEURAL,
  THEME_SPACE,
  THEME_TEMPLE,
  THEME_TRANSFIGURISM,
  THEME_WORLDS,
} from "./solarThemes";
import type { SolarSystemConfig } from "./solarTypes";

const star = (id: string): StarContent => {
  const s = STARS.find((x) => x.id === id);
  if (!s) throw new Error(`solar: missing star ${id}`);
  return s;
};

const body = (id: string): string => {
  const b = BODIES[id];
  if (!b) throw new Error(`solar: missing body ${id}`);
  return b;
};

const FYODOROV = {
  src: "/images/nikolai-fyodorov.jpg",
  alt: "Black and white portrait of Nikolai Fyodorov",
  caption: "Nikolai Fyodorov",
} as const;

// ---- Motivations -----------------------------------------------------------

const titleStar = star("title");
const cosmismStar = star("cosmism");
const christianityStar = star("christianity");
const churchStar = star("church");

const titleSystem = packSystem(
  "title",
  THEME_HOLO_CYAN,
  makeSun(titleStar, body("title"), { image: FYODOROV }),
  [
    makePlanet(
      "title",
      "fyodorov",
      titleStar,
      "Nikolai Fyodorov",
      "Russian Orthodox Philosopher",
      "Its principles are ancient, but they were revived in modern form by Nikolai Fyodorov, the Russian Orthodox philosopher whose ideas helped give rise to Cosmism.\n\nCosmism is a philosophical tradition centered on radical scientific progress, the expansion of life and intelligence beyond Earth, and the eventual overcoming of death and biological limitation. Its purpose is not simply to imagine a better future, but to organize human effort toward building one.\n\nIt is not a replacement for religion, but a practical extension of it: a call to build Heaven on Earth through moral responsibility, scientific progress, and coordinated human action.",
      { meta: "Cosmism", image: FYODOROV }
    ),
    makePlanet(
      "title",
      "convictions",
      titleStar,
      "Convictions",
      "At the Heart of the Task",
      "At the heart of the Common Task are several convictions: that life, intelligence, and progress everlasting are the highest good; that death should not be accepted as final; that the living bear a responsibility to the dead and the unborn; and that science, religion, and moral duty are not separate callings, but parts of the same labor.\n\nThe Common Task is humanity's shared duty: to overcome death, restore life to all who have died, and bring nature under intelligent and moral dominion so that life may continue without limit.\n\nFor Hyrum, Cosmism is humanity's light in the darkness. Without it, humanity's best fate is Hell. Its worst is that there is no Hell, no Heaven, and no one waiting beyond death at all, only the final disappearance of life, memory, and intelligence into entropy."
    ),
    makePlanet(
      "title",
      "mission",
      titleStar,
      "Life's Mission",
      "Real Work",
      "These principles form the foundation of everything Hyrum does today. The Common Task is his life's mission, not as metaphor or abstraction, but as real work set before him, and ultimately before all humanity.\n\nHyrum is working to restore Cosmism: bringing its ideas into the present day and developing them into a practical mission for humanity's survival, flourishing, and long-term future.\n\nIts purpose is not simply to imagine a better future, but to organize human effort toward building one."
    ),
  ],
  ORBITS_3,
  "resonance"
);

const cosmismSystem = packSystem(
  "cosmism",
  THEME_COSMIC,
  makeSun(cosmismStar, body("cosmism")),
  [
    makePlanet(
      "cosmism",
      "restore",
      cosmismStar,
      "Restore Cosmism",
      "Present-Day Mission",
      "Hyrum is working to restore Cosmism: bringing its ideas into the present day and developing them into a practical mission for humanity's survival, flourishing, and long-term future.\n\nIts purpose is not simply to imagine a better future, but to organize human effort toward building one."
    ),
    makePlanet(
      "cosmism",
      "tradition",
      cosmismStar,
      "The Tradition",
      "Radical Progress",
      "Cosmism is a philosophical tradition centered on radical scientific progress, the expansion of life and intelligence beyond Earth, and the eventual overcoming of death and biological limitation.\n\nThe Common Task is humanity's shared duty: to overcome death, restore life to all who have died, and bring nature under intelligent and moral dominion so that life may continue without limit."
    ),
    makePlanet(
      "cosmism",
      "extension",
      cosmismStar,
      "Faith Extended",
      "Not a Replacement",
      "It is not a replacement for religion, but a practical extension of it: a call to build Heaven on Earth through moral responsibility, scientific progress, and coordinated human action.\n\nThese principles form the foundation of everything Hyrum does today. The Common Task is his life's mission, not as metaphor or abstraction, but as real work set before him, and ultimately before all humanity."
    ),
    makePlanet(
      "cosmism",
      "light",
      cosmismStar,
      "Light in Darkness",
      "Why It Matters",
      "For Hyrum, Cosmism is humanity's light in the darkness. Without it, humanity's best fate is Hell. Its worst is that there is no Hell, no Heaven, and no one waiting beyond death at all, only the final disappearance of life, memory, and intelligence into entropy."
    ),
  ],
  ORBITS_4,
  "expand"
);

const christianitySystem = packSystem(
  "christianity",
  THEME_FAITH_GOLD,
  makeSun(christianityStar, body("christianity")),
  [
    makePlanet(
      "christianity",
      "raised",
      christianityStar,
      "Raised in Faith",
      "Bible-Believing Home",
      "Hyrum was raised in a Bible-believing Christian home where scripture, prayer, family worship, and service were part of daily life.\n\nHyrum was born into The Church of Jesus Christ of Latter-day Saints, the Kingdom of Heaven on earth today."
    ),
    makePlanet(
      "christianity",
      "deepened",
      christianityStar,
      "Faith Deepened",
      "Two-Year Mission",
      "His faith in Jesus Christ deepened during his two-year mission and continues to shape his view of responsibility, work, and human dignity.\n\nHis mission developed his love for religion, philosophy, church history, apologetics, public speaking, and direct outreach."
    ),
    makePlanet(
      "christianity",
      "foundation",
      christianityStar,
      "Moral Foundation",
      "Beneath Science & Future",
      "Christianity is the moral foundation beneath his interest in science, technology, and the long-term future of mankind.\n\nHis faith informs his belief that building, healing, learning, and preserving life are not separate from discipleship, but part of it."
    ),
  ],
  ORBITS_3,
  "helix"
);

const churchSystem = packSystem(
  "church",
  THEME_TEMPLE,
  makeSun(churchStar, body("church")),
  [
    makePlanet(
      "church",
      "born",
      churchStar,
      "Born into the Church",
      "Latter-day Saint",
      "Hyrum was born into The Church of Jesus Christ of Latter-day Saints, the Kingdom of Heaven on earth today.\n\nHyrum was raised in a Bible-believing Christian home where scripture, prayer, family worship, and service were part of daily life."
    ),
    makePlanet(
      "church",
      "discipleship",
      churchStar,
      "Discipleship",
      "Building as Faith",
      "His faith informs his belief that building, healing, learning, and preserving life are not separate from discipleship, but part of it.\n\nChristianity is the moral foundation beneath his interest in science, technology, and the long-term future of mankind."
    ),
  ],
  ORBITS_2,
  "temple"
);

// ---- Immortalist Industrial Complex ----------------------------------------

const noahStar = star("noah");
const cryopetsStar = star("cryopets");
const hydradaoStar = star("hydradao");
const dowellbioStar = star("dowellbio");
const cryodaoStar = star("cryodao");
const cryoratStar = star("cryorat");
const spaceStar = star("spacebiostasis");
const mtaStar = star("mta");
const wweStar = star("wwe");

const noahSystem = packSystem(
  "noah",
  THEME_CRYO,
  makeSun(noahStar, body("noah")),
  [
    makePlanet(
      "noah",
      "whole",
      noahStar,
      "Whole-Organism",
      "Pause Living Systems",
      "Noah Cryotechnology advances whole-organism cryopreservation, pausing entire living systems to protect life on Earth and carry it toward the stars."
    ),
    makePlanet(
      "noah",
      "build",
      noahStar,
      "First Hire",
      "Lab & Capital",
      "Hyrum left Pennsylvania and moved to Texas as the first hire, helping build the first lab, raise millions from Valyrian, Prelude, and Zee Prime Capital, and launch Noah's first public facing product, Cryopets."
    ),
    makePlanet(
      "noah",
      "cryopets",
      noahStar,
      "Cryopets",
      "First Public Product",
      "CryoPets is Noah's cryosleep service for companion animals, preserving pets after clinical death so that future medicine may one day restore them.\n\nAs Head of Growth at Noah, Hyrum led the launch of CryoPets and helped grow its waitlist to more than 10,000 pets across the United States, making it the largest rollout of a cryosleep service in history.",
      { image: cryopetsStar.image, link: cryopetsStar.link }
    ),
  ],
  ORBITS_3,
  "stasis"
);

const cryopetsSystem = packSystem(
  "cryopets",
  THEME_COMPANION,
  makeSun(cryopetsStar, body("cryopets")),
  [
    makePlanet(
      "cryopets",
      "service",
      cryopetsStar,
      "Cryosleep for Pets",
      "After Clinical Death",
      "CryoPets is Noah's cryosleep service for companion animals, preserving pets after clinical death so that future medicine may one day restore them."
    ),
    makePlanet(
      "cryopets",
      "launch",
      cryopetsStar,
      "The Launch",
      "Head of Growth",
      "As Head of Growth at Noah, Hyrum led the launch of CryoPets and helped grow its waitlist to more than 10,000 pets across the United States, making it the largest rollout of a cryosleep service in history."
    ),
    makePlanet(
      "cryopets",
      "noah",
      cryopetsStar,
      "Noah",
      "Parent Mission",
      "Noah Cryotechnology advances whole-organism cryopreservation, pausing entire living systems to protect life on Earth and carry it toward the stars.\n\nHyrum left Pennsylvania and moved to Texas as the first hire, helping build the first lab, raise millions from Valyrian, Prelude, and Zee Prime Capital, and launch Noah's first public facing product, Cryopets.",
      { image: noahStar.image, link: noahStar.link }
    ),
  ],
  ORBITS_3,
  "companion"
);

const hydradaoSystem = packSystem(
  "hydradao",
  THEME_HYDRA,
  makeSun(hydradaoStar, body("hydradao")),
  [
    makePlanet(
      "hydradao",
      "built",
      hydradaoStar,
      "Co-Built Growth",
      "Fundraising & Media",
      "Hyrum co-built HydraDAO's fundraising and media efforts. The organization has raised over $4M to support high-risk research that traditional institutions are often too slow or conservative to fund."
    ),
    makePlanet(
      "hydradao",
      "frontier",
      hydradaoStar,
      "Frontier Science",
      "Whole-Body Replacement",
      "HydraDAO is a nonprofit funding frontier science focused on whole-body replacement, cloned and synthetic embryos, progressive brain tissue replacement, organ replacement, bodyoids, and other engineering-heavy approaches to biological repair."
    ),
    makePlanet(
      "hydradao",
      "dowell",
      hydradaoStar,
      "Dowell Bio",
      "Spinal Cord Research",
      "Dowell Bio is a solely HydraDAO-funded research effort focused on spinal cord transection and refusion. The project has already successfully severed and rejoined spinal cords in animal models, with ongoing work aimed at measuring functional recovery and advancing the technique toward clinical use.",
      { image: dowellbioStar.image }
    ),
    makePlanet(
      "hydradao",
      "risk",
      hydradaoStar,
      "High-Risk Research",
      "What Institutions Won't",
      "The organization has raised over $4M to support high-risk research that traditional institutions are often too slow or conservative to fund.\n\nIn 2025, the team performed more than 200 rat surgeries with rehabilitation and video tracking, developed a roadmap toward human trials, and began analyzing microscopy and clinical data for patents and research papers."
    ),
  ],
  ORBITS_4,
  "hydra"
);

const dowellbioSystem = packSystem(
  "dowellbio",
  THEME_CLINICAL,
  makeSun(dowellbioStar, body("dowellbio")),
  [
    makePlanet(
      "dowellbio",
      "focus",
      dowellbioStar,
      "Spinal Cord",
      "Transection & Refusion",
      "Dowell Bio is a solely HydraDAO-funded research effort focused on spinal cord transection and refusion. The project has already successfully severed and rejoined spinal cords in animal models, with ongoing work aimed at measuring functional recovery and advancing the technique toward clinical use."
    ),
    makePlanet(
      "dowellbio",
      "2025",
      dowellbioStar,
      "2025 Campaign",
      "200+ Rat Surgeries",
      "In 2025, the team performed more than 200 rat surgeries with rehabilitation and video tracking, developed a roadmap toward human trials, and began analyzing microscopy and clinical data for patents and research papers."
    ),
    makePlanet(
      "dowellbio",
      "pigs",
      dowellbioStar,
      "Translational Models",
      "Early Pig Trials",
      "Early pig trials are now underway, moving the research into larger translational models and already showing promising initial results."
    ),
    makePlanet(
      "dowellbio",
      "hydra",
      dowellbioStar,
      "HydraDAO",
      "Sole Funder",
      "Hyrum co-built HydraDAO's fundraising and media efforts. HydraDAO is a nonprofit funding frontier science focused on whole-body replacement, cloned and synthetic embryos, progressive brain tissue replacement, organ replacement, bodyoids, and other engineering-heavy approaches to biological repair.",
      { image: hydradaoStar.image, link: hydradaoStar.link }
    ),
  ],
  ORBITS_4,
  "refusion"
);

const cryodaoSystem = packSystem(
  "cryodao",
  THEME_NEURAL,
  makeSun(cryodaoStar, body("cryodao")),
  [
    makePlanet(
      "cryodao",
      "growth",
      cryodaoStar,
      "Growth Seat",
      "Late 2024",
      "Hyrum joined CryoDAO in late 2024 to manage growth. To date, CryoDAO has raised over $5M for cryopreservation research."
    ),
    makePlanet(
      "cryodao",
      "mandate",
      cryodaoStar,
      "The Mandate",
      "Organs to Revival",
      "CryoDAO is a nonprofit organization funding cryopreservation research across organ preservation, whole-body preservation, and revival-relevant biology. It has backed research including sheep ovary vitrification and transplantation, whole non-hibernating mammal high-subzero preservation and revival, and additional projects across the biostasis field."
    ),
    makePlanet(
      "cryodao",
      "cryorat",
      cryodaoStar,
      "CryoRat",
      "Flagship Program",
      "CryoRat is CryoDAO's whole-body rat preservation program. The program focuses on high-subzero cryoprotection as a staged path toward eventual whole-body mammalian revival. Hyrum co-launched and helped prepare the fundraiser, which closed at $900K in less than a day.",
      { image: cryoratStar.image }
    ),
  ],
  ORBITS_3,
  "neural"
);

const cryoratSystem = packSystem(
  "cryorat",
  THEME_NEURAL,
  makeSun(cryoratStar, body("cryorat")),
  [
    makePlanet(
      "cryorat",
      "program",
      cryoratStar,
      "Whole-Body Rats",
      "High-Subzero Path",
      "CryoRat is CryoDAO's whole-body rat preservation program. The program focuses on high-subzero cryoprotection as a staged path toward eventual whole-body mammalian revival."
    ),
    makePlanet(
      "cryorat",
      "raise",
      cryoratStar,
      "$900K Raise",
      "Less Than a Day",
      "Hyrum co-launched and helped prepare the fundraiser, which closed at $900K in less than a day."
    ),
    makePlanet(
      "cryorat",
      "milestones",
      cryoratStar,
      "Milestones",
      "Perfusion to Revival",
      "The project includes perfusion optimization, cryoprotectant mapping across organs and brain tissue, viability testing, in-house micro-CT, and staged revival attempts as milestones are reached.\n\nCryoDAO is a nonprofit organization funding cryopreservation research across organ preservation, whole-body preservation, and revival-relevant biology.",
      { link: cryodaoStar.link }
    ),
  ],
  ORBITS_MILESTONES,
  "milestones"
);

const spaceSystem = packSystem(
  "spacebiostasis",
  THEME_SPACE,
  makeSun(spaceStar, body("spacebiostasis")),
  [
    makePlanet(
      "spacebiostasis",
      "role",
      spaceStar,
      "Head of Growth",
      "Space Biostasis Coalition",
      "Hyrum serves as Head of Growth at the Space Biostasis Coalition, which accelerates metabolic depression and reversible biostasis technologies for long-duration human spaceflight."
    ),
    makePlanet(
      "spacebiostasis",
      "bottleneck",
      spaceStar,
      "The Bottleneck",
      "Without Suspended Animation",
      "Without controlled suspended animation, deep-space missions lasting months or years remain practically insurmountable; the Coalition unites researchers, industry, space agencies, and policymakers to solve that bottleneck."
    ),
    makePlanet(
      "spacebiostasis",
      "billion",
      spaceStar,
      "$1 Billion Aim",
      "Frontier Funding",
      "The Coalition aims to mobilize $1 billion in frontier biostasis research funding, and is convening the inaugural Space Biostasis Summit at Space Center Houston in February 2027."
    ),
    makePlanet(
      "spacebiostasis",
      "summit",
      spaceStar,
      "Summit 2027",
      "Space Center Houston",
      "The Coalition is convening the inaugural Space Biostasis Summit at Space Center Houston in February 2027.\n\nWithout controlled suspended animation, deep-space missions lasting months or years remain practically insurmountable."
    ),
  ],
  ORBITS_4,
  "stream"
);

const mtaSystem = packSystem(
  "mta",
  THEME_TRANSFIGURISM,
  makeSun(mtaStar, body("mta")),
  [
    makePlanet(
      "mta",
      "role",
      mtaStar,
      "Head of Growth",
      "Mormon Transhumanist Association",
      "Hyrum serves as Head of Growth at the Mormon Transhumanist Association, a nonprofit dedicated to advancing abundant human flourishing through the compassionate use of science and technology."
    ),
    makePlanet(
      "mta",
      "founded",
      mtaStar,
      "Since 2006",
      "Faith Meets Frontier",
      "Founded in 2006, the Association explores the intersection of religion, science, and technological progress, encouraging today's pioneers to pursue new frontiers with the conviction of their faith."
    ),
    makePlanet(
      "mta",
      "largest",
      mtaStar,
      "Largest Worldwide",
      "Transhumanist Association",
      "Today, it is the largest transhumanist association in the world.\n\nHyrum serves as Head of Growth at Worlds Without End, a frontier VC fund investing $250K to $500K in pre-seed and seed startups focused on accelerating development in frontier radical life extension, space travel, and artificial intelligence."
    ),
  ],
  ORBITS_3,
  "duality"
);

const wweSystem = packSystem(
  "wwe",
  THEME_WORLDS,
  makeSun(wweStar, body("wwe")),
  [
    makePlanet(
      "wwe",
      "fund",
      wweStar,
      "Frontier VC",
      "$250K–$500K Checks",
      "Hyrum serves as Head of Growth at Worlds Without End, a frontier VC fund investing $250K to $500K in pre-seed and seed startups focused on accelerating development in frontier radical life extension, space travel, and artificial intelligence."
    ),
    makePlanet(
      "wwe",
      "mta",
      wweStar,
      "MTA",
      "Sister Frontier",
      "Hyrum serves as Head of Growth at the Mormon Transhumanist Association, a nonprofit dedicated to advancing abundant human flourishing through the compassionate use of science and technology. Founded in 2006, the Association explores the intersection of religion, science, and technological progress.",
      { image: mtaStar.image, link: mtaStar.link }
    ),
  ],
  ORBITS_PORTFOLIO,
  "portfolio"
);

// ---- Background ------------------------------------------------------------

const missionStar = star("mission");
const byuStar = star("byu");
const freemasonryStar = star("freemasonry");

const missionSystem = packSystem(
  "mission",
  THEME_MISSION,
  makeSun(missionStar, body("mission")),
  [
    makePlanet(
      "mission",
      "called",
      missionStar,
      "The Call",
      "Utah Salt Lake City Mission",
      "Hyrum submitted his papers and left to serve a two-year mission for The Church of Jesus Christ of Latter-day Saints in the late spring of 2022. He was called to the Utah Salt Lake City Mission, where his assigned areas included Holladay, Murray, and Cottonwood Heights."
    ),
    makePlanet(
      "mission",
      "scope",
      missionStar,
      "Wide Territory",
      "Up to 20 Congregations",
      "At times, he served across areas covering up to 20 congregations. His mission developed his love for religion, philosophy, church history, apologetics, public speaking, and direct outreach."
    ),
    makePlanet(
      "mission",
      "formed",
      missionStar,
      "What It Formed",
      "Voice & Conviction",
      "His mission developed his love for religion, philosophy, church history, apologetics, public speaking, and direct outreach.\n\nHis faith in Jesus Christ deepened during his two-year mission and continues to shape his view of responsibility, work, and human dignity."
    ),
  ],
  ORBITS_3,
  "territories"
);

const byuSystem = packSystem(
  "byu",
  THEME_ACADEMIC,
  makeSun(byuStar, body("byu")),
  [
    makePlanet(
      "byu",
      "semester",
      byuStar,
      "One Semester",
      "Mechanical Engineering",
      "After graduating high school early, Hyrum attended a single semester at BYU as a declared Mechanical Engineering major before leaving to serve a two-year mission for his church."
    ),
    makePlanet(
      "byu",
      "builders",
      byuStar,
      "Builders Elsewhere",
      "Leaving the Path",
      "During this time, he became disillusioned with the conventional academic path. College, he concluded, is an overpriced scam mostly filled with the blind leading the blind; new serious builders tend not to be there anymore, but instead building, and learning as they build."
    ),
  ],
  ORBITS_2,
  "departure"
);

const freemasonrySystem = packSystem(
  "freemasonry",
  THEME_LODGE,
  makeSun(freemasonryStar, body("freemasonry")),
  [
    makePlanet(
      "freemasonry",
      "path",
      freemasonryStar,
      "The Path In",
      "Esoteric & Moral",
      "Hyrum's interest in esoteric knowledge, moral formation, fraternity, and self-improvement eventually led him to Freemasonry. He received his third degree at the age of 20, becoming a Master Mason."
    ),
    makePlanet(
      "freemasonry",
      "reflects",
      freemasonryStar,
      "What It Reflects",
      "Discipline & Tradition",
      "While not central to his professional work, Freemasonry reflects his broader interest in disciplined self-development, inherited tradition, symbolism, and moral architecture."
    ),
  ],
  ORBITS_LODGE,
  "lodge"
);

/** All play solar systems keyed by constellation star id. Moroni excluded. */
export const SOLAR_SYSTEMS: Record<string, SolarSystemConfig> = {
  title: titleSystem,
  cosmism: cosmismSystem,
  christianity: christianitySystem,
  church: churchSystem,
  noah: noahSystem,
  cryopets: cryopetsSystem,
  hydradao: hydradaoSystem,
  dowellbio: dowellbioSystem,
  cryodao: cryodaoSystem,
  cryorat: cryoratSystem,
  spacebiostasis: spaceSystem,
  mta: mtaSystem,
  wwe: wweSystem,
  mission: missionSystem,
  byu: byuSystem,
  freemasonry: freemasonrySystem,
};

/** Stars that open a solar system on /play (every story except Moroni). */
export const SOLAR_STAR_IDS = new Set(Object.keys(SOLAR_SYSTEMS));

export function getSolarSystem(starId: string): SolarSystemConfig | null {
  return SOLAR_SYSTEMS[starId] ?? null;
}

export function hasSolarSystem(starId: string): boolean {
  return starId in SOLAR_SYSTEMS;
}
