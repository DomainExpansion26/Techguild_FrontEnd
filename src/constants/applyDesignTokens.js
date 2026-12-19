/**
 * Syncs centralized JS design tokens onto `:root` CSS custom properties so
 * BOTH React components and plain CSS stylesheets share a single source of truth.
 *
 * Uses easy-to-understand color-name-wise variables (`--color-brand-blue`,
 * `--color-white`, `--color-gray-200`, `--color-green`, `--color-red`, etc.)
 * plus semantic aliases (`--color-primary`, `--color-success`, etc.).
 */

import { COLOR_PALETTE, COLORS } from "./colors";
import { SPACING } from "./spacing";
import { FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, LINE_HEIGHT } from "./typography";
import { RADIUS } from "./radius";
import { SHADOWS } from "./shadows";
import { LAYOUT_SIZES } from "./sizes";
import { BREAKPOINTS } from "./breakpoints";

export function getDesignTokenCssVars() {
  return {
    // 1. Color-name-wise base palette
    "--color-white": COLOR_PALETTE.white,
    "--color-blue-white": COLOR_PALETTE.blueWhite,
    "--color-ice-blue": COLOR_PALETTE.iceBlue,
    "--color-pale-blue": COLOR_PALETTE.paleBlue,
    "--color-soft-blue": COLOR_PALETTE.softBlue,
    "--color-light-blue": COLOR_PALETTE.lightBlue,
    "--color-blue-border": COLOR_PALETTE.blueBorder,
    "--color-sky-blue": COLOR_PALETTE.skyBlue,
    "--color-blue": COLOR_PALETTE.blue,
    "--color-blue-dark": COLOR_PALETTE.blueDark,
    "--color-royal-blue": COLOR_PALETTE.royalBlue,
    "--color-brand-blue": COLOR_PALETTE.brandBlue,
    "--color-brand-blue-dark": COLOR_PALETTE.brandBlueDark,
    "--color-navy-blue": COLOR_PALETTE.navyBlue,
    "--color-deep-navy": COLOR_PALETTE.deepNavy,
    "--color-dark-navy": COLOR_PALETTE.darkNavy,
    "--color-midnight": COLOR_PALETTE.midnight,

    "--color-blue-gray-100": COLOR_PALETTE.blueGray100,
    "--color-blue-gray-150": COLOR_PALETTE.blueGray150,
    "--color-blue-gray-500": COLOR_PALETTE.blueGray500,

    "--color-slate-50": COLOR_PALETTE.slate50,
    "--color-slate-100": COLOR_PALETTE.slate100,
    "--color-slate-200": COLOR_PALETTE.slate200,
    "--color-slate-300": COLOR_PALETTE.slate300,
    "--color-slate-400": COLOR_PALETTE.slate400,
    "--color-slate-500": COLOR_PALETTE.slate500,
    "--color-slate-600": COLOR_PALETTE.slate600,
    "--color-slate-700": COLOR_PALETTE.slate700,
    "--color-slate-900": COLOR_PALETTE.slate900,

    "--color-gray-50": COLOR_PALETTE.gray50,
    "--color-gray-100": COLOR_PALETTE.gray100,
    "--color-gray-200": COLOR_PALETTE.gray200,
    "--color-gray-300": COLOR_PALETTE.gray300,
    "--color-gray-400": COLOR_PALETTE.gray400,
    "--color-gray-500": COLOR_PALETTE.gray500,
    "--color-gray-600": COLOR_PALETTE.gray600,
    "--color-gray-700": COLOR_PALETTE.gray700,
    "--color-charcoal": COLOR_PALETTE.charcoal,
    "--color-black-soft": COLOR_PALETTE.blackSoft,

    "--color-green-pale": COLOR_PALETTE.greenPale,
    "--color-green-light": COLOR_PALETTE.greenLight,
    "--color-emerald": COLOR_PALETTE.emerald,
    "--color-green-bright": COLOR_PALETTE.greenBright,
    "--color-green": COLOR_PALETTE.green,
    "--color-green-dark": COLOR_PALETTE.greenDark,

    "--color-red-pale": COLOR_PALETTE.redPale,
    "--color-red-light": COLOR_PALETTE.redLight,
    "--color-red-bright": COLOR_PALETTE.redBright,
    "--color-red": COLOR_PALETTE.red,
    "--color-red-dark": COLOR_PALETTE.redDark,

    "--color-amber-pale": COLOR_PALETTE.amberPale,
    "--color-amber-light": COLOR_PALETTE.amberLight,
    "--color-amber": COLOR_PALETTE.amber,
    "--color-amber-dark": COLOR_PALETTE.amberDark,
    "--color-orange-brown": COLOR_PALETTE.orangeBrown,

    "--color-purple-pale": COLOR_PALETTE.purplePale,
    "--color-violet": COLOR_PALETTE.violet,
    "--color-purple": COLOR_PALETTE.purple,

    // 2. Semantic aliases
    "--color-primary": COLORS.primary,
    "--color-primary-hover": COLORS.primaryHover,
    "--color-primary-dark": COLORS.primaryDark,
    "--color-primary-active": COLORS.primaryActive,
    "--color-primary-soft": COLORS.primarySoft,
    "--color-accent": COLORS.accent,
    "--color-accent-blue": COLORS.accentBlue,
    "--color-secondary": COLORS.secondary,

    "--color-bg": COLORS.background,
    "--color-surface": COLORS.surface,
    "--color-surface-muted": COLORS.surfaceMuted,
    "--color-surface-subtle": COLORS.surfaceSubtle,
    "--color-surface-alt": COLORS.surfaceAlt,
    "--color-surface-tint": COLORS.surfaceTint,

    "--color-text-primary": COLORS.textPrimary,
    "--color-text-base": COLORS.textBase,
    "--color-text-heading": COLORS.textHeading,
    "--color-text-dark": COLORS.textDark,
    "--color-text-navy": COLORS.textNavy,
    "--color-text-body-strong": COLORS.textBodyStrong,
    "--color-text-body": COLORS.textBody,
    "--color-text-gray": COLORS.textGray,
    "--color-text-gray-secondary": COLORS.textGraySecondary,
    "--color-text-secondary": COLORS.textSecondary,
    "--color-text-gray-muted": COLORS.textGrayMuted,
    "--color-text-slate-blue": COLORS.textSlateBlue,
    "--color-text-muted": COLORS.textMuted,
    "--color-text-placeholder": COLORS.textPlaceholder,
    "--color-text-inverse": COLORS.textInverse,

    "--color-border": COLORS.border,
    "--color-border-light": COLORS.borderLight,
    "--color-border-soft": COLORS.borderSoft,
    "--color-border-blue-soft": COLORS.borderBlueSoft,
    "--color-border-muted": COLORS.borderMuted,
    "--color-border-input": COLORS.borderInput,

    "--color-success": COLORS.success,
    "--color-success-alt": COLORS.successAlt,
    "--color-success-dark": COLORS.successDark,
    "--color-success-light": COLORS.successLight,
    "--color-success-bg": COLORS.successBg,
    "--color-success-bg-soft": COLORS.successBgSoft,

    "--color-error": COLORS.error,
    "--color-error-light": COLORS.errorLight,
    "--color-error-dark": COLORS.errorDark,
    "--color-error-bg": COLORS.errorBg,
    "--color-error-bg-soft": COLORS.errorBgSoft,

    "--color-warning": COLORS.warning,
    "--color-warning-alt": COLORS.warningAlt,
    "--color-warning-dark": COLORS.warningDark,
    "--color-warning-bg": COLORS.warningBg,
    "--color-warning-bg-soft": COLORS.warningBgSoft,

    "--color-info": COLORS.info,
    "--color-info-alt": COLORS.infoAlt,
    "--color-info-bg": COLORS.infoBg,
    "--color-info-bg-soft": COLORS.infoBgSoft,
    "--color-info-bg-active": COLORS.infoBgActive,
    "--color-info-border": COLORS.infoBorder,
    "--color-info-border-light": COLORS.infoBorderLight,

    "--color-purple-alt": COLORS.purpleAlt,
    "--color-purple-bg": COLORS.purpleBg,
    "--color-disabled": COLORS.disabled,

    // Legacy app variable aliases
    "--page-bg": COLORS.blueWhite,
    "--page-background": COLORS.blueWhite,
    "--surface-bg": COLORS.white,
    "--surface-background": COLORS.white,
    "--surface-border": COLORS.gray200,
    "--surface-shadow": SHADOWS.surface,
    "--text-primary": COLORS.charcoal,

    // Typography
    "--font-family-primary": FONT_FAMILY.primary,
    "--font-family-inter": FONT_FAMILY.inter,
    "--font-family-montserrat": FONT_FAMILY.montserrat,
    "--font-family-hanken": FONT_FAMILY.hanken,
    "--font-family-mono": FONT_FAMILY.mono,

    "--font-weight-regular": String(FONT_WEIGHT.regular),
    "--font-weight-medium": String(FONT_WEIGHT.medium),
    "--font-weight-semibold": String(FONT_WEIGHT.semibold),
    "--font-weight-bold": String(FONT_WEIGHT.bold),
    "--font-weight-extrabold": String(FONT_WEIGHT.extrabold),

    "--font-size-micro": `${FONT_SIZE.micro}px`,
    "--font-size-caption": `${FONT_SIZE.caption}px`,
    "--font-size-xs": `${FONT_SIZE.xs}px`,
    "--font-size-sm": `${FONT_SIZE.sm}px`,
    "--font-size-md": `${FONT_SIZE.md}px`,
    "--font-size-base": `${FONT_SIZE.base}px`,
    "--font-size-lg": `${FONT_SIZE.lg}px`,
    "--font-size-xl": `${FONT_SIZE.xl}px`,
    "--font-size-xxl": `${FONT_SIZE.xxl}px`,
    "--font-size-title": `${FONT_SIZE.title}px`,
    "--font-size-heading": `${FONT_SIZE.heading}px`,

    "--line-height-none": String(LINE_HEIGHT.none),
    "--line-height-tight": String(LINE_HEIGHT.tight),
    "--line-height-snug": String(LINE_HEIGHT.snug),
    "--line-height-normal": String(LINE_HEIGHT.normal),
    "--line-height-relaxed": String(LINE_HEIGHT.relaxed),

    // Spacing
    "--space-0": `${SPACING.none}px`,
    "--space-xs": `${SPACING.xs}px`,
    "--space-sm": `${SPACING.sm}px`,
    "--space-md": `${SPACING.md}px`,
    "--space-lg": `${SPACING.lg}px`,
    "--space-xl": `${SPACING.xl}px`,
    "--space-xxl": `${SPACING.xxl}px`,
    "--space-xxxl": `${SPACING.xxxl}px`,
    "--space-section": `${SPACING.section}px`,

    // Radius
    "--radius-none": `${RADIUS.none}px`,
    "--radius-xs": `${RADIUS.xs}px`,
    "--radius-sm": `${RADIUS.sm}px`,
    "--radius-md": `${RADIUS.md}px`,
    "--radius-lg": `${RADIUS.lg}px`,
    "--radius-xl": `${RADIUS.xl}px`,
    "--radius-xxl": `${RADIUS.xxl}px`,
    "--radius-modal": `${RADIUS.modal}px`,
    "--radius-card": `${RADIUS.card}px`,
    "--radius-pill": `${RADIUS.pill}px`,
    "--radius-full": `${RADIUS.full}px`,

    // Shadows
    "--shadow-none": SHADOWS.none,
    "--shadow-xs": SHADOWS.xs,
    "--shadow-sm": SHADOWS.sm,
    "--shadow-surface": SHADOWS.surface,
    "--shadow-md": SHADOWS.md,
    "--shadow-lg": SHADOWS.lg,
    "--shadow-card": SHADOWS.card,
    "--shadow-dropdown": SHADOWS.dropdown,
    "--shadow-modal": SHADOWS.modal,
    "--shadow-primary-btn": SHADOWS.primaryButton,
    "--shadow-primary-btn-hover": SHADOWS.primaryButtonHover,
    "--shadow-focus": SHADOWS.focus,
    "--shadow-focus-strong": SHADOWS.focusStrong,
    "--shadow-focus-soft": SHADOWS.focusSoft,

    // Layout
    "--layout-header-height": `${LAYOUT_SIZES.headerHeight}px`,
    "--layout-sidebar-width": `${LAYOUT_SIZES.sidebarWidth}px`,
    "--layout-sidebar-split-width": `${LAYOUT_SIZES.sidebarSplitWidth}px`,
    "--layout-sidebar-collapsed-width": `${LAYOUT_SIZES.sidebarCollapsedWidth}px`,
    "--layout-container-max-width": `${LAYOUT_SIZES.containerMaxWidth}px`,
    "--layout-drawer-max-width": `${LAYOUT_SIZES.drawerMaxWidth}px`,

    // Breakpoints
    "--bp-mobile": `${BREAKPOINTS.mobile}px`,
    "--bp-tablet": `${BREAKPOINTS.tablet}px`,
    "--bp-drawer": `${BREAKPOINTS.drawer}px`,
    "--bp-laptop": `${BREAKPOINTS.laptop}px`,
    "--bp-desktop": `${BREAKPOINTS.desktop}px`,
    "--bp-large-desktop": `${BREAKPOINTS.largeDesktop}px`,
  };
}

export function applyDesignTokens(target) {
  const root =
    target || (typeof document !== "undefined" ? document.documentElement : null);
  if (!root || !root.style) return;

  const vars = getDesignTokenCssVars();
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
}

export default applyDesignTokens;
