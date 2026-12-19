/**
 * Centralized barrel export for the TechGuild design system & constants.
 * Import any token from `@/constants` cleanly:
 *
 *   import { COLORS, SIZES, STRINGS, SPACING, TYPOGRAPHY, BREAKPOINTS, RADIUS, SHADOWS } from "@/constants";
 */

export { COLOR_PALETTE, COLORS } from "./colors";
export {
  SIZES,
  ICON_SIZES,
  BORDER_RADIUS,
  FONT_SIZES,
  AVATAR_SIZES,
  CARD_SIZES,
  FORM_SIZES,
  BUTTON_SIZES,
  LAYOUT_SIZES,
} from "./sizes";
export { STRINGS, APP_STRINGS, APP_CONFIG } from "./strings";
export { SPACING, SPACING_PX } from "./spacing";
export {
  TYPOGRAPHY,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  LINE_HEIGHT,
} from "./typography";
export { BREAKPOINTS, MEDIA_QUERIES } from "./breakpoints";
export { RADIUS, RADIUS_PX } from "./radius";
export { SHADOWS } from "./shadows";
export { applyDesignTokens, getDesignTokenCssVars } from "./applyDesignTokens";
export {
  INDIVIDUAL_MENU_ITEMS,
  CLIENT_MENU_ITEMS,
  AGENCY_MENU_ITEMS,
  ADMIN_MENU_ITEMS,
  FINANCE_SUBMENU_ITEMS,
  INDIVIDUAL_FINANCE_SUBMENU_ITEMS,
  SETTINGS_SUBMENU_ITEMS,
  AUTH_ROUTES,
} from "./navigation";
