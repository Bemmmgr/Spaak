import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  dir: "./",
});

const config: Config = {
  coverageProvider: "v8",
  setupFiles: ["<rootDir>/jest.setup.ts"],
  testEnvironment: "node",
  moduleNameMapper: {
    // Next.js resolves this marker at build time; in tests it is a no-op
    "^server-only$": "<rootDir>/tests/support/empty.ts",
    // English messages instead of the request-scoped next-intl runtime
    "^next-intl/server$": "<rootDir>/tests/support/next-intl-server.ts",
    "^@/(.*)$": ["<rootDir>/src/$1", "<rootDir>/$1"],
  },
};

export default createJestConfig(config);
