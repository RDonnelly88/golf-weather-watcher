/** @type {import('next').NextConfig} */
const nextConfig = {
  // Skips drawing what a tap hasn't changed, so nothing needs memoising by hand
  reactCompiler: true,
  // A link to a page that isn't there won't compile
  typedRoutes: true,
  poweredByHeader: false,
  // Opened by name when they're wanted, which the build can't see coming
  outputFileTracingIncludes: { "/round/picture": ["./assets/share/*"] },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
        {
          key: "Content-Security-Policy",
          // No other site can put this one in a frame, or send its links and forms somewhere else
          value: "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
        },
      ],
    },
  ],
  experimental: {
    // TypeScript 7 (the native compiler) doesn't expose the legacy compiler API
    // Next's bundled type-checker expects. Route Next through the TS CLI so the
    // build type-checks with the same tsc that `npm run typecheck` uses.
    useTypeScriptCli: true,
  },
};
export default nextConfig;
