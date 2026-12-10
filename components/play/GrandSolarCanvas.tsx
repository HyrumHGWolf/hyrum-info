"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Section, StarContent } from "@/lib/types";
import {
  GRAND_SYSTEM,
  GRAND_THEME,
  grandContent,
  grandSourceId,
  type PlanetPersonality,
} from "@/lib/play/grandSystem";
import {
  disposePlanetTextures,
  getPlanetTexture,
} from "@/lib/play/planetTextures";

interface Props {
  reducedMotion: boolean;
  interactive?: boolean;
  touchFriendly?: boolean;
  openDetailId?: string | null;
  /** Legend filter — dim bodies outside this section. */
  focusSection?: Section | null;
  /** Legend / panel selection — boost this body (constellation star id). */
  focusStarId?: string | null;
  labelRef?: RefObject<HTMLDivElement | null>;
  onDragStart?: () => void;
  onSelect?: (content: StarContent) => void;
  /** Show/hide planet + moon orbit rings. */
  showOrbitLines?: boolean;
}

type MoonBody = {
  pivot: THREE.Object3D;
  /** Primary visual (moon sphere, or belt group). */
  mesh: THREE.Object3D;
  hit: THREE.Mesh;
  speed: number;
  angle: number;
  size: number;
  content: StarContent;
  section: Section;
  sourceId: string;
  kind: "moon" | "belt";
  rockMats: THREE.MeshPhongMaterial[];
  /** Full-ring glow for asteroid belts (null for normal moons). */
  highlightRing: THREE.Mesh | null;
};

type PlanetBody = {
  pivot: THREE.Object3D;
  mesh: THREE.Mesh;
  hit: THREE.Mesh;
  moonHost: THREE.Object3D;
  spin: number;
  speed: number;
  angle: number;
  size: number;
  baseR: number;
  rz: number;
  eccentricity: number;
  /** Farthest moon orbit radius (0 if none) — used for inspect framing. */
  maxMoonR: number;
  content: StarContent;
  personality: PlanetPersonality;
  baseEmissive: number;
  section: Section;
  sourceId: string;
  moons: MoonBody[];
  moonOrbitMats: THREE.LineBasicMaterial[];
  orbitLine: THREE.Line | null;
};

const CLICK_PX = 5;
const CLICK_PX_TOUCH = 14;

