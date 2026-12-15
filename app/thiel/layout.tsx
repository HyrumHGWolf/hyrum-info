import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-thiel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fellowship Application",
  description:
    "Hyrum Wolf's Thiel Fellowship application draft — for review only.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/thiel" },
};

export default function ThielLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={inter.variable}>
      <style>{`
        html, body {
          overflow: auto !important;
          height: auto !important;
          margin: 0 !important;
          background: #000 !important;
        }
      `}</style>
      {children}
    </div>
  );
}
