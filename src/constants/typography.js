/**
 * Centralized typography tokens: families, weights, sizes, line heights,
 * and reusable text presets.
 */

export const FONT_FAMILY = {
  primary:
    "'SF Pro Display', 'SF Pro Text', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  inter: "'Inter', 'SF Pro', system-ui, -apple-system, sans-serif",
  montserrat: "'Montserrat', 'Inter', sans-serif",
  hanken: "'Hanken Grotesk', 'Inter', sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

export const FONT_WEIGHT = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
};

export const FONT_SIZE = {
  micro: 10,
  caption: 11,
  xs: 12,
  sm: 13,
  md: 14,
  base: 15,
  lg: 16,
  xl: 18,
  xxl: 20,
  "2xl-alt": 22,
  title: 24,
  "title-lg": 28,
  heading: 32,
  display: 36,
};

export const LINE_HEIGHT = {
  none: 1,
  tight: 1.2,
  snug: 1.35,
  normal: 1.5,
  relaxed: 1.65,
};

export const TYPOGRAPHY = {
  fontFamily: FONT_FAMILY,
  fontWeight: FONT_WEIGHT,
  fontSize: FONT_SIZE,
  lineHeight: LINE_HEIGHT,

  styles: {
    headingXl: {
      fontSize: `${FONT_SIZE.heading}px`,
      fontWeight: FONT_WEIGHT.bold,
      lineHeight: LINE_HEIGHT.tight,
    },
    headingLg: {
      fontSize: `${FONT_SIZE.title}px`,
      fontWeight: FONT_WEIGHT.bold,
      lineHeight: LINE_HEIGHT.tight,
    },
    headingMd: {
      fontSize: `${FONT_SIZE.xxl}px`,
      fontWeight: FONT_WEIGHT.semibold,
      lineHeight: LINE_HEIGHT.snug,
    },
    headingSm: {
      fontSize: `${FONT_SIZE.xl}px`,
      fontWeight: FONT_WEIGHT.semibold,
      lineHeight: LINE_HEIGHT.snug,
    },
    body: {
      fontSize: `${FONT_SIZE.md}px`,
      fontWeight: FONT_WEIGHT.regular,
      lineHeight: LINE_HEIGHT.normal,
    },
    bodySm: {
      fontSize: `${FONT_SIZE.sm}px`,
      fontWeight: FONT_WEIGHT.regular,
      lineHeight: LINE_HEIGHT.normal,
    },
    label: {
      fontSize: `${FONT_SIZE.md}px`,
      fontWeight: FONT_WEIGHT.medium,
      lineHeight: LINE_HEIGHT.tight,
    },
    caption: {
      fontSize: `${FONT_SIZE.xs}px`,
      fontWeight: FONT_WEIGHT.regular,
      lineHeight: LINE_HEIGHT.snug,
    },
    button: {
      fontSize: `${FONT_SIZE.base}px`,
      fontWeight: FONT_WEIGHT.semibold,
      lineHeight: LINE_HEIGHT.none,
    },
  },
};

export default TYPOGRAPHY;
