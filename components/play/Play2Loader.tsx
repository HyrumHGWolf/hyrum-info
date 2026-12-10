"use client";

import dynamic from "next/dynamic";
import {
  useFinePointer,
  useIsMobile,
  usePrefersReducedMotion,
} from "@/components/hooks";

const GrandSolarSystem = dynamic(() => import("./GrandSolarSystem"), {
  ssr: false,
});
const BackgroundField = dynamic(() => import("../BackgroundField"), {
  ssr: false,
});
const TrailLayer = dynamic(() => import("../TrailLayer"), { ssr: false });
const CometTrail = dynamic(() => import("../CometTrail"), { ssr: false });

/** Grand solar system plus the same starfield / comet sky as the constellation. */
export default function Play2Loader() {
  const reducedMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const isMobile = useIsMobile();
  // WebGL already owns the frame — thin the SVG sky so both stay smooth.
  const skyDensity = isMobile ? 0.48 : finePointer ? 0.7 : 0.55;

  return (
    <>
      <BackgroundField
        reducedMotion={reducedMotion}
        finePointer={finePointer}
        densityScale={skyDensity}
      />
      <TrailLayer />
      <CometTrail
        finePointer={finePointer}
        reducedMotion={reducedMotion}
        enabled
      />
      <GrandSolarSystem />
    </>
  );
}
