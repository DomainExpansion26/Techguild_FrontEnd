export const ROLES = {
  INDIVIDUAL: "individual",
  CLIENT: "client",
  AGENCY: "agency",
  ADMIN: "admin",
};

export const ROLE_LABELS = {
  [ROLES.INDIVIDUAL]: "Freelancer",
  [ROLES.CLIENT]: "Client",
  [ROLES.AGENCY]: "Agency",
  [ROLES.ADMIN]: "Administrator",
};

const ROLE_ALIASES = {
  freelancer: ROLES.INDIVIDUAL,
  individual: ROLES.INDIVIDUAL,
};

/**
 * Canonicalizes role/account_type strings so "freelancer" and "individual"
 * resolve consistently to ROLES.INDIVIDUAL.
 */
export function normalizeRole(role) {
  if (typeof role !== "string") return null;
  const trimmed = role.trim().toLowerCase();
  if (!trimmed) return null;
  return ROLE_ALIASES[trimmed] || trimmed;
}

export function isKnownRole(role) {
  const normalized = normalizeRole(role);
  return Boolean(
    normalized &&
      (Object.values(ROLES).includes(normalized) ||
        normalized === "client_admin" ||
        normalized === "client_member" ||
        normalized === "agency_admin")
  );
}
