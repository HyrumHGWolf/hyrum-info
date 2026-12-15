"use client";

import dynamic from "next/dynamic";
import {
  useFinePointer,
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

  return (
    <>
      <BackgroundField
        reducedMotion={reducedMotion}
        finePointer={finePointer}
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
