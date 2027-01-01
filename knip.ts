import type { KnipConfig } from "knip";

// `npm run knip` runs it twice: over everything, then over only what ships, which finds code nothing but a test uses.
const production = process.argv.includes("--production");

const config: KnipConfig = {
  project: ["**/*.{ts,tsx,js,mjs,css}!", "!{tests,e2e}/**!", "!*.config.*!"],
  includeEntryExports: true,
  // A test may need something exported that the app itself only uses in one file
  ignoreExportsUsedInFile: production,
  // Everything it can look for
  include: [
    "files",
    "dependencies",
    "unlisted",
    "binaries",
    "unresolved",
    "catalog",
    "exports",
    "types",
    "nsExports",
    "nsTypes",
    "enumMembers",
    "namespaceMembers",
    "duplicates",
    "cycles",
  ],
};

export default config;
