module.exports = {
  testEnvironment: "jsdom",
  roots: ["<rootDir>/tests"],
  setupFilesAfterEnv: ["<rootDir>/tests/jest.setup.js"],
  testMatch: [
    "<rootDir>/tests/**/*.test.{js,jsx}",
  ],
  testPathIgnorePatterns: [
    "/node_modules/",
    "\\.node\\.test\\.js$",
  ],
  transform: {
    "^.+\\.[jt]sx?$": "babel-jest",
  },
  transformIgnorePatterns: [
    "/node_modules/(?!(lucide-react|axios|centrifuge)/)",
  ],
  moduleNameMapper: {
    "\\.svg\\?react$": "<rootDir>/tests/mocks/svgMock.cjs",
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
    "\\.(jpg|jpeg|png|gif|webp|avif|svg|ico|woff|woff2|ttf|eot)$":
      "<rootDir>/tests/mocks/fileMock.cjs",
    "^@/(services|Services)/(.*)$": "<rootDir>/src/services/$2",
    "^@/(components|Components)/(.*)$": "<rootDir>/src/Components/$2",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  collectCoverageFrom: [
    "src/**/*.{js,jsx}",
    "!src/main.jsx",
    "!src/**/index.js",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "text-summary", "lcov", "json-summary"],
  clearMocks: true,
  restoreMocks: true,
};
