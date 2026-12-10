import type { Metadata } from "next";
import NebulaField from "@/components/NebulaField";
import SiteHeader from "@/components/SiteHeader";
import Footer from "@/components/Footer";
import PlaySkyLoader from "@/components/play/PlaySkyLoader";

/** Sandbox copy of the home sky — experiment here without touching `/`. */
export const metadata: Metadata = {
  title: "Play",
  robots: { index: false, follow: false },
};

export default function PlayPage() {
  return (
    <>
      <NebulaField />
      <SiteHeader />
      <PlaySkyLoader />
      <Footer />
    </>
  );
}
