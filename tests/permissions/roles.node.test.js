import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, isKnownRole, normalizeRole } from "../../src/permissions/roles.js";
import { hasAllPermissions, hasAnyPermission, hasPermission } from "../../src/permissions/accessControl.js";
import { PERMISSIONS } from "../../src/permissions/permissions.js";

test("normalizeRole maps freelancer and case variants to canonical individual role", () => {
  assert.equal(normalizeRole("individual"), ROLES.INDIVIDUAL);
  assert.equal(normalizeRole("Individual"), ROLES.INDIVIDUAL);
  assert.equal(normalizeRole("freelancer"), ROLES.INDIVIDUAL);
  assert.equal(normalizeRole(" Freelancer "), ROLES.INDIVIDUAL);
  assert.equal(normalizeRole("Client"), ROLES.CLIENT);
  assert.equal(normalizeRole("AGENCY"), ROLES.AGENCY);
  assert.equal(normalizeRole("admin"), ROLES.ADMIN);
  assert.equal(normalizeRole(""), null);
  assert.equal(normalizeRole(null), null);
});

test("isKnownRole recognizes normalized individual/freelancer and role variants", () => {
  assert.equal(isKnownRole("individual"), true);
  assert.equal(isKnownRole("freelancer"), true);
  assert.equal(isKnownRole("Freelancer"), true);
  assert.equal(isKnownRole("client"), true);
  assert.equal(isKnownRole("client_admin"), true);
  assert.equal(isKnownRole("agency_admin"), true);
  assert.equal(isKnownRole("unknown"), false);
  assert.equal(isKnownRole(null), false);
});

test("accessControl grants individual permissions to freelancer alias without leaking client permissions", () => {
  assert.equal(hasPermission("freelancer", PERMISSIONS.PROPOSAL_CREATE), true);
  assert.equal(hasPermission("Freelancer", PERMISSIONS.QUEST_APPLY), true);
  assert.equal(hasAllPermissions("freelancer", [PERMISSIONS.QUEST_VIEW, PERMISSIONS.PROPOSAL_VIEW]), true);
  assert.equal(hasAnyPermission("freelancer", [PERMISSIONS.QUEST_CREATE, PERMISSIONS.PROPOSAL_CREATE]), true);

  assert.equal(hasPermission("freelancer", PERMISSIONS.QUEST_CREATE), false);
  assert.equal(hasPermission("individual", PERMISSIONS.QUEST_CREATE), false);
  assert.equal(hasPermission("client", PERMISSIONS.QUEST_CREATE), true);
});
