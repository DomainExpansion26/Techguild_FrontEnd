import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// Polyfills required by react-router-dom v7 and modern APIs in jsdom
if (typeof globalThis.TextEncoder === "undefined") {
  globalThis.TextEncoder = TextEncoder;
}
if (typeof globalThis.TextDecoder === "undefined") {
  globalThis.TextDecoder = TextDecoder;
}

// Default Vite env stub for Jest (tests can override per-case if needed)
if (typeof globalThis.__VITE_ENV__ === "undefined") {
  globalThis.__VITE_ENV__ = {
    DEV: false,
    PROD: true,
    MODE: "test",
    VITE_API_BASE_URL: "https://api.test.local",
  };
}

// jsdom stubs for browser APIs commonly used by UI components
if (typeof window !== "undefined") {
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }

  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (!window.IntersectionObserver) {
    window.IntersectionObserver = class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (!window.scrollTo) {
    window.scrollTo = () => {};
  }

  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }

  if (!URL.createObjectURL) {
    URL.createObjectURL = () => "blob:mock-url";
  }
  if (!URL.revokeObjectURL) {
    URL.revokeObjectURL = () => {};
  }
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  globalThis.__VITE_ENV__ = {
    DEV: false,
    PROD: true,
    MODE: "test",
    VITE_API_BASE_URL: "https://api.test.local",
  };
});
