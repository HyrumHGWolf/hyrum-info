import type { Metadata } from "next";
import NebulaField from "@/components/NebulaField";
import SiteHeader from "@/components/SiteHeader";
import Footer from "@/components/Footer";
import Play2Loader from "@/components/play/Play2Loader";

/** Whole constellation as one solar system around The Common Task. */
export const metadata: Metadata = {
  title: "Play 2",
  robots: { index: false, follow: false },
};

export default function Play2Page() {
  return (
    <>
      <NebulaField />
      <SiteHeader />
      <Play2Loader />
      <Footer />
    </>
  );
}
