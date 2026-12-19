/**
 * Centralized color palette for the TechGuild design system.
 *
 * Organized into two clean layers:
 *   1. COLOR_PALETTE — easy-to-understand color-name-wise base values (edit hex here).
 *   2. COLORS        — exposes every color-name token PLUS semantic aliases
 *                      (primary, background, surface, success, error, etc.).
 *
 * Preserves TechGuild's existing brand palette and visual identity.
 */

// ============================================================================
// 1. BASE COLOR PALETTE (Color-Name Wise)
// ============================================================================
export const COLOR_PALETTE = {
  // Whites & Blues
  white: "#FFFFFF",
  blueWhite: "#F4F7FF",
  iceBlue: "#EFF6FF",
  paleBlue: "#EEF4FF",
  softBlue: "#E9F0FE",
  lightBlue: "#DBEAFE",
  blueBorder: "#C7D7FE",
  skyBlue: "#0EA5E9",
  blue: "#2563EB",
  blueDark: "#1D4ED8",
  royalBlue: "#1745B2",
  brandBlue: "#103CA4",
  brandBlueDark: "#0C3188",
  navyBlue: "#0B38A8",
  deepNavy: "#092363",
  darkNavy: "#0F1F3D",
  midnight: "#0B1220",

  // Blue-Grays
  blueGray100: "#E8EDF5",
  blueGray150: "#E7EDF8",
  blueGray500: "#71809F",

  // Slates
  slate50: "#F8FAFC",
  slate100: "#F1F5F9",
  slate200: "#E2E8F0",
  slate300: "#CBD5E1",
  slate400: "#94A3B8",
  slate500: "#64748B",
  slate600: "#475569",
  slate700: "#334155",
  slate900: "#0F172A",

  // Grays & Blacks
  gray50: "#F5F7FA",
  gray100: "#F3F4F6",
  gray200: "#E5E7EB",
  gray300: "#D1D5DB",
  gray400: "#9CA3AF",
  gray500: "#6B7280",
  gray600: "#4B5563",
  gray700: "#374151",
  charcoal: "#1A1A1A",
  blackSoft: "#111827",

  // Greens
  greenPale: "#F0FDF4",
  greenLight: "#DCFCE7",
  emerald: "#10B981",
  greenBright: "#00A63E",
  green: "#16A34A",
  greenDark: "#15803D",

  // Reds
  redPale: "#FEF2F2",
  redLight: "#FEE2E2",
  redBright: "#EF4444",
  red: "#DC2626",
  redDark: "#B91C1C",

  // Ambers / Oranges
  amberPale: "#FFFBEB",
  amberLight: "#FEF3C7",
  amber: "#F59E0B",
  amberDark: "#D97706",
  orangeBrown: "#B45309",

  // Purples / Violets
  purplePale: "#F5F3FF",
  violet: "#7C3AED",
  purple: "#9333EA",

  // Overlays
  blackOverlay: "rgba(0, 0, 0, 0.45)",
  blackOverlayDark: "rgba(0, 0, 0, 0.6)",
};

