import { ROLE_PERMISSIONS } from "./rolePermissions.js";
import { ROLES, normalizeRole } from "./roles.js";

/**
 * Check if a user with a given role has a specific permission.
 * @param {string} role - The user's role (e.g., 'individual', 'freelancer', 'client', 'agency', 'admin')
 * @param {string} permission - The permission key to check
 * @returns {boolean}
 */
export function hasPermission(role, permission) {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole || !permission) return false;
  if (normalizedRole === ROLES.ADMIN) return true;
  const permissions = ROLE_PERMISSIONS[normalizedRole] || [];
  return permissions.includes(permission);
}

/**
 * Check if a user has all of the specified permissions.
 * @param {string} role 
 * @param {string[]} requiredPermissions 
 * @returns {boolean}
 */
export function hasAllPermissions(role, requiredPermissions = []) {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return false;
  if (normalizedRole === ROLES.ADMIN) return true;
  return requiredPermissions.every((perm) => hasPermission(normalizedRole, perm));
}

/**
 * Check if a user has any of the specified permissions.
 * @param {string} role 
 * @param {string[]} permissionsList 
 * @returns {boolean}
 */
export function hasAnyPermission(role, permissionsList = []) {
  const normalizedRole = normalizeRole(role);
  if (!normalizedRole) return false;
  if (normalizedRole === ROLES.ADMIN) return true;
  return permissionsList.some((perm) => hasPermission(normalizedRole, perm));
}
