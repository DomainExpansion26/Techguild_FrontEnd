/**
 * Centralized responsive breakpoints (px) aligned across JS & CSS media queries.
 */

export const BREAKPOINTS = {
  // Standardized lowercase keys
  smallMobile: 360,
  xs: 420,
  mobile: 480,
  sm: 640,
  tablet: 768,
  drawer: 991,
  laptop: 1024,
  desktop: 1280,
  largeDesktop: 1440,
  wide: 1536,

  // Legacy uppercase aliases kept for backwards compatibility with sizes.js
  SM: 640,
  MD: 768,
  LG: 1024,
  XL: 1280,
  "2XL": 1536,
};

export const MEDIA_QUERIES = {
  smallMobile: `(max-width: ${BREAKPOINTS.smallMobile}px)`,
  mobile: `(max-width: ${BREAKPOINTS.mobile}px)`,
  sm: `(max-width: ${BREAKPOINTS.sm}px)`,
  tablet: `(max-width: ${BREAKPOINTS.tablet}px)`,
  drawer: `(max-width: ${BREAKPOINTS.drawer}px)`,
  desktopNav: `(min-width: ${BREAKPOINTS.drawer + 1}px)`,
  laptop: `(max-width: ${BREAKPOINTS.laptop}px)`,
  desktop: `(min-width: ${BREAKPOINTS.desktop}px)`,
  largeDesktop: `(min-width: ${BREAKPOINTS.largeDesktop}px)`,
};

export default BREAKPOINTS;
