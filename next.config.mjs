import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default function config(phase) {
  // Preview pages are recognized only by `next dev`, never by a deploy build.
  return phase === PHASE_DEVELOPMENT_SERVER
    ? { ...nextConfig, pageExtensions: ["tsx", "ts", "jsx", "js", "local.tsx"] }
    : nextConfig;
}