// ============================================================================
// 2. MASTER COLORS (Color-Name Tokens + Semantic Aliases)
// ============================================================================
export const COLORS = {
  // All direct color-name tokens
  ...COLOR_PALETTE,

  // Semantic aliases (point to the named palette above)
  primary: COLOR_PALETTE.brandBlue,
  primaryHover: COLOR_PALETTE.brandBlueDark,
  primaryDark: COLOR_PALETTE.navyBlue,
  primaryActive: COLOR_PALETTE.deepNavy,
  primarySoft: COLOR_PALETTE.royalBlue,
  accent: COLOR_PALETTE.blue,
  accentBlue: COLOR_PALETTE.blueDark,
  secondary: COLOR_PALETTE.slate500,

  background: COLOR_PALETTE.blueWhite,
  surface: COLOR_PALETTE.white,
  surfaceMuted: COLOR_PALETTE.slate50,
  surfaceSubtle: COLOR_PALETTE.slate100,
  surfaceAlt: COLOR_PALETTE.gray100,
  surfaceTint: COLOR_PALETTE.gray50,
  overlay: COLOR_PALETTE.blackOverlay,
  overlayDark: COLOR_PALETTE.blackOverlayDark,

  textPrimary: COLOR_PALETTE.blackSoft,
  textBase: COLOR_PALETTE.charcoal,
  textHeading: COLOR_PALETTE.slate900,
  textDark: COLOR_PALETTE.midnight,
  textNavy: COLOR_PALETTE.darkNavy,
  textBodyStrong: COLOR_PALETTE.slate700,
  textBody: COLOR_PALETTE.slate600,
  textGray: COLOR_PALETTE.gray700,
  textGraySecondary: COLOR_PALETTE.gray600,
  textSecondary: COLOR_PALETTE.slate500,
  textGrayMuted: COLOR_PALETTE.gray500,
  textSlateBlue: COLOR_PALETTE.blueGray500,
  textMuted: COLOR_PALETTE.slate400,
  textPlaceholder: COLOR_PALETTE.gray400,
  textInverse: COLOR_PALETTE.white,

  border: COLOR_PALETTE.gray200,
  borderLight: COLOR_PALETTE.slate200,
  borderSoft: COLOR_PALETTE.blueGray100,
  borderBlueSoft: COLOR_PALETTE.blueGray150,
  borderMuted: COLOR_PALETTE.slate300,
  borderInput: COLOR_PALETTE.gray300,

  success: COLOR_PALETTE.green,
  successAlt: COLOR_PALETTE.greenBright,
  successDark: COLOR_PALETTE.greenDark,
  successLight: COLOR_PALETTE.emerald,
  successBg: COLOR_PALETTE.greenLight,
  successBgSoft: COLOR_PALETTE.greenPale,

  error: COLOR_PALETTE.red,
  errorLight: COLOR_PALETTE.redBright,
  errorDark: COLOR_PALETTE.redDark,
  errorBg: COLOR_PALETTE.redLight,
  errorBgSoft: COLOR_PALETTE.redPale,

  warning: COLOR_PALETTE.amberDark,
  warningAlt: COLOR_PALETTE.amber,
  warningDark: COLOR_PALETTE.orangeBrown,
  warningBg: COLOR_PALETTE.amberLight,
  warningBgSoft: COLOR_PALETTE.amberPale,

  info: COLOR_PALETTE.blue,
  infoAlt: COLOR_PALETTE.skyBlue,
  infoBg: COLOR_PALETTE.iceBlue,
  infoBgSoft: COLOR_PALETTE.paleBlue,
  infoBgActive: COLOR_PALETTE.softBlue,
  infoBorder: COLOR_PALETTE.lightBlue,
  infoBorderLight: COLOR_PALETTE.blueBorder,

  purpleAlt: COLOR_PALETTE.violet,
  purpleBg: COLOR_PALETTE.purplePale,

  disabled: COLOR_PALETTE.slate300,
  disabledBg: COLOR_PALETTE.gray100,
  disabledText: COLOR_PALETTE.gray400,

  hoverBg: COLOR_PALETTE.gray100,
  activeBg: COLOR_PALETTE.softBlue,
  activeText: COLOR_PALETTE.brandBlue,

  // Component Scopes
  sidebar: {
    bg: COLOR_PALETTE.white,
    border: COLOR_PALETTE.gray200,
    itemText: COLOR_PALETTE.gray600,
    itemHoverBg: COLOR_PALETTE.gray100,
    itemHoverText: COLOR_PALETTE.blackSoft,
    itemActiveBg: COLOR_PALETTE.softBlue,
    itemActiveText: COLOR_PALETTE.brandBlue,
    sectionHeader: COLOR_PALETTE.gray400,
  },

  button: {
    primaryBg: COLOR_PALETTE.brandBlue,
    primaryHoverBg: COLOR_PALETTE.brandBlueDark,
    primaryActiveBg: COLOR_PALETTE.deepNavy,
    primaryText: COLOR_PALETTE.white,
    secondaryBg: "rgba(255, 255, 255, 0.50)",
    secondaryBorder: COLOR_PALETTE.slate200,
    secondaryText: COLOR_PALETTE.blackSoft,
    dangerText: COLOR_PALETTE.red,
    dangerHoverBg: COLOR_PALETTE.redPale,
  },

  card: {
    bg: COLOR_PALETTE.white,
    border: COLOR_PALETTE.gray200,
  },
};

export default COLORS;
