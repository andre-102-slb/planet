/** @type {import('jest').Config} */
module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  globalSetup: "<rootDir>/tests/api/setup/global-setup.ts",
  testMatch: ["<rootDir>/tests/api/**/*.(test|spec).ts"],
  transform: {
    "^.+\\.(t|j)sx?$": "@swc/jest",
  },
  // @faker-js/faker ships as ESM-only, so it needs to go through the
  // transform too instead of being skipped like the rest of node_modules.
  transformIgnorePatterns: ["/node_modules/(?!@faker-js/faker)"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
};
