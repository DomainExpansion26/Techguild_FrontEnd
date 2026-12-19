/**
 * Centralized spacing scale (px) for margin, padding, gaps, and section rhythm.
 */

export const SPACING = {
  none: 0,
  xxs: 2,
  xs: 4,
  "xs-md": 6,
  sm: 8,
  "sm-md": 10,
  md: 12,
  "md-lg": 14,
  lg: 16,
  "lg-xl": 18,
  xl: 20,
  xxl: 24,
  "2xl-lg": 28,
  xxxl: 32,
  section: 40,
  huge: 48,
  max: 64,

  // Legacy uppercase aliases kept for backwards compatibility with sizes.js
  NONE: 0,
  "3XS": 2,
  "2XS": 4,
  XS: 6,
  SM: 8,
  MD: 10,
  DEFAULT: 12,
  LG: 14,
  XL: 16,
  "2XL": 20,
  "3XL": 24,
  "4XL": 32,
  "5XL": 40,
  "6XL": 48,
  "7XL": 64,
};

export const SPACING_PX = {
  none: "0px",
  xxs: "2px",
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "20px",
  xxl: "24px",
  xxxl: "32px",
  section: "40px",
  huge: "48px",
  max: "64px",
};

export default SPACING;
