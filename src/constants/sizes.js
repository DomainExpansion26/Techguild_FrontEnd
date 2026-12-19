/**
 * Centralized sizing constants for the TechGuild design system.
 * Reuses SPACING, RADIUS, BREAKPOINTS, and FONT_SIZE tokens while preserving
 * all legacy uppercase exports used across existing modules.
 */

import { SPACING } from "./spacing";
import { RADIUS_PX } from "./radius";
import { FONT_SIZE } from "./typography";
import { BREAKPOINTS } from "./breakpoints";

// ==========================================
// 1. COMMON DESIGN SYSTEM SIZES
// ==========================================

/** Icon size scale in pixels */
export const ICON_SIZES = {
  "4XS": 8,
  "3XS": 10,
  MICRO: 11,
  "2.5XS": 11,
  "2XS": 12,
  XS: 14,
  SM: 15,
  MD: 16,
  MID: 17,
  DEFAULT: 18,
  LG: 20,
  XL: 22,
  "2XL": 24,
  "3XL": 26,
  "4XL": 28,
  "5XL": 32,
  "6XL": 36,
  HERO: 44,
  MAX: 48,
};

export { SPACING, BREAKPOINTS };

/** Border radius tokens (string px values) */
export const BORDER_RADIUS = {
  NONE: RADIUS_PX.none,
  XS: RADIUS_PX.xs,
  SM: "5px",
  MD: RADIUS_PX.sm,
  DEFAULT: RADIUS_PX.md,
  LG: RADIUS_PX.lg,
  XL: RADIUS_PX.xl,
  "2XL": RADIUS_PX.xxl,
  "3XL": RADIUS_PX["3xl"],
  CARD: RADIUS_PX.card,
  ROUNDED_FULL: RADIUS_PX.circle,
  PILL: RADIUS_PX.full,
};

/** Standard typography font sizes (string px values) */
export const FONT_SIZES = {
  "2XS": `${FONT_SIZE.micro}px`,
  XS: `${FONT_SIZE.caption}px`,
  SM: `${FONT_SIZE.xs}px`,
  BASE: `${FONT_SIZE.sm}px`,
  MD: `${FONT_SIZE.md}px`,
  LG: `${FONT_SIZE.base}px`,
  XL: `${FONT_SIZE.lg}px`,
  "2XL": `${FONT_SIZE.xl}px`,
  "3XL": `${FONT_SIZE.xxl}px`,
  "4XL": `${FONT_SIZE.title}px`,
  "5XL": `${FONT_SIZE["title-lg"]}px`,
  "6XL": `${FONT_SIZE.heading}px`,
  TITLE: `${FONT_SIZE.display}px`,
};

/** Avatar image / placeholder dimensions in pixels */
export const AVATAR_SIZES = {
  "2XS": 20,
  XS: 24,
  SM: 32,
  MD: 40,
  LG: 48,
  XL: 56,
  "2XL": 64,
  "3XL": 80,
  HERO: 118,
};

// ==========================================
// 2. COMPONENT-SPECIFIC SIZES & DIMENSIONS
// ==========================================

/** Specific dimensions for complex UI cards */
export const CARD_SIZES = {
  GUILD_CARD: {
    DEFAULT_WIDTH: "530px",
    DEFAULT_HEIGHT: "275.6px",
    ASPECT_RATIO: "530 / 275.6",
    BORDER_RADIUS: "16px",
    AVATAR_CONTAINER_SIZE: "118px",
    BADGE_RADIUS: "999px",
  },
  METRIC_CARD: {
    MIN_HEIGHT: "110px",
    BORDER_RADIUS: "12px",
  },
  ACTIVITY_CARD: {
    BORDER_RADIUS: "12px",
    ICON_BOX_SIZE: "48px",
  },
  MODAL: {
    SM: "400px",
    MD: "500px",
    LG: "640px",
    XL: "800px",
  },
  QUEST_BOARD: {
    CARD_RADIUS: "10px",
    STEP_CARD_RADIUS: "10px",
    STEP_ICON_BOX: "40px",
    CHECKMARK_BADGE: "22px",
    BADGE_RADIUS: "9999px",
  },
};

/** Input and form control dimensions */
export const FORM_SIZES = {
  INPUT_HEIGHT_SM: "36px",
  INPUT_HEIGHT_MD: "42px",
  INPUT_HEIGHT_LG: "50px",
  INPUT_RADIUS: "10px",
  TEXTAREA_MIN_HEIGHT: "90px",
  MAX_BIO_LENGTH: 300,
};

/** Button dimensions and padding */
export const BUTTON_SIZES = {
  SM: {
    HEIGHT: "32px",
    PADDING: "6px 12px",
    FONT_SIZE: "12px",
    BORDER_RADIUS: "6px",
  },
  MD: {
    HEIGHT: "40px",
    PADDING: "8px 16px",
    FONT_SIZE: "14px",
    BORDER_RADIUS: "8px",
  },
  LG: {
    HEIGHT: "48px",
    PADDING: "12px 24px",
    FONT_SIZE: "16px",
    BORDER_RADIUS: "10px",
  },
};

/** Global layout shell dimensions (px) */
export const LAYOUT_SIZES = {
  headerHeight: 64,
  sidebarWidth: 211,
  sidebarSplitWidth: 272,
  sidebarCollapsedWidth: 78,
  sidebarRailWidth: 58,
  containerMaxWidth: 1440,
  drawerMaxWidth: 320,
  tableRowHeight: 48,
};

// ==========================================
// 3. MASTER SIZES OBJECT
// ==========================================
export const SIZES = {
  // Standardized lowercase structure
  font: {
    xs: FONT_SIZE.xs,
    sm: FONT_SIZE.md,
    md: FONT_SIZE.lg,
    lg: FONT_SIZE.xl,
    xl: FONT_SIZE.xxl,
    xxl: FONT_SIZE.title,
    heading: FONT_SIZE.heading,
  },
  icon: {
    xs: 14,
    sm: 16,
    default: 18,
    md: 20,
    lg: 24,
    xl: 32,
  },
  button: {
    sm: 32,
    md: 40,
    lg: 48,
  },
  input: {
    sm: 36,
    md: 42,
    lg: 50,
  },
  layout: LAYOUT_SIZES,
  modal: {
    sm: 400,
    md: 596,
    lg: 800,
  },

  // Legacy uppercase structure (preserved for existing imports)
  ICON: ICON_SIZES,
  SPACING,
  RADIUS: BORDER_RADIUS,
  FONT: FONT_SIZES,
  AVATAR: AVATAR_SIZES,
  BREAKPOINTS,
  CARD: CARD_SIZES,
  FORM: FORM_SIZES,
  BUTTON: BUTTON_SIZES,
};

export default SIZES;
