"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Section, StarContent } from "@/lib/types";
import {
  useFinePointer,
  useIsMobile,
  usePrefersReducedMotion,
} from "@/components/hooks";
import Legend from "@/components/Legend";
import Panel from "@/components/Panel";
import GrandSolarCanvas from "./GrandSolarCanvas";
import {
  GRAND_THEME,
  grandContent,
  grandLegendStars,
  grandSourceId,
} from "@/lib/play/grandSystem";

/**
 * Standalone /play2 page: whole constellation as one solar system, with
 * legend + site header — not nested under /play.
 */
export default function GrandSolarSystem() {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const isMobile = useIsMobile();
  const labelRef = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<StarContent | null>(null);
  const [activeSection, setActiveSection] = useState<Section | null>(null);
  const [hintGone, setHintGone] = useState(false);
  const [showOrbitLines, setShowOrbitLines] = useState(false);

  const legendStars = useMemo(() => grandLegendStars(), []);

  useEffect(() => {
    document.documentElement.classList.add("play-grand-open");
    return () => document.documentElement.classList.remove("play-grand-open");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (detail) setDetail(null);
      else if (activeSection) setActiveSection(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail, activeSection]);

  const openStory = useCallback((content: StarContent) => {
    const el = labelRef.current;
    if (el) {
      el.classList.remove("is-visible");
      el.textContent = "";
    }
    // Legend passes constellation ids; canvas passes grand-* ids.
    const sourceId = grandSourceId(content.id);
    setHintGone(false);
    setDetail(
      content.id.startsWith("grand-") ? content : grandContent(sourceId)
    );
  }, []);

  const selectSection = useCallback((section: Section) => {
    setActiveSection((cur) => (cur === section ? null : section));
  }, []);

  const activeId = detail ? grandSourceId(detail.id) : null;

  const closeStory = useCallback(() => setDetail(null), []);
  const onDragStart = useCallback(() => setHintGone(true), []);

  return (
    <>
      <Legend
        stars={legendStars}
        activeSection={activeSection}
        activeId={activeId}
        isMobile={isMobile}
        onSelectSection={selectSection}
        onCloseSection={() => setActiveSection(null)}
        onSelectStar={openStory}
      />

      <div
        className={"grand-page" + (detail ? " has-detail" : "")}
        role="main"
        aria-label="Solar system of stories around The Common Task"
      >
        {detail && (
          <button
            type="button"
            className="solar-close grand-return"
            aria-label="Return to solar system"
            onClick={closeStory}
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
        )}

        <div className="grand-orbit-controls">
          <label className="grand-orbit-lines-toggle">
            <input
              type="checkbox"
              role="switch"
              checked={showOrbitLines}
              aria-checked={showOrbitLines}
              aria-label="Orbit lines"
              onChange={(e) => setShowOrbitLines(e.target.checked)}
            />
            <span>lines</span>
          </label>
        </div>

        <div className="solar-stage grand-stage">
          <GrandSolarCanvas
            reducedMotion={reducedMotion}
            interactive
            touchFriendly={!finePointer || isMobile}
            openDetailId={detail?.id ?? null}
            focusSection={activeSection}
            focusStarId={activeId}
            labelRef={labelRef}
            onDragStart={onDragStart}
            onSelect={openStory}
            showOrbitLines={showOrbitLines}
          />
        </div>

        <div
          ref={labelRef}
          className="star-label solar-body-label"
          aria-hidden="true"
          style={{ color: GRAND_THEME.labelColor }}
        />

        <p
          className={"solar-drag-hint" + (hintGone ? " is-gone" : "")}
          aria-hidden="true"
        >
          {detail
            ? isMobile || !finePointer
              ? "Drag to look around · pinch to zoom · tap a moon for its story"
              : "Drag to look around · scroll to zoom · click a moon for its story"
            : isMobile || !finePointer
              ? "Drag to look around · pinch to zoom · tap for a story"
              : "Drag to look around · scroll to zoom · click for a story"}
        </p>
      </div>

      <Panel content={detail} onClose={closeStory} />
    </>
  );
}
