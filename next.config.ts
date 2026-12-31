import type { NextConfig } from "next";

/**
 * Sent report-only: the browser logs what it would have blocked and blocks
 * nothing. `e2e/headers.spec.ts` holds the pages to it, so enforcing it later
 * is a change to the header's name.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next writes each page's data as inline scripts; its dev server needs eval.
  `script-src 'self' 'unsafe-inline'${
    process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"
  }`,
  "style-src 'self' 'unsafe-inline'",
  // Posts embed images from other hosts, and contributor avatars are GitHub's.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // Plausible for analytics; the contributors API behind Heroes and Hacktoberfest.
  "connect-src 'self' https://plausible.io https://hedera-issues.koyeb.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
