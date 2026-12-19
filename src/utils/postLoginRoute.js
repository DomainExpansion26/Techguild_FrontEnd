
import { ROLES, normalizeRole as canonicalizeRole } from "../permissions/roles.js";

export const POST_LOGIN_REDIRECT_KEY = "techguild_post_login_redirect";

const QUEST_BOARD_PATHS = new Set([
  "/quest-board",
  "/features/quest-board",
  "/individual/quest-board",
  "/individual/projects",
]);

const AUTH_EXEMPT_PREFIXES = [
  "/login",
  "/signup",
  "/account-type",
  "/verify",
  "/emailverify",
  "/email-verify",
  "/forgot-password",
  "/reset",
  "/oauth",
];

function extractRedirectTarget(from) {
  const raw =
    typeof from === "string"
      ? from
      : from && typeof from === "object" && typeof from.pathname === "string"
      ? `${from.pathname}${from.search || ""}${from.hash || ""}`
      : null;

  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : null;
}

function normalizeRole(role) {
  return canonicalizeRole(role) || "";
}

function isClientRole(normalized) {
  return (
    normalized === ROLES.CLIENT ||
    normalized === "client_admin" ||
    normalized === "client_member"
  );
}

function isAgencyRole(normalized) {
  return normalized === ROLES.AGENCY || normalized === "agency_admin";
}

const INDIVIDUAL_ONLY_PREFIXES = [
  "/individual",
  "/dashboard",
  "/profile",
  "/whole-profile",
  "/wholeprofile",
  "/verification",
  "/quest-board",
  "/my-applications",
  "/communication",
  "/active-quests",
  "/party-management",
  "/party-formation",
  "/reputation-rank",
  "/analytics",
  "/rank-progression",
  "/subscription",
  "/earnings-payouts",
  "/finance",
  "/reviews-feedback",
  "/guild-hall",
  "/notifications",
  "/help-support",
  "/settings",
];

function isIndividualOnlyTarget(target) {
  return INDIVIDUAL_ONLY_PREFIXES.some(
    (prefix) => target === prefix || target.startsWith(`${prefix}/`)
  );
}

function isTargetAllowedForRole(normalized, target) {
  if (AUTH_EXEMPT_PREFIXES.some((prefix) => target.startsWith(prefix))) {
    return false;
  }

  if (normalized === ROLES.INDIVIDUAL) {
    return !(
      target.startsWith("/client") ||
      target.startsWith("/agency") ||
      target.startsWith("/admin")
    );
  }

  if (isClientRole(normalized)) {
    return !(
      target.startsWith("/agency") ||
      target.startsWith("/admin") ||
      isIndividualOnlyTarget(target)
    );
  }

  if (isAgencyRole(normalized)) {
    return !(
      target.startsWith("/client") ||
      target.startsWith("/admin") ||
      isIndividualOnlyTarget(target)
    );
  }

  return true;
}

/**
 * Returns the default dashboard path according to the user's role.
 */
export function resolveDashboardPath(role) {
  const normalized = normalizeRole(role);

  if (isClientRole(normalized)) {
    return "/client-dashboard";
  }

  if (isAgencyRole(normalized)) {
    return "/agency/dashboard";
  }

  if (normalized === ROLES.INDIVIDUAL) {
    return "/dashboard";
  }

  if (normalized === ROLES.ADMIN) {
    return "/admin/dashboard";
  }

  return "/account-type";
}

/**
 * Returns the correct Quest Board path according to the user's role.
 */
export function resolveQuestBoardPath(role) {
  const normalized = normalizeRole(role);

  if (isClientRole(normalized)) {
    return "/client-quest-board";
  }

  if (normalized === ROLES.INDIVIDUAL) {
    return "/quest-board";
  }

  if (isAgencyRole(normalized)) {
    return "/agency/projects";
  }

  return null;
}

/**
 * Resolves the destination after successful login.
 *
 * Preserves deep-link targets (such as Quest Board routes) when valid for the
 * user's role, while preventing auth-page loops or cross-role redirects.
 */
export function resolvePostLoginPath(role, from) {
  const normalized = normalizeRole(role);
  const target = extractRedirectTarget(from);

  // No previous destination: open the role-based dashboard.
  if (!target) {
    return resolveDashboardPath(role);
  }

  const targetPathname = target.split(/[?#]/)[0];

  // Handle role-specific Quest Board navigation.
  if (QUEST_BOARD_PATHS.has(targetPathname)) {
    return resolveQuestBoardPath(role) ?? resolveDashboardPath(role);
  }

  if (!isTargetAllowedForRole(normalized, targetPathname)) {
    return resolveDashboardPath(role);
  }

  return target;
}

/**
 * Saves a pending redirect for OAuth login.
 */
export function savePendingRedirect(from) {
  const target = extractRedirectTarget(from);

  if (!target) return;

  try {
    sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, target);
  } catch {
    // Storage unavailable: fall back to normal post-login routing.
  }
}

/**
 * Reads a pending redirect.
 */
export function readPendingRedirect() {
  try {
    return sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
  } catch {
    return null;
  }
}

/**
 * Clears a pending redirect after login.
 */
export function clearPendingRedirect() {
  try {
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
  } catch {
    // Nothing to clear.
  }
}
