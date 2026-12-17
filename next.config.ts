import type { NextConfig } from "next";

/** Applied to every response. */
const securityHeaders = [
  // Never let the browser guess a file's type (uploads are served raw).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No embedding the site in someone else's frame (clickjacking).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nothing here needs these devices.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()" },
  // Force HTTPS for two years once the site is served over it.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework version.
  poweredByHeader: false,
  // Lets a verification build run alongside `next dev` without clobbering it.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ["image/avif", "image/webp"],
    // Uploaded posters and portraits are served from /media on this origin;
    // Mux thumbnails and YouTube covers come from these two hosts.
    remotePatterns: [
      { protocol: "https", hostname: "image.mux.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      // Uploads when the site runs on a host with no disk (Vercel Blob).
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  experimental: {
    // Site copy is saved via a server action; leave room for a big site.
    serverActions: { bodySizeLimit: "4mb" },
  },
  // Browsers and crawlers still ask for /favicon.ico; the icon is an SVG.
  async redirects() {
    return [{ source: "/favicon.ico", destination: "/icon.svg", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The admin must never be cached or indexed anywhere.
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
