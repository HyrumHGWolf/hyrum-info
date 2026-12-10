"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { StarContent } from "@/lib/types";
import type { SolarSignature, SolarSystemConfig } from "@/lib/play/solarTypes";

interface Props {
  config: SolarSystemConfig;
  reducedMotion: boolean;
  animateIn: boolean;
  exiting?: boolean;
  interactive?: boolean;
  touchFriendly?: boolean;
  openDetailId?: string | null;
  onDragStart?: () => void;
  labelRef?: RefObject<HTMLDivElement | null>;
  onSelect?: (content: StarContent) => void;
}

type PlanetBody = {
  pivot: THREE.Object3D;
  mesh: THREE.Mesh;
  hit: THREE.Mesh;
  spin: number;
  speed: number;
  baseSpeed: number;
  angle: number;
  size: number;
  baseR: number;
  content: StarContent;
  tint: number;
  lap: number;
  flash: number;
  /** Common Task: parametric oval in the pivot's local XZ plane. */
  weave: { rx: number; rz: number } | null;
};

/** Common Task — coplanar ovals (same flat plane), different stretch + rotation. */
const RESONANCE_WEAVE = [
  { rzScale: 0.62, yaw: 0.35, tilt: 0 },
  { rzScale: 0.74, yaw: -0.55, tilt: 0 },
  { rzScale: 0.58, yaw: 1.05, tilt: 0 },
] as const;

const CLICK_PX = 5;
const CLICK_PX_TOUCH = 14;
const GOLD = 0xc8a868;
const CYAN = 0x6ec8ff;

