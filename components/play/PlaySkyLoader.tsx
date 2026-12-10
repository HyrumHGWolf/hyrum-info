"use client";

import dynamic from "next/dynamic";

/** Play sandbox — every story star opens a themed solar system (except Moroni). */
const Sky = dynamic(() => import("../Sky"), { ssr: false });

export default function PlaySkyLoader() {
  // Solar-system zoom stays local until /play is shipped; main Sky has no play imports.
  return <Sky />;
}