function makeGlowTexture(stops: [number, string][]) {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return new THREE.Texture();
  ctx.clearRect(0, 0, size, size);
  const mid = size * 0.5;
  const g = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  for (const [t, color] of stops) g.addColorStop(t, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Whole-constellation solar system: Common Task sun, planets, moons. */
export default function GrandSolarCanvas({
  reducedMotion,
  interactive = true,
  touchFriendly = false,
  openDetailId = null,
  focusSection = null,
  focusStarId = null,
  labelRef,
  onDragStart,
  onSelect,
  showOrbitLines = true,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const touchFriendlyRef = useRef(touchFriendly);
  touchFriendlyRef.current = touchFriendly;
  const openDetailIdRef = useRef(openDetailId);
  openDetailIdRef.current = openDetailId;
  const focusSectionRef = useRef(focusSection);
  focusSectionRef.current = focusSection;
  const focusStarIdRef = useRef(focusStarId);
  focusStarIdRef.current = focusStarId;
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;
  const labelElRef = useRef(labelRef);
  labelElRef.current = labelRef;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const showOrbitLinesRef = useRef(showOrbitLines);
  showOrbitLinesRef.current = showOrbitLines;
  const dragNotified = useRef(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const { holo: HOLO, holoDim, holoCore, ambient, camZ, camY } = GRAND_THEME;
    const def = GRAND_SYSTEM;
    const sunContent = grandContent(def.sunId);
    const sunId = sunContent.id;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    const dpr = window.devicePixelRatio || 1;
    // AA is costly on retina; phone prefers fill-rate headroom over edge polish.
    const antialias = !touchFriendly && dpr <= 1.25;
    const renderer = new THREE.WebGLRenderer({
      antialias,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });
    renderer.setPixelRatio(Math.min(dpr, touchFriendly ? 1.5 : 1.75));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    // Shared meshes — avoid per-body geometry/material alloc.
    const geoCache = new Map<string, THREE.SphereGeometry>();
    const sphereGeo = (radius: number, seg: number) => {
      const key = `${radius.toFixed(3)}:${seg}`;
      let geo = geoCache.get(key);
      if (!geo) {
        geo = new THREE.SphereGeometry(radius, seg, seg);
        geoCache.set(key, geo);
      }
      return geo;
    };
    const ghostMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const planetSeg = touchFriendly ? 20 : 24;
    const moonSeg = touchFriendly ? 12 : 14;
    const hitSeg = 8;
    const rockGeoCache = new Map<string, THREE.IcosahedronGeometry>();
    const rockGeo = (r: number, detail: number) => {
      const key = `${r.toFixed(4)}:${detail}`;
      let g = rockGeoCache.get(key);
      if (!g) {
        g = new THREE.IcosahedronGeometry(r, detail);
        rockGeoCache.set(key, g);
      }
      return g;
    };

    const root = new THREE.Group();
    root.rotation.x = def.tilt;
    scene.add(root);
    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const system = new THREE.Group();
    root.add(system);

    // Soft ambient only — specular comes from the sun point light at origin.
    scene.add(new THREE.AmbientLight(ambient, 0.42));
    const sunLight = new THREE.PointLight(0xfff4e8, 4.2, 100, 1.55);
    sunLight.position.set(0, 0, 0);
    system.add(sunLight);
    // Gentle wrap so the night side isn’t pure black (no specular of its own).
    const wrap = new THREE.PointLight(HOLO, 0.35, 80, 2);
    wrap.position.set(0, 0, 0);
    system.add(wrap);

    // Fully opaque textured spheres — maps are tiny 256×128 canvases, one per body.
    const bodyMat = (
      tint: number,
      emissive: number = holoDim,
      map?: THREE.Texture
    ) =>
      new THREE.MeshPhongMaterial({
        color: map ? 0xffffff : tint,
        map: map ?? null,
        emissive,
        emissiveIntensity: 0.18,
        transparent: false,
        opacity: 1,
        // Soft matte sun highlight — still catches light, no glass sheen.
        shininess: 14,
        specular: 0x6a7a90,
        depthWrite: true,
      });

    // Solid opaque core (never see-through) + soft halo sprite around it.
    const sunCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff8f0,
      toneMapped: false,
      depthWrite: true,
      transparent: false,
    });
    const sunCoreR = Math.max(def.sunScale * 0.24, 1.05);
    const sunCore = new THREE.Mesh(sphereGeo(sunCoreR, planetSeg), sunCoreMat);
    system.add(sunCore);

    const coreTex = makeGlowTexture([
      [0, "rgba(255,255,255,1)"],
      [0.22, "rgba(255,252,245,1)"],
      [0.38, "rgba(255,248,235,0.9)"],
      [0.5, "rgba(220,230,255,0.4)"],
      [0.64, "rgba(140,180,240,0.1)"],
      [0.78, "rgba(0,0,0,0)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    const sun = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coreTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        opacity: 1,
      })
    );
    sun.scale.set(def.sunScale, def.sunScale, 1);
    system.add(sun);

    // Ecliptic dust — one soft plane of light that binds every world together
    // (zodiacal glow). Classier system cue than per-planet orbit diagrams.
    const eclipticTex = makeGlowTexture([
      [0, "rgba(255,248,235,0.55)"],
      [0.12, "rgba(236,228,210,0.28)"],
      [0.32, "rgba(190,205,230,0.12)"],
      [0.55, "rgba(140,165,210,0.045)"],
      [0.78, "rgba(90,120,170,0.012)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    const eclipticMat = new THREE.MeshBasicMaterial({
      map: eclipticTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      opacity: 0.55,
      toneMapped: false,
    });
    const eclipticR = 15.8;
    const ecliptic = new THREE.Mesh(
      new THREE.CircleGeometry(eclipticR, 64),
      eclipticMat
    );
    ecliptic.rotation.x = -Math.PI / 2;
    ecliptic.position.y = -0.02;
    ecliptic.renderOrder = -2;
    system.add(ecliptic);
    // Thin brighter inner veil — reads as light pooling near the sun.
    const eclipticInnerMat = eclipticMat.clone();
    eclipticInnerMat.opacity = 0.35;
    const eclipticInner = new THREE.Mesh(
      new THREE.CircleGeometry(eclipticR * 0.42, 48),
      eclipticInnerMat
    );
    eclipticInner.rotation.x = -Math.PI / 2;
    eclipticInner.position.y = -0.01;
    eclipticInner.renderOrder = -1;
    system.add(eclipticInner);

    // Soft hover halo — shows which world the label is naming.
    const hoverHaloTex = makeGlowTexture([
      [0, "rgba(255,255,255,0)"],
      [0.42, "rgba(255,255,255,0)"],
      [0.58, "rgba(220,235,255,0.55)"],
      [0.72, "rgba(180,210,255,0.28)"],
      [0.88, "rgba(120,160,230,0.06)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    const hoverHaloMat = new THREE.SpriteMaterial({
      map: hoverHaloTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    });
    const hoverHalo = new THREE.Sprite(hoverHaloMat);
    hoverHalo.scale.set(0.01, 0.01, 1);
    hoverHalo.visible = false;
    system.add(hoverHalo);
    const hoverLocal = new THREE.Vector3();
    /** Legend section / active-star bloom rings (like constellation star--match). */
    const matchHalos = new Map<string, THREE.Sprite>();
    const matchHaloMats: THREE.SpriteMaterial[] = [];
    const addMatchHalo = (bodyId: string) => {
      const mat = new THREE.SpriteMaterial({
        map: hoverHaloTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      });
      matchHaloMats.push(mat);
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(0.01, 0.01, 1);
      sprite.visible = false;
      system.add(sprite);
      matchHalos.set(bodyId, sprite);
    };

    const sunHit = new THREE.Mesh(
      sphereGeo(touchFriendly ? 2.2 : 1.75, hitSeg),
      ghostMat
    );
    sunHit.userData.bodyId = sunId;
    sunHit.userData.isMoon = false;
    system.add(sunHit);

    const anchorById = new Map<string, THREE.Object3D>();
    anchorById.set(sunId, sunCore);
    const contentById = new Map<string, StarContent>();
    contentById.set(sunId, sunContent);
    const pickables: THREE.Object3D[] = [sunHit];
    const orbitMats: THREE.LineDashedMaterial[] = [];
    const orbitLineObjects: THREE.Object3D[] = [];
    let lastOrbitLinesVisible = showOrbitLinesRef.current;
    const planets: PlanetBody[] = [];

    const ellipsePoints = (rx: number, rz: number, segments = 72) => {
      const curvePts = new THREE.EllipseCurve(
        0,
        0,
        rx,
        rz,
        0,
        Math.PI * 2,
        false,
        0
      ).getPoints(segments);
      return curvePts.map((p) => new THREE.Vector3(p.x, 0, p.y));
    };

    /** Planet sun-orbit rings — dotted so they stay light on screen. */
    const makeOrbit = (
      rx: number,
      rz: number,
      color: number = HOLO,
      _opacity = 0.1
    ) => {
      const mat = new THREE.LineDashedMaterial({
        color,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        dashSize: 0.2,
        gapSize: 0.34,
        linewidth: 1,
      });
      mat.userData.targetOpacity = 0.14;
      const pts = ellipsePoints(rx, rz);
      pts.push(pts[0].clone());
      const loop = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        mat
      );
      loop.computeLineDistances();
      orbitMats.push(mat);
      return loop;
    };

    /** Moon paths around a planet — solid so they stay easy to read up close. */
    const makeMoonOrbit = (
      r: number,
      color: number = HOLO,
      opacity = 0.14
    ) => {
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      mat.userData.targetOpacity = opacity;
      return new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(ellipsePoints(r, r, 64)),
        mat
      );
    };

    def.planets.forEach((pDef, i) => {
      const content = grandContent(pDef.starId);
      contentById.set(content.id, content);
      const rz = pDef.r * (1 - pDef.eccentricity);
      const orbitLine = makeOrbit(pDef.r, rz, pDef.tint, pDef.orbitOpacity);
      orbitLine.visible = lastOrbitLinesVisible;
      orbitLineObjects.push(orbitLine);
      system.add(orbitLine);

      const pivot = new THREE.Object3D();
      // Prefer authored phase so worlds aren't parked in a neat spoke pattern.
      const startAngle = pDef.phase ?? i * 1.7 + 0.4;
      const mesh = new THREE.Mesh(
        sphereGeo(pDef.size, planetSeg),
        bodyMat(pDef.tint, pDef.emissive, getPlanetTexture(pDef.starId))
      );
      // Same winding as Three.js rotateY / moons: (r cos θ, 0, −r sin θ).
      mesh.position.set(
        pDef.r * Math.cos(startAngle),
        0,
        -rz * Math.sin(startAngle)
      );
      // Keep planet hits inside the nearest moon orbit so they don't steal clicks.
      const baseHitR = touchFriendly
        ? Math.max(pDef.size * 4.5, 0.45)
        : Math.max(pDef.size * 3.2, 0.32);
      const nearestMoonR = pDef.moons.reduce(
        (m, x) => Math.min(m, x.r),
        Number.POSITIVE_INFINITY
      );
      const hitR = pDef.moons.length
        ? Math.min(baseHitR, Math.max(pDef.size * 1.35, nearestMoonR * 0.48))
        : baseHitR;
      const hit = new THREE.Mesh(sphereGeo(hitR, hitSeg), ghostMat);
      hit.position.copy(mesh.position);
      hit.userData.bodyId = content.id;
      hit.userData.isMoon = false;
      // Holder at the planet so moons don't inherit axial spin.
      const moonHost = new THREE.Object3D();
      moonHost.position.copy(mesh.position);
      pivot.add(mesh);
      pivot.add(hit);
      pivot.add(moonHost);
      system.add(pivot);
      pickables.push(hit);
      anchorById.set(content.id, mesh);

      const moons: MoonBody[] = [];
      const moonOrbitMats: THREE.LineBasicMaterial[] = [];

      pDef.moons.forEach((mDef, mi) => {
        const mContent = grandContent(mDef.starId);
        contentById.set(mContent.id, mContent);
        const moonTint = mDef.tint ?? pDef.tint;
        const kind = mDef.kind ?? "moon";
        const mPivot = new THREE.Object3D();
        const rockMats: THREE.MeshPhongMaterial[] = [];
        let visual: THREE.Object3D;
        let mHit: THREE.Mesh;
        let labelAnchor: THREE.Object3D;

        let highlightRing: THREE.Mesh | null = null;
        if (kind === "belt") {
          // Asteroid belt — many small rocks, one shared clickable torus.
          const belt = new THREE.Group();
          const count = touchFriendly ? 32 : 48;
          const seed =
            mDef.starId.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0) ||
            1;
          for (let i = 0; i < count; i++) {
            const t = i / count;
            const jitter = Math.sin(seed * 12.9898 + i * 78.233) * 0.5 + 0.5;
            const jitter2 = Math.sin(seed * 4.1 + i * 19.7) * 0.5 + 0.5;
            const a = t * Math.PI * 2 + jitter * 0.35;
            const rr = mDef.r * (0.88 + jitter * 0.22);
            const y = (jitter2 - 0.5) * mDef.r * 0.16;
            const rs = mDef.size * (0.45 + jitter * 1.1);
            const mat = bodyMat(
              moonTint,
              pDef.emissive,
              i % 3 === 0 ? getPlanetTexture(mDef.starId) : undefined
            );
            if (i % 3 !== 0) {
              const shade = 0.55 + jitter * 0.55;
              mat.color.setRGB(
                (((moonTint >> 16) & 255) / 255) * shade,
                (((moonTint >> 8) & 255) / 255) * (shade * 0.92),
                ((moonTint & 255) / 255) * (shade * 0.85)
              );
            }
            rockMats.push(mat);
            const rock = new THREE.Mesh(rockGeo(rs, 0), mat);
            rock.position.set(Math.cos(a) * rr, y, -Math.sin(a) * rr);
            rock.rotation.set(jitter * 6, jitter2 * 6, (1 - jitter) * 4);
            rock.scale.set(
              0.7 + jitter * 0.8,
              0.55 + jitter2 * 0.9,
              0.65 + (1 - jitter) * 0.7
            );
            belt.add(rock);
          }
          const tube = touchFriendly ? 0.16 : 0.11;
          mHit = new THREE.Mesh(
            new THREE.TorusGeometry(mDef.r, tube, 6, 40),
            ghostMat
          );
          mHit.rotation.x = Math.PI / 2;
          mHit.userData.bodyId = mContent.id;
          mHit.userData.isMoon = true;
          // Full-ring bloom so highlight covers the whole belt, not one rock.
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xd8e8ff,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          });
          highlightRing = new THREE.Mesh(
            new THREE.TorusGeometry(mDef.r, tube * 2.4, 10, 72),
            ringMat
          );
          highlightRing.rotation.x = Math.PI / 2;
          highlightRing.visible = false;
          labelAnchor = new THREE.Object3D();
          labelAnchor.position.set(mDef.r, 0.02, 0);
          mPivot.add(belt);
          mPivot.add(mHit);
          mPivot.add(highlightRing);
          mPivot.add(labelAnchor);
          visual = belt;
        } else {
          const mMesh = new THREE.Mesh(
            sphereGeo(mDef.size, moonSeg),
            bodyMat(moonTint, pDef.emissive, getPlanetTexture(mDef.starId))
          );
          mMesh.position.x = mDef.r;
          // Generous moon targets — still smaller than the gap to the planet hit.
          const mHitR = touchFriendly
            ? Math.max(mDef.size * 8, Math.min(0.42, mDef.r * 0.45))
            : Math.max(mDef.size * 6.5, Math.min(0.32, mDef.r * 0.4));
          mHit = new THREE.Mesh(sphereGeo(mHitR, hitSeg), ghostMat);
          mHit.position.x = mDef.r;
          mHit.userData.bodyId = mContent.id;
          mHit.userData.isMoon = true;
          mPivot.add(mMesh);
          mPivot.add(mHit);
          visual = mMesh;
          labelAnchor = mMesh;
          // Same circular path the moon travels (pivot rotateY + position.x = r).
          const moonOrbit = makeMoonOrbit(mDef.r, moonTint, 0.14);
          moonOrbit.visible = lastOrbitLinesVisible;
          moonOrbitMats.push(moonOrbit.material as THREE.LineBasicMaterial);
          orbitLineObjects.push(moonOrbit);
          moonHost.add(moonOrbit);
        }

        mPivot.rotation.y = mi * 2.1 + 0.5;
        moonHost.add(mPivot);
        pickables.push(mHit);
        anchorById.set(mContent.id, labelAnchor);
        moons.push({
          pivot: mPivot,
          mesh: visual,
          hit: mHit,
          speed: mDef.speed,
          angle: mPivot.rotation.y,
          size: mDef.size,
          content: mContent,
          section: mContent.section,
          sourceId: mDef.starId,
          highlightRing,
          kind,
          rockMats,
        });
      });

      planets.push({
        pivot,
        mesh,
        hit,
        moonHost,
        spin: pDef.spin,
        speed: pDef.speed,
        angle: startAngle,
        size: pDef.size,
        baseR: pDef.r,
        rz,
        eccentricity: pDef.eccentricity,
        maxMoonR: pDef.moons.reduce((m, x) => Math.max(m, x.r), 0),
        content,
        personality: pDef.personality,
        baseEmissive: 0.32,
        section: content.section,
        sourceId: pDef.starId,
        moons,
        moonOrbitMats,
        orbitLine,
      });
    });

    // Sun participates in legend section filters (motivations).
    const sunSection = sunContent.section;
    const sunSourceId = def.sunId;

    // Phone: pull back so the full ring system fits; pinch zooms in from there.
    // When zoomed in, look can pan across the system (not locked to the sun),
    // but the target stays clamped inside the outer orbit so you can't drift away.
    const CAM_Z = touchFriendly ? 50 : camZ;
    const CAM_Y = touchFriendly ? 12 : camY;
    const HOME_FOV = touchFriendly ? 46 : 40;
    const homeDir = new THREE.Vector3(0, CAM_Y, CAM_Z).normalize();
    const overviewDistBase = Math.hypot(CAM_Y, CAM_Z);
    let overviewDist = overviewDistBase;
    const overviewDistMin = overviewDistBase * (touchFriendly ? 0.28 : 0.4);
    const overviewDistMax = overviewDistBase * (touchFriendly ? 1.05 : 1.15);
    const systemRadius =
      def.planets.reduce((m, p) => Math.max(m, p.r), 8) + 0.6;
    const overviewLook = new THREE.Vector3(0, 0, 0);
    const overviewOrigin = new THREE.Vector3(0, 0, 0);
    const panRight = new THREE.Vector3();
    const panUp = new THREE.Vector3();
    const homeCam = homeDir.clone().multiplyScalar(overviewDist);
    const homeLook = new THREE.Vector3(0, 0, 0);
    const smoothCam = homeCam.clone();
    const smoothLook = homeLook.clone();
    const focusTarget = new THREE.Vector3();
    const focusCam = new THREE.Vector3();
    const focusView = new THREE.Vector3();
    const focusRight = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);

    /** 0 = fit-all (sun-locked), 1 = fully zoomed in (free to roam within system). */
    const overviewZoomIn = () => {
      const span = overviewDistBase - overviewDistMin;
      if (span <= 1e-6) return 0;
      return THREE.MathUtils.clamp(
        (overviewDistBase - overviewDist) / span,
        0,
        1
      );
    };

    const clampOverviewLook = () => {
      const zoomT = overviewZoomIn();
      // Fully zoomed out → stuck on the sun; zoomed in → roam up to outer rings.
      const maxR = systemRadius * (0.08 + 0.92 * zoomT);
      const len = Math.hypot(overviewLook.x, overviewLook.z);
      if (len > maxR && len > 1e-6) {
        const s = maxR / len;
        overviewLook.x *= s;
        overviewLook.z *= s;
      }
      overviewLook.y = THREE.MathUtils.clamp(
        overviewLook.y,
        -systemRadius * 0.12,
        systemRadius * 0.18
      );
    };

    const applyOverviewPan = (dx: number, dy: number) => {
      // Screen-space drag → move look target across the orbital plane.
      panRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      panUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
      const scale = overviewDist * 0.0022;
      overviewLook.addScaledVector(panRight, -dx * scale);
      overviewLook.addScaledVector(panUp, dy * scale);
      clampOverviewLook();
      syncOverviewCam();
    };
    /** Inspect pivot: look stays on the planet; camera can orbit around it. */
    let lockedId: string | null = null;
    const lockedCam = new THREE.Vector3();
    const lockedLook = new THREE.Vector3();
    const inspectOffset = new THREE.Vector3();
    const inspectSpherical = new THREE.Spherical();
    camera.fov = HOME_FOV;
    camera.updateProjectionMatrix();
    camera.position.copy(homeCam);
    camera.lookAt(homeLook);

    const syncOverviewCam = () => {
      clampOverviewLook();
      homeLook.copy(overviewLook);
      homeCam.copy(overviewLook).addScaledVector(homeDir, overviewDist);
    };

    const applyInspectOrbit = (yaw: number, pitch: number) => {
      inspectSpherical.theta -= yaw;
      inspectSpherical.phi = THREE.MathUtils.clamp(
        inspectSpherical.phi - pitch,
        0.18,
        Math.PI * 0.82
      );
      inspectOffset.setFromSpherical(inspectSpherical);
      lockedCam.copy(lockedLook).add(inspectOffset);
    };

    const captureInspectSphere = () => {
      inspectOffset.subVectors(lockedCam, lockedLook);
      if (inspectOffset.lengthSq() < 1e-6) inspectOffset.set(0, 0.4, 1);
      inspectSpherical.setFromVector3(inspectOffset);
      inspectSpherical.phi = THREE.MathUtils.clamp(
        inspectSpherical.phi,
        0.18,
        Math.PI * 0.82
      );
      inspectOffset.setFromSpherical(inspectSpherical);
      lockedCam.copy(lockedLook).add(inspectOffset);
    };

    type InspectInfo = {
      familyKey: string;
      memberIds: Set<string>;
      anchor: THREE.Object3D;
      dist: number;
      fov: number;
      planet: PlanetBody | null;
    };

    /** Frame a planet + its moons as one family (moon clicks keep the same shot). */
    const resolveInspect = (id: string): InspectInfo | null => {
      if (id === sunId) {
        return {
          familyKey: sunId,
          memberIds: new Set([sunSourceId]),
          anchor: sunCore as THREE.Object3D,
          dist: Math.max(def.sunScale * 1.15, 4.2),
          fov: 30,
          planet: null,
        };
      }
      const asPlanet = planets.find((p) => p.content.id === id);
      const parent =
        asPlanet ??
        planets.find((p) => p.moons.some((m) => m.content.id === id));
      if (!parent) return null;
      const memberIds = new Set<string>([
        parent.sourceId,
        ...parent.moons.map((m) => m.sourceId),
      ]);
      const hasMoons = parent.maxMoonR > 0;
      // Pull back enough that every moon orbit fits with room to click.
      const moonSpan = hasMoons ? parent.maxMoonR * 4.2 : 0;
      const bodySpan = parent.size * 6;
      const span = Math.max(moonSpan, bodySpan, 1.05);
      return {
        familyKey: parent.content.id,
        memberIds,
        anchor: parent.mesh,
        dist: span * (hasMoons ? 2.55 : 1.9),
        fov: hasMoons ? 36 : 28,
        planet: parent,
      };
    };

    let inspectCacheId: string | null = null;
    let inspectCache: InspectInfo | null = null;
    const getInspect = (id: string | null) => {
      if (!id) {
        inspectCacheId = null;
        inspectCache = null;
        return null;
      }
      if (id === inspectCacheId) return inspectCache;
      inspectCacheId = id;
      inspectCache = resolveInspect(id);
      return inspectCache;
    };

    let mountRect = mount.getBoundingClientRect();
    const setSize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      mountRect = mount.getBoundingClientRect();
    };
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(mount);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const ndc = new THREE.Vector3();
    const labelWorld = new THREE.Vector3();
    const labelRadiusById = new Map<string, number>();
    labelRadiusById.set(sunId, Math.max(sunCoreR * 1.15, 0.55));
    addMatchHalo(sunId);
    planets.forEach((p) => {
      labelRadiusById.set(p.content.id, Math.max(p.size * 1.8, 0.12));
      addMatchHalo(p.content.id);
      p.moons.forEach((m) => {
        labelRadiusById.set(
          m.content.id,
          m.kind === "belt"
            ? Math.max(m.size * 6, 0.35)
            : Math.max(m.size * 1.8, 0.12)
        );
        addMatchHalo(m.content.id);
      });
    });
    const sectionByBodyId = new Map<string, Section>();
    const beltById = new Map<string, MoonBody>();
    sectionByBodyId.set(sunId, sunContent.section);
    planets.forEach((p) => {
      sectionByBodyId.set(p.content.id, p.section);
      p.moons.forEach((m) => {
        sectionByBodyId.set(m.content.id, m.section);
        if (m.highlightRing) beltById.set(m.content.id, m);
      });
    });

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = mountRect;
      const rw = rect.width || 1;
      const rh = rect.height || 1;
      pointer.x = ((e.clientX - rect.left) / rw) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rh) * 2 + 1;
    };

    const projectWorldToScreen = (obj: THREE.Object3D) => {
      obj.updateWorldMatrix(true, false);
      obj.getWorldPosition(ndc);
      ndc.project(camera);
      const rect = mountRect;
      return {
        x: rect.left + (ndc.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-ndc.y * 0.5 + 0.5) * rect.height,
        behind: ndc.z > 1,
      };
    };

    const labelLiftPx = (bodyId: string) => {
      const anchor = anchorById.get(bodyId);
      if (!anchor) return 28;
      anchor.getWorldPosition(labelWorld);
      const dist = Math.max(camera.position.distanceTo(labelWorld), 0.001);
      const worldR = labelRadiusById.get(bodyId) ?? 0.2;
      const vFov = (camera.fov * Math.PI) / 180;
      const pxPerUnit =
        mountRect.height / (2 * Math.tan(vFov / 2) * dist);
      return worldR * pxPerUnit + 10;
    };

    const isMoonContentId = (id: string) =>
      planets.some((p) => p.moons.some((m) => m.content.id === id));

    const pickBodyId = () => {
      if (!interactiveRef.current) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (!hits.length) return null;
      const detailId = openDetailIdRef.current;
      const nearest = hits[0].distance;
      let best = hits[0];
      if (!detailId) {
        // Overview: tiny moon bias so planets don't steal close moon clicks.
        for (const h of hits) {
          if (h.distance > nearest + 0.08) break;
          if (h.object.userData.isMoon && !best.object.userData.isMoon) {
            best = h;
          }
        }
      } else if (isMoonContentId(detailId)) {
        // Viewing a moon: prefer the parent planet when both are near so
        // clicking back doesn't keep re-selecting the moon.
        for (const h of hits) {
          if (h.distance > nearest + 0.12) break;
          if (!h.object.userData.isMoon && best.object.userData.isMoon) {
            best = h;
          }
        }
      }
      const id = best.object.userData.bodyId as string | undefined;
      return id && contentById.has(id) ? id : null;
    };

    let mode: "none" | "pan" | "pinch" = "none";
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let velY = 0;
    let velX = 0;
    let moved = false;
    let downBody: StarContent | null = null;
    let hoverId: string | null = null;
    let pointerInside = false;
    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartSpan = 0;
    let pinchStartOverview = overviewDist;
    let pinchStartInspectR = 1;
    const ORBIT_CW = -1;
    const clickSlop = () =>
      touchFriendlyRef.current ? CLICK_PX_TOUCH : CLICK_PX;

    const applyTumble = (yaw: number, pitch: number) => {
      if (yaw) root.rotateOnWorldAxis(axisY, yaw);
      if (pitch) root.rotateOnWorldAxis(axisX, pitch);
    };

    const pinchSpan = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const applyPinchZoom = (factor: number) => {
      if (openDetailIdRef.current && lockedId) {
        const base =
          getInspect(openDetailIdRef.current)?.dist ?? pinchStartInspectR;
        inspectSpherical.radius = THREE.MathUtils.clamp(
          pinchStartInspectR * factor,
          base * 0.4,
          base * 3.2
        );
        inspectOffset.setFromSpherical(inspectSpherical);
        lockedCam.copy(lockedLook).add(inspectOffset);
      } else {
        overviewDist = THREE.MathUtils.clamp(
          pinchStartOverview * factor,
          overviewDistMin,
          overviewDistMax
        );
        syncOverviewCam();
      }
    };

    const applyWheelZoom = (deltaY: number) => {
      const factor = Math.exp(deltaY * 0.00115);
      if (openDetailIdRef.current && lockedId) {
        const base =
          getInspect(openDetailIdRef.current)?.dist ??
          inspectSpherical.radius;
        inspectSpherical.radius = THREE.MathUtils.clamp(
          inspectSpherical.radius * factor,
          base * 0.4,
          base * 3.2
        );
        inspectOffset.setFromSpherical(inspectSpherical);
        lockedCam.copy(lockedLook).add(inspectOffset);
      } else {
        overviewDist = THREE.MathUtils.clamp(
          overviewDist * factor,
          overviewDistMin,
          overviewDistMax
        );
        syncOverviewCam();
      }
    };

    const hideLabel = () => {
      hoverId = null;
      const el = labelElRef.current?.current;
      if (el) {
        el.classList.remove("is-visible");
        el.textContent = "";
      }
      mount.classList.remove("is-over-planet", "is-over-body");
    };

    const syncLabel = () => {
      const el = labelElRef.current?.current;
      if (!el || !hoverId || mode !== "none" || !interactiveRef.current) {
        if (el && !hoverId) {
          el.classList.remove("is-visible");
        }
        return;
      }
      const content = contentById.get(hoverId);
      const anchor = anchorById.get(hoverId);
      if (!content || !anchor) {
        hideLabel();
        return;
      }
      const screen = projectWorldToScreen(anchor);
      if (screen.behind) {
        el.classList.remove("is-visible");
        return;
      }
      el.textContent = content.name.toUpperCase();
      el.style.left = `${screen.x}px`;
      el.style.top = `${screen.y - labelLiftPx(hoverId)}px`;
      el.classList.add("is-visible");
    };

    const updateHoverFromPointer = () => {
      if (!interactiveRef.current || mode !== "none" || !pointerInside) {
        hideLabel();
        return;
      }
      const id = pickBodyId();
      hoverId = id;
      if (!id) {
        mount.classList.remove("is-over-planet", "is-over-body");
        const el = labelElRef.current?.current;
        if (el) {
          el.classList.remove("is-visible");
          el.textContent = "";
        }
        return;
      }
      mount.classList.add("is-over-body");
      mount.classList.toggle("is-over-planet", id !== sunId);
      syncLabel();
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      setPointerFromEvent(e);
      pointerInside = true;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        mount.setPointerCapture(e.pointerId);
      } catch {
        /* */
      }

      if (activePointers.size >= 2) {
        mode = "pinch";
        pinchStartSpan = pinchSpan();
        pinchStartOverview = overviewDist;
        pinchStartInspectR = inspectSpherical.radius || 1;
        moved = true;
        downBody = null;
        velX = 0;
        velY = 0;
        hideLabel();
        mount.classList.add("is-dragging");
        mount.classList.remove("is-panning");
        return;
      }

      lastX = e.clientX;
      lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
      velX = 0;
      velY = 0;
      moved = false;
      const id = pickBodyId();
      downBody = id ? contentById.get(id) ?? null : null;
      mode = "pan";
      mount.classList.add("is-dragging", "is-panning");
      if (id && touchFriendlyRef.current) {
        hoverId = id;
        mount.classList.add("is-over-body");
        mount.classList.toggle("is-over-planet", id !== sunId);
        syncLabel();
      } else hideLabel();
    };
    const onMove = (e: PointerEvent) => {
      setPointerFromEvent(e);
      pointerInside = true;
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (mode === "pinch" && activePointers.size >= 2) {
        const span = pinchSpan();
        if (span > 1 && pinchStartSpan > 1) {
          // Fingers closer → zoom in (smaller camera distance).
          applyPinchZoom(pinchStartSpan / span);
        }
        if (!dragNotified.current) {
          dragNotified.current = true;
          onDragStartRef.current?.();
        }
        return;
      }

      if (mode === "none") {
        updateHoverFromPointer();
        return;
      }
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const slop = clickSlop();
      if (
        !moved &&
        (Math.abs(e.clientX - downX) > slop || Math.abs(e.clientY - downY) > slop)
      ) {
        moved = true;
        if (touchFriendlyRef.current) hideLabel();
      }
      if (!dragNotified.current && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        dragNotified.current = true;
        onDragStartRef.current?.();
      }
      if (openDetailIdRef.current && lockedId) {
        // Orbit the camera around the focused planet (look outward at the system).
        velY = dx * 0.0048;
        velX = dy * 0.0034;
        applyInspectOrbit(velY, velX);
        return;
      }
      // Phone + zoomed in: pan across the system instead of spinning around the sun.
      if (touchFriendlyRef.current && overviewZoomIn() > 0.06) {
        applyOverviewPan(dx, dy);
        velY = 0;
        velX = 0;
        return;
      }
      velY = dx * 0.0035;
      velX = dy * 0.0028;
      applyTumble(velY, velX);
    };
    const onUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      try {
        mount.releasePointerCapture(e.pointerId);
      } catch {
        /* */
      }

      if (mode === "pinch") {
        if (activePointers.size >= 2) {
          pinchStartSpan = pinchSpan();
          pinchStartOverview = overviewDist;
          pinchStartInspectR = inspectSpherical.radius;
          return;
        }
        if (activePointers.size === 1) {
          mode = "pan";
          const rem = activePointers.values().next().value;
          if (rem) {
            lastX = rem.x;
            lastY = rem.y;
          }
          downBody = null;
          mount.classList.add("is-panning");
          return;
        }
        mode = "none";
        mount.classList.remove("is-dragging", "is-panning");
        downBody = null;
        return;
      }

      if (mode === "none") return;
      mode = "none";
      mount.classList.remove("is-dragging", "is-panning");
      const slop = clickSlop();
      if (
        !moved &&
        downBody &&
        interactiveRef.current &&
        Math.abs(e.clientX - downX) <= slop &&
        Math.abs(e.clientY - downY) <= slop
      ) {
        onSelectRef.current?.(downBody);
      }
      downBody = null;
      setPointerFromEvent(e);
      if (touchFriendlyRef.current) hideLabel();
      else updateHoverFromPointer();
    };
    const onLeave = () => {
      pointerInside = false;
      if (mode === "none") hideLabel();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      applyWheelZoom(e.deltaY);
      if (!dragNotified.current) {
        dragNotified.current = true;
        onDragStartRef.current?.();
      }
    };

    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerup", onUp);
    mount.addEventListener("pointercancel", onUp);
    mount.addEventListener("pointerleave", onLeave);
    mount.addEventListener("wheel", onWheel, { passive: false });

    let raf = 0;
    let lastOrbitFocusKey = "";
    let lastDualHex = -1;
    let lastSunLitKey = "";
    const ts = def.timeScale;
    const planetOrbitStep = planets.map(
      (p) => ORBIT_CW * Math.abs(p.speed) * 0.0062 * ts
    );
    const moonOrbitStep = planets.map((p) =>
      p.moons.map((m) => ORBIT_CW * Math.abs(m.speed) * 0.00275 * ts)
    );
    const idleSpinStep = -Math.abs(def.idleSpin) * ts;
    const sunMat = sun.material as THREE.SpriteMaterial;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const now = performance.now();

      const detailId = openDetailIdRef.current;
      const inspectFamily = getInspect(detailId);
      const inspecting = !!inspectFamily;

      if (!reducedMotion) {
        const tSec = now * 0.001;
        const sunBreath = 1 + Math.sin(now * 0.0011) * 0.018;
        sun.scale.set(
          def.sunScale * sunBreath,
          def.sunScale * sunBreath,
          1
        );
        sunCore.scale.setScalar(sunBreath);
        // Quiet breath on the ecliptic so the shared plane feels alive, not static.
        eclipticMat.opacity = 0.48 + Math.sin(now * 0.00055) * 0.04;
        eclipticInnerMat.opacity = 0.3 + Math.sin(now * 0.0007 + 1.1) * 0.05;

        const focusSec = focusSectionRef.current;
        const focusId = focusStarIdRef.current;
        const familyIds = inspectFamily?.memberIds ?? null;
        const focusOn = (section: Section, sourceId: string) => {
          // While zoomed, keep the whole planet+moon family lit for clicking.
          if (familyIds) return familyIds.has(sourceId);
          if (focusId) return sourceId === focusId;
          if (focusSec) return section === focusSec;
          return true;
        };

        const orbitsVisible = showOrbitLinesRef.current;
        if (orbitsVisible !== lastOrbitLinesVisible) {
          lastOrbitLinesVisible = orbitsVisible;
          for (const line of orbitLineObjects) line.visible = orbitsVisible;
        }

        const orbitFocusKey = `${focusSec ?? ""}|${focusId ?? ""}|${
          familyIds ? inspectFamily?.familyKey : ""
        }`;
        const orbitFocusChanged = orbitFocusKey !== lastOrbitFocusKey;
        if (orbitFocusChanged) {
          lastOrbitFocusKey = orbitFocusKey;
          const dimOrbits = !!(focusSec || focusId || familyIds);
          orbitMats.forEach((m) => {
            const target = (m.userData.targetOpacity as number) ?? 0.1;
            m.opacity = dimOrbits ? target * 0.35 : target;
          });
        }

        const inspecting = !!openDetailIdRef.current;
        {
          const on = focusOn(sunSection, sunSourceId);
          const sunHovered =
            hoverId === sunId && mode === "none" && !inspecting;
          const key = `${on ? 1 : 0}:${sunHovered ? 1 : 0}`;
          if (key !== lastSunLitKey) {
            lastSunLitKey = key;
            sunMat.opacity = sunHovered || on ? 1 : 0.28;
            // Keep the core solid — dim by color, never by alpha.
            sunCoreMat.color.setHex(
              sunHovered ? 0xffffff : on ? 0xfff8f0 : 0x6a7888
            );
          }
        }

        // Park only the focused planet so the look-pivot stays put; others keep moving.
        const parked = inspectFamily?.planet ?? null;

        for (let i = 0; i < planets.length; i++) {
          const p = planets[i];
          if (p !== parked) {
            p.angle += planetOrbitStep[i];
          }
          const x = p.baseR * Math.cos(p.angle);
          const z = -p.rz * Math.sin(p.angle);
          p.mesh.position.set(x, 0, z);
          p.hit.position.set(x, 0, z);
          p.moonHost.position.set(x, 0, z);
          p.mesh.rotation.y += p.spin * ts;

          const mat = p.mesh.material as THREE.MeshPhongMaterial;
          const lit = focusOn(p.section, p.sourceId);
          const inFamily = !!familyIds && familyIds.has(p.sourceId);
          const planetHovered =
            hoverId === p.content.id && mode === "none" && !inspecting;
          let em = p.baseEmissive;
          switch (p.personality) {
            case "radiant":
              em = 0.28 + 0.18 * (0.5 + 0.5 * Math.sin(tSec * 0.35 + i));
              break;
            case "warm":
              em = 0.32 + 0.08 * (0.5 + 0.5 * Math.sin(tSec * 0.18));
              break;
            case "cryo":
              em = 0.26 + 0.12 * (0.5 + 0.5 * Math.sin(tSec * 0.4 + p.angle));
              break;
            case "regen":
              em = 0.26 + 0.16 * Math.max(0, Math.sin(tSec * 0.28));
              break;
            case "neural": {
              const pulse = Math.sin(tSec * 1.1 + i * 1.7);
              em = pulse > 0.85 ? 0.55 : 0.26;
              break;
            }
            case "stasis": {
              em = 0.22;
              const yBob = Math.sin(tSec * 0.12 + i) * 0.04;
              p.mesh.position.y = yBob;
              p.hit.position.y = yBob;
              p.moonHost.position.y = yBob;
              break;
            }
            case "dual": {
              em = 0.26 + 0.14 * (0.5 + 0.5 * Math.sin(tSec * 0.25));
              // Faith gold ↔ frontier violet — matches MTA dual theme.
              const hex = Math.sin(tSec * 0.22) > 0 ? 0xffe8c8 : 0xd8d0ff;
              if (hex !== lastDualHex) {
                lastDualHex = hex;
                mat.color.setHex(hex);
              }
              break;
            }
            case "academic":
              em = 0.28;
              break;
            case "ceremonial":
              em = 0.3 + 0.08 * (0.5 + 0.5 * Math.sin(tSec * 0.12));
              break;
          }
          const sectionMatch = !!focusSec && p.section === focusSec;
          const starMatch = !!focusId && p.sourceId === focusId;
          let emOut = lit ? em : em * 0.18;
          if (sectionMatch) emOut = Math.max(emOut * 1.55, 0.55);
          if (starMatch) emOut = Math.max(emOut * 1.9, 0.85);
          if (planetHovered) emOut = Math.max(emOut * 1.9, 0.72);
          mat.emissiveIntensity = emOut;
          const meshScale =
            planetHovered || starMatch
              ? 1.12
              : sectionMatch
                ? 1.06
                : 1;
          if (Math.abs(p.mesh.scale.x - meshScale) > 0.002) {
            p.mesh.scale.setScalar(meshScale);
          }

          // While inspecting this family, grow the planet target a bit and keep
          // moon targets modest so you can click back to the planet cleanly.
          const wantPlanetHit = inFamily ? 1.65 : 1;
          if (p.hit.scale.x !== wantPlanetHit) {
            p.hit.scale.setScalar(wantPlanetHit);
          }

          if (orbitFocusChanged) {
            p.moonOrbitMats.forEach((om) => {
              const target = (om.userData.targetOpacity as number) ?? 0.06;
              if (inFamily) om.opacity = Math.max(target * 2.8, 0.18);
              else if (familyIds) om.opacity = target * 0.2;
              else om.opacity = target;
            });
          }

          const steps = moonOrbitStep[i];
          for (let mi = 0; mi < p.moons.length; mi++) {
            const m = p.moons[mi];
            m.angle += steps[mi];
            m.pivot.rotation.y = m.angle;
            const mLit = focusOn(m.section, m.sourceId);
            const moonHovered =
              hoverId === m.content.id && mode === "none" && !inspecting;
            const moonSectionMatch = !!focusSec && m.section === focusSec;
            const moonStarMatch = !!focusId && m.sourceId === focusId;
            let emMoon = mLit ? (inFamily ? 0.45 : 0.32) : 0.1;
            if (moonSectionMatch) emMoon = Math.max(emMoon, 0.5);
            if (moonStarMatch) emMoon = Math.max(emMoon, 0.75);
            if (moonHovered) emMoon = Math.max(emMoon * 2.1, 0.75);
            if (m.kind === "belt") {
              const beltLit =
                moonHovered || moonStarMatch || moonSectionMatch;
              for (const rm of m.rockMats) {
                rm.emissiveIntensity = beltLit
                  ? Math.max(emMoon, 0.55)
                  : emMoon;
              }
              const beltScale = beltLit ? 1.08 : 1;
              if (m.mesh.scale.x !== beltScale) {
                m.mesh.scale.setScalar(beltScale);
              }
            } else {
              const mMat = (m.mesh as THREE.Mesh)
                .material as THREE.MeshPhongMaterial;
              mMat.emissiveIntensity = emMoon;
              const moonScale = moonHovered ? 1.18 : 1;
              if (m.mesh.scale.x !== moonScale) {
                m.mesh.scale.setScalar(moonScale);
              }
            }
            const wantHit = inFamily ? (m.kind === "belt" ? 1.15 : 1.35) : 1;
            if (m.hit.scale.x !== wantHit) m.hit.scale.setScalar(wantHit);
          }
        }

        if (mode === "none") {
          if (inspecting && lockedId) {
            if (Math.abs(velY) > 0.00005 || Math.abs(velX) > 0.00005) {
              applyInspectOrbit(velY, velX);
              velY *= 0.92;
              velX *= 0.92;
            }
          } else if (!inspecting) {
            if (Math.abs(velY) > 0.00005 || Math.abs(velX) > 0.00005) {
              applyTumble(velY, velX);
              velY *= 0.94;
              velX *= 0.94;
            } else {
              root.rotateY(idleSpinStep);
            }
          }
        }
      }

      // Zoom to a locked still shot (runs even with reduced motion).
      {
        const inspect = inspectFamily;
        const wantFov = inspect ? inspect.fov : HOME_FOV;
        if (inspect) {
          // Lock per planet family so moon clicks don't re-spin the camera.
          if (inspect.familyKey !== lockedId) {
            lockedId = inspect.familyKey;
            inspect.anchor.updateWorldMatrix(true, false);
            inspect.anchor.getWorldPosition(lockedLook);
            // Push in along the current view, then orbit around that pivot.
            focusView.subVectors(smoothCam, lockedLook);
            if (focusView.lengthSq() < 1e-4) focusView.set(0.4, 0.55, 1);
            focusView.normalize();
            focusView.y = Math.max(focusView.y, 0.32);
            focusView.normalize();
            lockedCam
              .copy(lockedLook)
              .addScaledVector(focusView, inspect.dist);
            // Panel on the right — bias so moons sit in the clear left/center.
            focusRight.crossVectors(focusView, worldUp);
            if (focusRight.lengthSq() < 1e-6) focusRight.set(1, 0, 0);
            else focusRight.normalize();
            lockedCam.addScaledVector(focusRight, inspect.dist * 0.42);
            captureInspectSphere();
            velX = 0;
            velY = 0;
          }
          focusCam.copy(lockedCam);
          focusTarget.copy(lockedLook);
        } else {
          lockedId = null;
          // Zooming back out gently re-centers on the sun so you can't get lost.
          if (touchFriendlyRef.current && overviewZoomIn() < 0.2) {
            overviewLook.lerp(overviewOrigin, 0.08);
          }
          syncOverviewCam();
          focusCam.copy(homeCam);
          focusTarget.copy(homeLook);
        }
        const camLerp = reducedMotion ? 1 : 0.12;
        const lookLerp = reducedMotion ? 1 : 0.14;
        smoothCam.lerp(focusCam, camLerp);
        smoothLook.lerp(focusTarget, lookLerp);
        camera.position.copy(smoothCam);
        camera.lookAt(smoothLook);
        const nextFov = THREE.MathUtils.lerp(
          camera.fov,
          wantFov,
          reducedMotion ? 1 : 0.1
        );
        if (Math.abs(nextFov - camera.fov) > 0.01) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        } else {
          camera.fov = nextFov;
        }
      }

      // Legend section match rings + hover halo.
      // Belts use a full torus glow; other bodies use the point sprite.
      {
        const focusSecNow = focusSectionRef.current;
        const focusIdNow = focusStarIdRef.current;
        const zoomed = !!openDetailIdRef.current;
        const pulse = reducedMotion
          ? 1
          : 1 + 0.04 * Math.sin(now * 0.0032);

        const setBeltRing = (
          belt: MoonBody,
          on: boolean,
          strength: number
        ) => {
          const ring = belt.highlightRing;
          if (!ring) return;
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (!on) {
            ring.visible = false;
            mat.opacity = 0;
            return;
          }
          ring.visible = true;
          mat.opacity = (0.1 + strength * 0.16) * pulse;
          const s = 1 + strength * 0.04 * pulse;
          ring.scale.set(s, s, s);
        };

        // Reset belt rings each frame, then enable matches / hover.
        for (const belt of beltById.values()) setBeltRing(belt, false, 0);

        for (const [bodyId, sprite] of matchHalos) {
          const src = grandSourceId(bodyId);
          const section = sectionByBodyId.get(bodyId);
          const isSectionMatch =
            !!focusSecNow && section === focusSecNow && !zoomed;
          const isStarMatch = !!focusIdNow && src === focusIdNow;
          const belt = beltById.get(bodyId);
          if (!isSectionMatch && !isStarMatch) {
            sprite.visible = false;
            (sprite.material as THREE.SpriteMaterial).opacity = 0;
            continue;
          }
          if (belt) {
            sprite.visible = false;
            (sprite.material as THREE.SpriteMaterial).opacity = 0;
            setBeltRing(belt, true, isStarMatch ? 1 : 0.7);
            continue;
          }
          const anchor = anchorById.get(bodyId);
          if (!anchor) {
            sprite.visible = false;
            continue;
          }
          anchor.updateWorldMatrix(true, false);
          anchor.getWorldPosition(hoverLocal);
          system.worldToLocal(hoverLocal);
          sprite.position.copy(hoverLocal);
          const baseR = labelRadiusById.get(bodyId) ?? 0.25;
          const scaleMul = isStarMatch ? 6.2 : 5.4;
          const s = Math.max(baseR * scaleMul, 0.55) * pulse;
          sprite.scale.set(s, s, 1);
          const mat = sprite.material as THREE.SpriteMaterial;
          mat.opacity = isStarMatch ? 0.85 : 0.62;
          sprite.visible = true;
        }

        // Pointer hover — overview only; never while zoomed in.
        const showHover =
          !!hoverId && mode === "none" && !zoomed;
        const hoverBelt = hoverId ? beltById.get(hoverId) : undefined;
        if (showHover && hoverBelt) {
          hoverHalo.visible = false;
          hoverHaloMat.opacity = 0;
          setBeltRing(hoverBelt, true, 1);
        } else if (showHover && hoverId) {
          const anchor = anchorById.get(hoverId);
          if (anchor) {
            anchor.updateWorldMatrix(true, false);
            anchor.getWorldPosition(hoverLocal);
            system.worldToLocal(hoverLocal);
            hoverHalo.position.copy(hoverLocal);
            const baseR = labelRadiusById.get(hoverId) ?? 0.25;
            const s = Math.max(baseR * 5.2, 0.55) * pulse;
            hoverHalo.scale.set(s, s, 1);
            hoverHaloMat.opacity = 0.7;
            hoverHalo.visible = true;
          } else {
            hoverHalo.visible = false;
            hoverHaloMat.opacity = 0;
          }
        } else {
          hoverHalo.visible = false;
          hoverHaloMat.opacity = 0;
        }
      }

      renderer.render(scene, camera);
      if (hoverId && mode === "none") {
        if (pointerInside) {
          const id = pickBodyId();
          if (id !== hoverId) {
            hoverId = id;
            if (!id) {
              mount.classList.remove("is-over-planet", "is-over-body");
              const el = labelElRef.current?.current;
              if (el) {
                el.classList.remove("is-visible");
                el.textContent = "";
              }
            } else {
              mount.classList.add("is-over-body");
              mount.classList.toggle("is-over-planet", id !== sunId);
            }
          }
        }
        syncLabel();
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      hideLabel();
      mount.removeEventListener("pointerdown", onDown);
      mount.removeEventListener("pointermove", onMove);
      mount.removeEventListener("pointerup", onUp);
      mount.removeEventListener("pointercancel", onUp);
      mount.removeEventListener("pointerleave", onLeave);
      mount.removeEventListener("wheel", onWheel);
      renderer.dispose();
      coreTex.dispose();
      hoverHaloTex.dispose();
      hoverHaloMat.dispose();
      eclipticTex.dispose();
      eclipticMat.dispose();
      eclipticInnerMat.dispose();
      ecliptic.geometry.dispose();
      eclipticInner.geometry.dispose();
      matchHaloMats.forEach((m) => m.dispose());
      matchHaloMats.length = 0;
      matchHalos.clear();
      beltById.forEach((belt) => {
        const ring = belt.highlightRing;
        if (!ring) return;
        ring.geometry.dispose();
        (ring.material as THREE.Material).dispose();
      });
      beltById.clear();
      sunCoreMat.dispose();
      ghostMat.dispose();
      geoCache.forEach((g) => g.dispose());
      geoCache.clear();
      rockGeoCache.forEach((g) => g.dispose());
      rockGeoCache.clear();
      disposePlanetTextures();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.LineLoop
        ) {
          // Shared sphere/rock geos are disposed via caches; skip double-free.
          if (
            obj.geometry &&
            !(obj.geometry instanceof THREE.SphereGeometry) &&
            !(obj.geometry instanceof THREE.IcosahedronGeometry)
          ) {
            obj.geometry.dispose();
          }
          const mat = obj.material;
          if (mat === ghostMat) return;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else (mat as THREE.Material | undefined)?.dispose?.();
        }
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
    };
  }, [reducedMotion, touchFriendly]);

  return (
    <div
      ref={mountRef}
      className="solar-canvas is-revealed grand-solar-canvas"
      role="img"
      aria-label="Solar system of Hyrum's stories. The Common Task is the sun. Drag to rotate. Click a world for its story."
    />
  );
}
