"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { StarContent } from "@/lib/types";
import type { SolarSystemConfig } from "@/lib/play/solarTypes";
import { useFinePointer } from "@/components/hooks";
import SolarSystemCanvas from "./SolarSystemCanvas";

interface Props {
  content: StarContent;
  config: SolarSystemConfig;
  origin: { x: number; y: number };
  onClose: () => void;
  onOpenDetail: (content: StarContent) => void;
  /** Close the story sidebar without leaving the system. */
  onCloseDetail: () => void;
  /** Which body panel is open — hide that hover label. */
  detailId?: string | null;
  reducedMotion: boolean;
}

/**
 * Continuity trick: the 3D sun IS the star. Stage zooms from the constellation
 * point to screen center; no CSS seed disk. Soft speed lines only.
 */
export default function SolarSystem({
  content,
  config,
  origin,
  onClose,
  onOpenDetail,
  onCloseDetail,
  detailId = null,
  reducedMotion,
}: Props) {
  const finePointer = useFinePointer();
  const labelRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"warp" | "arrived" | "exiting">(
    reducedMotion ? "arrived" : "warp"
  );
  const [dragHintGone, setDragHintGone] = useState(false);
  const closingRef = useRef(false);

  const streaks = useMemo(() => {
    const travelAngle =
      (Math.atan2(
        typeof window !== "undefined" ? window.innerHeight / 2 - origin.y : 0,
        typeof window !== "undefined" ? window.innerWidth / 2 - origin.x : 0
      ) *
        180) /
        Math.PI +
      90;
    return Array.from({ length: 14 }, (_, i) => {
      const spread = ((i / 13) - 0.5) * 70;
      return {
        angle: travelAngle + spread + (i % 2) * 3,
        delay: (i % 7) * 0.03,
        length: 56 + (i % 5) * 20,
      };
    });
  }, [origin.x, origin.y]);

  useEffect(() => {
    if (reducedMotion || phase !== "warp") return;
    const handoff = window.setTimeout(() => setPhase("arrived"), 2600);
    return () => window.clearTimeout(handoff);
  }, [reducedMotion, phase]);

  const beginExit = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    const el = labelRef.current;
    if (el) {
      el.classList.remove("is-visible");
      el.textContent = "";
    }
    if (reducedMotion) {
      onClose();
      return;
    }
    document.documentElement.classList.add("play-solar-exiting");
    setPhase("exiting");
    window.setTimeout(() => {
      document.documentElement.classList.remove("play-solar-exiting");
      onClose();
    }, 1700);
  };

  /** Return arrow: close the story tab first, then leave the system. */
  const onReturn = () => {
    if (detailId) {
      onCloseDetail();
      return;
    }
    beginExit();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Escape for the detail panel is handled in Sky; here only exit the system.
      if (e.key === "Escape" && !detailId) beginExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, reducedMotion, detailId]);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("play-solar-exiting");
    };
  }, []);

  // Hide the floating label while a detail panel is open.
  useEffect(() => {
    if (!detailId) return;
    const el = labelRef.current;
    if (el) {
      el.classList.remove("is-visible");
      el.textContent = "";
    }
  }, [detailId]);

  const dx = typeof window !== "undefined" ? window.innerWidth / 2 - origin.x : 0;
  const dy =
    typeof window !== "undefined" ? window.innerHeight / 2 - origin.y : 0;

  const anchorStyle = {
    "--ox": `${origin.x}px`,
    "--oy": `${origin.y}px`,
    "--dx": `${dx}px`,
    "--dy": `${dy}px`,
  } as CSSProperties;

  return (
    <div
      className={
        "solar-overlay solar-overlay--full" +
        (phase === "arrived" ? " is-arrived" : "") +
        (phase === "warp" ? " is-warping" : "") +
        (phase === "exiting" ? " is-exiting" : "") +
        (reducedMotion ? " is-static" : "") +
        (detailId ? " has-detail" : "")
      }
      style={anchorStyle}
      role="dialog"
      aria-modal="true"
      aria-labelledby="solar-title"
    >
      {phase === "warp" && (
        <div className="solar-tunnel" aria-hidden="true">
          {streaks.map((s, i) => (
            <span
              key={i}
              className="solar-streak"
              style={
                {
                  "--a": `${s.angle}deg`,
                  "--d": `${s.delay}s`,
                  "--len": `${s.length}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <button
        type="button"
        className="solar-close"
        aria-label={
          detailId ? "Close story" : "Return to constellation"
        }
        onClick={onReturn}
        disabled={phase === "exiting" || (phase === "warp" && !reducedMotion)}
      >
        <svg
          className="solar-close-icon"
          viewBox="0 0 24 24"
          width="22"
          height="22"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 8v8M7 8l-3.5 3.5L7 15M7 11.5h8.5a3.5 3.5 0 0 1 0 7H14"
          />
        </svg>
      </button>

      <div className="solar-masthead">
        <h2 id="solar-title" className="solar-masthead-title">
          {content.name}
        </h2>
        <p className="solar-masthead-sub">{content.subtitle}</p>
      </div>

      <div
        className="solar-stage solar-stage--anchored"
        style={{ left: origin.x, top: origin.y }}
      >
        <SolarSystemCanvas
          key={config.starId}
          config={config}
          reducedMotion={reducedMotion}
          animateIn={!reducedMotion}
          exiting={phase === "exiting"}
          interactive={phase === "arrived"}
          touchFriendly={!finePointer}
          openDetailId={detailId}
          labelRef={labelRef}
          onDragStart={() => {
            setDragHintGone(true);
            const el = labelRef.current;
            if (el) {
              el.classList.remove("is-visible");
              el.textContent = "";
            }
          }}
          onSelect={(body) => {
            const el = labelRef.current;
            if (el) {
              el.classList.remove("is-visible");
              el.textContent = "";
            }
            onOpenDetail(body);
          }}
        />
      </div>

      <div
        ref={labelRef}
        className="star-label solar-body-label"
        aria-hidden="true"
        style={{ color: config.theme.labelColor }}
      />

      {phase === "arrived" && (
        <p
          className={"solar-drag-hint" + (dragHintGone ? " is-gone" : "")}
          aria-hidden="true"
        >
          {finePointer
            ? "Drag to rotate · click a world for its story"
            : "Drag to rotate · tap a world for its story"}
        </p>
      )}
    </div>
  );
}