function makeGlowTexture(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return new THREE.Texture();
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, color] of stops) g.addColorStop(t, color);
  g.addColorStop(0.72, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function ellipsePts(
  radius: number,
  start = 0,
  end = Math.PI * 2,
  count = 128
) {
  return ellipsePtsAxes(radius, radius, start, end, count);
}

function ellipsePtsAxes(
  rx: number,
  rz: number,
  start = 0,
  end = Math.PI * 2,
  count = 128
) {
  return new THREE.EllipseCurve(0, 0, rx, rz, start, end, false, 0)
    .getPoints(count)
    .map((p) => new THREE.Vector3(p.x, 0, p.y));
}

function diamondPts(radius: number) {
  const s = radius * 0.92;
  return [
    new THREE.Vector3(0, 0, s),
    new THREE.Vector3(s, 0, 0),
    new THREE.Vector3(0, 0, -s),
    new THREE.Vector3(-s, 0, 0),
    new THREE.Vector3(0, 0, s),
  ];
}

/** Sun-anchored hologram with a per-star signature motion. */
export default function SolarSystemCanvas({
  config,
  reducedMotion,
  animateIn,
  exiting = false,
  interactive = true,
  touchFriendly = false,
  openDetailId = null,
  onDragStart,
  labelRef,
  onSelect,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef(exiting);
  exitingRef.current = exiting;
  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const touchFriendlyRef = useRef(touchFriendly);
  touchFriendlyRef.current = touchFriendly;
  const openDetailIdRef = useRef(openDetailId);
  openDetailIdRef.current = openDetailId;
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;
  const labelElRef = useRef(labelRef);
  labelElRef.current = labelRef;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const dragNotified = useRef(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const { theme, sun: sunContent, planets: planetSpecs, signature } = config;
    const sunId = sunContent.id;
    const {
      holo: HOLO,
      holoDim: HOLO_DIM,
      holoCore: HOLO_CORE,
      ambient,
      sunScale,
      tilt,
      idleSpin,
      glowStops,
      camZ,
      camY,
    } = theme;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const root = new THREE.Group();
    root.rotation.x = tilt;
    scene.add(root);

    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const system = new THREE.Group();
    root.add(system);

    scene.add(new THREE.AmbientLight(ambient, 0.85));
    const key = new THREE.PointLight(HOLO, 2.1, 60, 2);
    system.add(key);

    const holoMat = (opacity: number, tint = HOLO, emissive = HOLO_DIM) =>
      new THREE.MeshPhongMaterial({
        color: tint,
        emissive,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity,
        shininess: 120,
        specular: HOLO_CORE,
        depthWrite: false,
      });

    const coreTex = makeGlowTexture(glowStops);
    const sun = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coreTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 1,
      })
    );
    sun.scale.set(sunScale, sunScale, 1);
    system.add(sun);

    // Duality: second soft gold glow under the cyan core.
    let sunGold: THREE.Sprite | null = null;
    if (signature === "duality") {
      const goldTex = makeGlowTexture([
        [0, "rgba(255,255,255,1)"],
        [0.15, "rgba(255,240,210,0.9)"],
        [0.4, "rgba(220,170,90,0.35)"],
        [0.65, "rgba(140,100,40,0.08)"],
        [0.8, "rgba(0,0,0,0)"],
      ]);
      sunGold = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: goldTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.85,
        })
      );
      sunGold.scale.set(sunScale * 1.15, sunScale * 0.85, 1);
      sunGold.position.x = -0.15;
      system.add(sunGold);
    }

    const sunHit = new THREE.Mesh(
      new THREE.SphereGeometry(touchFriendly ? 0.85 : 0.55, 16, 16),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    sunHit.userData.bodyId = sunId;
    system.add(sunHit);

    const anchorById = new Map<string, THREE.Object3D>();
    anchorById.set(sunId, sun);

    const lineMat = (opacity = 0) =>
      new THREE.LineBasicMaterial({
        color: HOLO,
        transparent: true,
        depthWrite: false,
        opacity,
      });

    const makeOrbitPath = (
      radius: number,
      sig: SolarSignature,
      index: number,
      weave?: { rx: number; rz: number } | null
    ) => {
      const mat = lineMat(0);
      let pts: THREE.Vector3[];
      if (sig === "temple") {
        pts = diamondPts(radius);
      } else if (sig === "territories") {
        const a0 = 0.35 + index * 0.2;
        pts = ellipsePts(radius, a0, a0 + Math.PI * 1.45, 96);
      } else if (sig === "refusion") {
        // Leave a visible gap — healed in the tick by rotating closed.
        pts = ellipsePts(radius, 0.35, Math.PI * 2 - 0.35, 120);
      } else if (sig === "resonance" && weave) {
        pts = ellipsePtsAxes(weave.rx, weave.rz);
      } else {
        pts = ellipsePts(radius);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const obj =
        sig === "territories" || sig === "refusion"
          ? new THREE.Line(geo, mat)
          : new THREE.LineLoop(geo, mat);
      return { loop: obj as THREE.Line, mat, basePts: pts, radius };
    };

    const planets: PlanetBody[] = [];
    const pickables: THREE.Object3D[] = [sunHit];
    const orbitMats: THREE.LineBasicMaterial[] = [];
    const orbitMeta: {
      loop: THREE.Line;
      mat: THREE.LineBasicMaterial;
      basePts: THREE.Vector3[];
      radius: number;
    }[] = [];
    const contentById = new Map<string, StarContent>();
    contentById.set(sunId, sunContent);

    // Neural synapse lines (updated each frame).
    const neuralLines: {
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      planetIndex: number;
    }[] = [];

    // Hydra twin.
    let hydraTwin: THREE.Mesh | null = null;

    // Stream dust.
    let dust: THREE.Points | null = null;
    let dustVel: Float32Array | null = null;

    // Lodge glyphs.
    const glyphMats: THREE.LineBasicMaterial[] = [];

    // Companion tether.
    let tether: THREE.Line | null = null;
    let tetherMat: THREE.LineBasicMaterial | null = null;

    // Resonance chords between planets.
    const resonanceLines: {
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      a: number;
      b: number;
    }[] = [];

    planetSpecs.forEach((def, i) => {
      const weaveCfg =
        signature === "resonance"
          ? RESONANCE_WEAVE[i % RESONANCE_WEAVE.length]
          : null;
      const weave = weaveCfg
        ? { rx: def.r, rz: def.r * weaveCfg.rzScale }
        : null;

      const path = makeOrbitPath(def.r, signature, i, weave);
      orbitMats.push(path.mat);
      orbitMeta.push(path);

      const content = def.content;
      contentById.set(content.id, content);

      let tint = def.tint ?? HOLO;
      let emissive = HOLO_DIM;
      if (signature === "duality") {
        tint = i === 0 ? GOLD : i === planetSpecs.length - 1 ? CYAN : HOLO;
        emissive = i === 0 ? 0x6a5830 : i === planetSpecs.length - 1 ? 0x2a5a7a : HOLO_DIM;
      } else if (signature === "portfolio" && def.tint != null) {
        tint = def.tint;
        emissive = def.tint;
      }

      const pivot = new THREE.Object3D();
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(def.size, 20, 20),
        holoMat(0, tint, emissive)
      );
      mesh.userData.targetOpacity = def.opacity;
      const hitR = touchFriendly
        ? Math.max(def.size * 6.5, 0.58)
        : Math.max(def.size * 4.5, 0.42);
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(hitR, 12, 12),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      hit.userData.bodyId = content.id;

      const startAngle =
        (i / Math.max(1, planetSpecs.length)) * Math.PI * 2 + 0.4;

      if (weave && weaveCfg) {
        // Fixed oval plane — worlds travel the ellipse; paths cross as ovals differ.
        pivot.rotation.order = "YXZ";
        pivot.rotation.set(weaveCfg.tilt, weaveCfg.yaw, 0);
        mesh.position.set(
          weave.rx * Math.cos(startAngle),
          0,
          weave.rz * Math.sin(startAngle)
        );
        hit.position.copy(mesh.position);
        pivot.add(path.loop);
        pivot.add(mesh);
        pivot.add(hit);
        system.add(pivot);
      } else {
        mesh.position.x = def.r;
        hit.position.x = def.r;
        pivot.add(mesh);
        pivot.add(hit);
        pivot.rotation.y = startAngle;
        system.add(path.loop);

        // Companion: last world is a moon of the first.
        if (
          signature === "companion" &&
          i === planetSpecs.length - 1 &&
          planets[0]
        ) {
          mesh.position.set(0.42, 0.08, 0);
          hit.position.copy(mesh.position);
          planets[0].mesh.add(pivot);
        } else {
          system.add(pivot);
        }
      }

      pickables.push(hit);
      anchorById.set(content.id, mesh);

      planets.push({
        pivot,
        mesh,
        hit,
        spin: def.spin,
        speed: def.speed,
        baseSpeed: def.speed,
        angle: startAngle,
        size: def.size,
        baseR: def.r,
        content,
        tint,
        lap: 0,
        flash: 0,
        weave,
      });
    });

    if (signature === "companion" && planets.length >= 2) {
      tetherMat = lineMat(0);
      tether = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(),
          new THREE.Vector3(),
        ]),
        tetherMat
      );
      system.add(tether);
    }

    if (signature === "hydra" && planets[0]) {
      hydraTwin = new THREE.Mesh(
        new THREE.SphereGeometry(planets[0].size * 0.85, 16, 16),
        holoMat(0, HOLO, HOLO_DIM)
      );
      hydraTwin.visible = false;
      planets[0].pivot.add(hydraTwin);
    }

    if (signature === "neural") {
      planets.forEach((_, i) => {
        const mat = lineMat(0);
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(),
            new THREE.Vector3(),
          ]),
          mat
        );
        system.add(line);
        neuralLines.push({ line, mat, planetIndex: i });
      });
    }

    if (signature === "resonance" && planets.length >= 3) {
      const pairs = [
        [0, 1],
        [1, 2],
        [2, 0],
      ];
      pairs.forEach(([a, b]) => {
        const mat = lineMat(0);
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(),
            new THREE.Vector3(),
          ]),
          mat
        );
        system.add(line);
        resonanceLines.push({ line, mat, a, b });
      });
    }

    if (signature === "stream") {
      const COUNT = 140;
      const positions = new Float32Array(COUNT * 3);
      dustVel = new Float32Array(COUNT);
      for (let i = 0; i < COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 14;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
        dustVel[i] = 0.04 + Math.random() * 0.08;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      dust = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: HOLO,
          size: 0.06,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      // Dust lives in scene space so it streams past the frozen system.
      scene.add(dust);
    }

    if (signature === "lodge") {
      const mk = (pts: THREE.Vector3[]) => {
        const mat = lineMat(0);
        glyphMats.push(mat);
        const line = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(pts),
          mat
        );
        system.add(line);
      };
      // Square
      const s = 0.95;
      mk([
        new THREE.Vector3(-s, 0, -s),
        new THREE.Vector3(s, 0, -s),
        new THREE.Vector3(s, 0, s),
        new THREE.Vector3(-s, 0, s),
      ]);
      // Compasses (two arcs meeting)
      const compass = (side: 1 | -1) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const ang = -Math.PI * 0.15 + t * Math.PI * 0.9;
          pts.push(
            new THREE.Vector3(
              Math.sin(ang) * 1.35 * side * 0.55,
              0,
              -0.2 + Math.cos(ang) * 1.35
            )
          );
        }
        const mat = lineMat(0);
        glyphMats.push(mat);
        system.add(
          new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat)
        );
      };
      compass(1);
      compass(-1);
    }

    const t0 = performance.now();
    let reveal = reducedMotion || !animateIn ? 1 : 0;
    const REVEAL_MS = 2700;
    const ORBIT_START = 0.55;
    const PLANET_START = 0.66;
    const CAM_Z_START = 4.2;
    const CAM_Z_END = touchFriendly ? camZ + 1.7 : camZ;
    const CAM_Y_START = 1.0;
    const CAM_Y_END = touchFriendly ? camY + 0.3 : camY;
    const sunEnd = sunScale + 0.1;

    const camZ0 = reducedMotion || !animateIn ? CAM_Z_END : CAM_Z_START;
    const camY0 = reducedMotion || !animateIn ? CAM_Y_END : CAM_Y_START;
    camera.position.set(0, camY0, camZ0);
    camera.lookAt(0, 0, 0);

    const setSize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    setSize();
    const ro = new ResizeObserver(setSize);
    ro.observe(mount);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const ndc = new THREE.Vector3();
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const projectWorldToScreen = (obj: THREE.Object3D) => {
      obj.updateWorldMatrix(true, false);
      obj.getWorldPosition(ndc);
      ndc.project(camera);
      const rect = mount.getBoundingClientRect();
      return {
        x: rect.left + (ndc.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-ndc.y * 0.5 + 0.5) * rect.height,
        behind: ndc.z > 1,
      };
    };

    const labelLiftPx = (bodyId: string) => {
      const anchor = anchorById.get(bodyId);
      if (!anchor) return 28;
      const worldPos = new THREE.Vector3();
      anchor.getWorldPosition(worldPos);
      const dist = Math.max(camera.position.distanceTo(worldPos), 0.001);
      let worldR = 0.55;
      if (bodyId === sunId) {
        worldR = Math.max(sun.scale.x * 0.55, 0.55);
      } else {
        const planet = planets.find((p) => p.content.id === bodyId);
        worldR = Math.max(
          (planet?.size ?? 0.1) * (planet?.mesh.scale.x ?? 1) * 1.85,
          0.14
        );
      }
      const rect = mount.getBoundingClientRect();
      const vFov = (camera.fov * Math.PI) / 180;
      const pxPerUnit = rect.height / (2 * Math.tan(vFov / 2) * dist);
      return worldR * pxPerUnit + 10;
    };

    const pickBodyId = () => {
      if (!interactiveRef.current || reveal < 0.85) return null;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (!hits.length) return null;
      const id = hits[0].object.userData.bodyId as string | undefined;
      return id && contentById.has(id) ? id : null;
    };

    type DragMode = "none" | "pan" | "orbit";
    let mode: DragMode = "none";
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
    const clickSlop = () =>
      touchFriendlyRef.current ? CLICK_PX_TOUCH : CLICK_PX;

    const applyTumble = (yaw: number, pitch: number) => {
      if (yaw) root.rotateOnWorldAxis(axisY, yaw);
      if (pitch) root.rotateOnWorldAxis(axisX, pitch);
    };

    const tumble = (dx: number, dy: number) => {
      velY = dx * 0.005;
      velX = dy * 0.004;
      applyTumble(velY, velX);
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
      if (
        !el ||
        !hoverId ||
        mode !== "none" ||
        !interactiveRef.current ||
        hoverId === openDetailIdRef.current
      ) {
        if (el && (!hoverId || hoverId === openDetailIdRef.current)) {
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
      const lift = labelLiftPx(hoverId);
      el.textContent = content.name.toUpperCase();
      el.style.left = `${screen.x}px`;
      el.style.top = `${screen.y - lift}px`;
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
      const isSun = id === sunId;
      mount.classList.add("is-over-body");
      mount.classList.toggle("is-over-planet", !isSun);
      syncLabel();
    };

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      setPointerFromEvent(e);
      pointerInside = true;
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
      mount.setPointerCapture(e.pointerId);
      mount.classList.add("is-dragging", "is-panning");
      if (id && touchFriendlyRef.current) {
        hoverId = id;
        const isSun = id === sunId;
        mount.classList.add("is-over-body");
        mount.classList.toggle("is-over-planet", !isSun);
        syncLabel();
      } else {
        hideLabel();
      }
    };
    const onMove = (e: PointerEvent) => {
      setPointerFromEvent(e);
      pointerInside = true;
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
      tumble(dx, dy);
    };
    const onUp = (e: PointerEvent) => {
      if (mode === "none") return;
      mode = "none";
      mount.classList.remove("is-dragging", "is-panning", "is-orbiting");
      try {
        mount.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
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

    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerup", onUp);
    mount.addEventListener("pointercancel", onUp);
    mount.addEventListener("pointerleave", onLeave);

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const smoothstep = (a: number, b: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };

    const setLine = (
      line: THREE.Line,
      a: THREE.Vector3,
      b: THREE.Vector3
    ) => {
      const pos = line.geometry.attributes.position as THREE.BufferAttribute;
      pos.setXYZ(0, a.x, a.y, a.z);
      pos.setXYZ(1, b.x, b.y, b.z);
      pos.needsUpdate = true;
    };

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = performance.now();
      const tSec = (now - t0) * 0.001;

      if (!reducedMotion) {
        if (exitingRef.current) {
          reveal += (0 - reveal) * 0.055;
        } else if (animateIn) {
          reveal = Math.min(1, (now - t0) / REVEAL_MS);
        } else {
          reveal = 1;
        }

        const r = easeOutCubic(reveal);
        const orbitReveal = smoothstep(ORBIT_START, 0.9, reveal);
        const planetReveal = smoothstep(PLANET_START, 1, reveal);

        camera.position.z = THREE.MathUtils.lerp(CAM_Z_START, CAM_Z_END, r);
        camera.position.y = THREE.MathUtils.lerp(CAM_Y_START, CAM_Y_END, r);
        camera.lookAt(0, 0, 0);

        const sunBreath = 1 + Math.sin(now * 0.0018) * 0.025;
        const sunSize = THREE.MathUtils.lerp(0.7, sunEnd, r) * sunBreath;
        sun.scale.set(sunSize, sunSize, 1);
        if (sunGold) {
          sunGold.scale.set(sunSize * 1.15, sunSize * 0.85, 1);
          (sunGold.material as THREE.SpriteMaterial).opacity =
            0.55 + 0.3 * Math.sin(tSec * 0.7);
        }

        // ---- Signature time drivers ----
        const stasisPaused =
          signature === "stasis" && Math.floor(tSec / 3.2) % 2 === 1;
        const stasisMul = stasisPaused ? 0.02 : 1;

        const streamMul = signature === "stream" ? 0.04 : 1;

        const departurePhase =
          signature === "departure"
            ? Math.max(0, Math.sin(tSec * 0.45))
            : 0;

        const hydraPhase =
          signature === "hydra"
            ? Math.max(0, Math.sin(tSec * 0.9))
            : 0;

        const refusionHeal =
          signature === "refusion"
            ? 0.5 + 0.5 * Math.sin(tSec * 0.55)
            : 0;

        // Cosmism: each world drifts outward, fades at the rim, then the same
        // story fades back in at the center (info lost → renewed).
        const expandLife: number[] = [];
        const expandRadius: number[] = [];
        if (signature === "expand") {
          const n = Math.max(1, planets.length);
          const CYCLE = 18;
          const R_IN = 1.35;
          const R_OUT = 5.6;
          const EDGE = 0.16;
          planets.forEach((_, i) => {
            const phase = ((tSec / CYCLE) + i / n) % 1;
            expandRadius[i] = THREE.MathUtils.lerp(R_IN, R_OUT, phase);
            let life = 1;
            if (phase < EDGE) life = phase / EDGE;
            else if (phase > 1 - EDGE) life = (1 - phase) / EDGE;
            expandLife[i] = life;
          });
        }

        orbitMats.forEach((m, i) => {
          const lag = (orbitMats.length - 1 - i) * 0.12;
          const tt = Math.max(0, orbitReveal - lag) / Math.max(0.001, 1 - lag);
          let op = 0.1 * smoothstep(0, 1, tt);
          if (signature === "refusion") op *= 0.7 + 0.5 * refusionHeal;
          if (signature === "lodge") op *= 0.85;
          if (signature === "expand") op *= expandLife[i] ?? 1;
          m.opacity = op;
        });
        glyphMats.forEach((m) => {
          m.opacity = 0.22 * planetReveal;
        });

        // Refusion: shrink the gap by rebuilding arc ends.
        if (signature === "refusion") {
          orbitMeta.forEach((o) => {
            const gap = THREE.MathUtils.lerp(0.55, 0.08, refusionHeal);
            const pts = ellipsePts(o.radius, gap, Math.PI * 2 - gap, 120);
            o.loop.geometry.setFromPoints(pts);
          });
        } else if (signature === "expand") {
          orbitMeta.forEach((o, i) => {
            const radius = expandRadius[i] ?? o.radius;
            o.loop.geometry.setFromPoints(ellipsePts(radius));
          });
        }

        planets.forEach((p, i) => {
          const isMoon =
            signature === "companion" && i === planets.length - 1 && i > 0;

          let speedMul = stasisMul * streamMul;
          if (signature === "milestones" && i === 0) speedMul *= 1.15;

          p.angle +=
            (isMoon ? 0.02 : p.baseSpeed * 0.011) *
            (0.3 + 0.7 * planetReveal) *
            speedMul;
          p.mesh.rotation.y += p.spin;

          if (p.weave) {
            // Travel the oval in the fixed weave plane (pivot holds tilt/yaw).
            const rx = p.weave.rx;
            const rz = p.weave.rz;
            p.mesh.position.set(
              rx * Math.cos(p.angle),
              0,
              rz * Math.sin(p.angle)
            );
            p.hit.position.copy(p.mesh.position);
          } else if (isMoon) {
            p.pivot.rotation.y = p.angle;
          } else {
            p.pivot.rotation.y = p.angle;

            let radius = p.baseR;
            if (signature === "expand") {
              radius = expandRadius[i] ?? p.baseR;
            } else if (signature === "departure" && i === planets.length - 1) {
              radius = p.baseR * (1 + departurePhase * 0.85);
              p.mesh.position.y = departurePhase * 0.9;
              p.hit.position.y = p.mesh.position.y;
            } else if (signature === "helix") {
              p.mesh.position.y =
                i * 0.22 + Math.sin(p.angle * 1.2 + i) * 0.35;
              p.hit.position.y = p.mesh.position.y;
            } else {
              p.mesh.position.y = 0;
              p.hit.position.y = 0;
            }

            p.mesh.position.x = radius;
            p.hit.position.x = radius;
          }

          // Milestones: flash on lap complete.
          if (signature === "milestones") {
            const lap = Math.floor(p.angle / (Math.PI * 2));
            if (lap > p.lap) {
              p.lap = lap;
              p.flash = 1;
            }
            p.flash *= 0.92;
          }

          const mat = p.mesh.material as THREE.MeshPhongMaterial;
          let op = (p.mesh.userData.targetOpacity as number) * planetReveal;
          if (signature === "stasis" && stasisPaused) op *= 0.7;
          if (signature === "expand") op *= expandLife[i] ?? 1;
          mat.opacity = op;
          mat.emissiveIntensity = 0.55 + p.flash * 1.4;
          const lifeScale =
            signature === "expand" ? 0.75 + 0.25 * (expandLife[i] ?? 1) : 1;
          p.mesh.scale.setScalar(
            THREE.MathUtils.lerp(0.2, 1, planetReveal) *
              (1 + p.flash * 0.35) *
              lifeScale
          );
        });

        // Hydra split twin.
        if (hydraTwin && planets[0]) {
          const active = hydraPhase > 0.15;
          hydraTwin.visible = active;
          const mat = hydraTwin.material as THREE.MeshPhongMaterial;
          mat.opacity =
            (planets[0].mesh.userData.targetOpacity as number) *
            planetReveal *
            hydraPhase *
            0.85;
          hydraTwin.position.set(
            planets[0].mesh.position.x,
            hydraPhase * 0.35,
            hydraPhase * 0.55
          );
          hydraTwin.scale.setScalar(0.7 + hydraPhase * 0.35);
        }

        // Companion tether (parent ↔ moon in world space, drawn in system).
        if (tether && tetherMat && planets.length >= 2) {
          const parent = planets[0];
          const moon = planets[planets.length - 1];
          parent.mesh.getWorldPosition(tmpA);
          moon.mesh.getWorldPosition(tmpB);
          system.worldToLocal(tmpA);
          system.worldToLocal(tmpB);
          setLine(tether, tmpA, tmpB);
          tetherMat.opacity = 0.28 * planetReveal;
        }

        // Neural synapses.
        if (signature === "neural") {
          neuralLines.forEach(({ line, mat, planetIndex }) => {
            const p = planets[planetIndex];
            if (!p) return;
            p.mesh.getWorldPosition(tmpB);
            system.worldToLocal(tmpB);
            setLine(line, new THREE.Vector3(0, 0, 0), tmpB);
            const pulse =
              hoverId === p.content.id || hoverId === sunId
                ? 0.55
                : 0.12 + 0.08 * Math.sin(tSec * 2 + planetIndex);
            mat.opacity = pulse * planetReveal;
          });
        }

        // Resonance triangle chords when near 120° spacing.
        if (signature === "resonance" && planets.length >= 3) {
          const a0 = planets[0].angle;
          const a1 = planets[1].angle;
          const a2 = planets[2].angle;
          const d01 = Math.abs(Math.sin((a1 - a0) / 2));
          // Ideal: 120° → sin(60°)=√3/2≈0.866 for half-diff of 60°... use phase sync pulse instead.
          const phase =
            0.5 +
            0.5 *
              Math.cos(a0) *
              Math.cos(a1 - (Math.PI * 2) / 3) *
              Math.cos(a2 - (Math.PI * 4) / 3);
          // Simpler memorable pulse on a shared clock:
          const align = Math.pow(0.5 + 0.5 * Math.sin(tSec * 0.55), 3);
          void d01;
          void phase;
          resonanceLines.forEach(({ line, mat, a, b }) => {
            planets[a].mesh.getWorldPosition(tmpA);
            planets[b].mesh.getWorldPosition(tmpB);
            system.worldToLocal(tmpA);
            system.worldToLocal(tmpB);
            setLine(line, tmpA, tmpB);
            mat.opacity = 0.05 * planetReveal + 0.45 * align * planetReveal;
          });
          planets.forEach((p) => {
            const mat = p.mesh.material as THREE.MeshPhongMaterial;
            mat.emissiveIntensity = 0.55 + align * 0.9;
          });
        }

        // Stream dust past frozen worlds.
        if (dust && dustVel) {
          const pos = dust.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < dustVel.length; i++) {
            let z = pos.getZ(i) + dustVel[i];
            if (z > 10) {
              z = -10;
              pos.setX(i, (Math.random() - 0.5) * 14);
              pos.setY(i, (Math.random() - 0.5) * 6);
            }
            pos.setZ(i, z);
          }
          pos.needsUpdate = true;
          (dust.material as THREE.PointsMaterial).opacity =
            0.25 + 0.35 * planetReveal;
        }

        if (exitingRef.current) {
          system.scale.setScalar(THREE.MathUtils.lerp(0.15, 1, reveal));
        } else {
          system.scale.setScalar(1);
        }

        if (!exitingRef.current && mode === "none") {
          if (Math.abs(velY) > 0.00005 || Math.abs(velX) > 0.00005) {
            applyTumble(velY, velX);
            velY *= 0.93;
            velX *= 0.93;
          } else {
            root.rotateY(idleSpin);
          }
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
              const isSun = id === sunId;
              mount.classList.add("is-over-body");
              mount.classList.toggle("is-over-planet", !isSun);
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
      renderer.dispose();
      coreTex.dispose();
      if (dust) {
        scene.remove(dust);
        dust.geometry.dispose();
        (dust.material as THREE.Material).dispose();
      }
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.LineLoop ||
          obj instanceof THREE.Points
        ) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else (mat as THREE.Material | undefined)?.dispose?.();
        }
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion, config.starId]);

  return (
    <div
      ref={mountRef}
      className={
        "solar-canvas is-revealed" + (exiting ? " is-exiting" : "")
      }
      role="img"
      aria-label="Holographic solar system. Drag to rotate. Click the star or a planet to read its story."
    />
  );
}
