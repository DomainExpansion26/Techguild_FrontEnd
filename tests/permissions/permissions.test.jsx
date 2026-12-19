import React from "react";
import { render, screen } from "@testing-library/react";
import { ROLES, ROLE_LABELS, normalizeRole, isKnownRole } from "@/permissions/roles";
import { PERMISSIONS } from "@/permissions/permissions";
import { ROLE_PERMISSIONS } from "@/permissions/rolePermissions";
import {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
} from "@/permissions/accessControl";
import { usePermission } from "@/permissions/usePermission";
import { AuthProvider } from "@/context/AuthContext";

function PermissionProbe({ permission, all = [], any = [] }) {
  const { can, canAll, canAny, role } = usePermission();
  return (
    <div>
      <span data-testid="role">{role || "none"}</span>
      <span data-testid="can">{String(can(permission))}</span>
      <span data-testid="canAll">{String(canAll(all))}</span>
      <span data-testid="canAny">{String(canAny(any))}</span>
    </div>
  );
}

describe("roles & accessControl", () => {
  test("normalizeRole maps aliases and casing to canonical role", () => {
    expect(normalizeRole("individual")).toBe(ROLES.INDIVIDUAL);
    expect(normalizeRole("Individual")).toBe(ROLES.INDIVIDUAL);
    expect(normalizeRole("freelancer")).toBe(ROLES.INDIVIDUAL);
    expect(normalizeRole("  Freelancer  ")).toBe(ROLES.INDIVIDUAL);
    expect(normalizeRole("CLIENT")).toBe(ROLES.CLIENT);
    expect(normalizeRole("agency")).toBe(ROLES.AGENCY);
    expect(normalizeRole("ADMIN")).toBe(ROLES.ADMIN);
    expect(normalizeRole("")).toBeNull();
    expect(normalizeRole("   ")).toBeNull();
    expect(normalizeRole(null)).toBeNull();
    expect(normalizeRole(undefined)).toBeNull();
    expect(normalizeRole(123)).toBeNull();
  });

  test("ROLE_LABELS defines labels for all primary roles", () => {
    expect(ROLE_LABELS[ROLES.INDIVIDUAL]).toBe("Freelancer");
    expect(ROLE_LABELS[ROLES.CLIENT]).toBe("Client");
    expect(ROLE_LABELS[ROLES.AGENCY]).toBe("Agency");
    expect(ROLE_LABELS[ROLES.ADMIN]).toBe("Administrator");
  });

  test("isKnownRole recognizes canonical roles, aliases, and sub-roles", () => {
    expect(isKnownRole("individual")).toBe(true);
    expect(isKnownRole("freelancer")).toBe(true);
    expect(isKnownRole("client")).toBe(true);
    expect(isKnownRole("client_admin")).toBe(true);
    expect(isKnownRole("client_member")).toBe(true);
    expect(isKnownRole("agency")).toBe(true);
    expect(isKnownRole("agency_admin")).toBe(true);
    expect(isKnownRole("admin")).toBe(true);
    expect(isKnownRole("super_hacker")).toBe(false);
    expect(isKnownRole(null)).toBe(false);
  });

  test("hasPermission enforces role isolation and grants admin wildcard", () => {
    expect(hasPermission("freelancer", PERMISSIONS.QUEST_APPLY)).toBe(true);
    expect(hasPermission("individual", PERMISSIONS.QUEST_CREATE)).toBe(false);
    expect(hasPermission("client", PERMISSIONS.QUEST_CREATE)).toBe(true);
    expect(hasPermission("client", PERMISSIONS.QUEST_APPLY)).toBe(false);
    expect(hasPermission("agency", PERMISSIONS.TEAM_MANAGE)).toBe(true);
    expect(hasPermission("admin", "ANY_CUSTOM_PERMISSION")).toBe(true);
    expect(hasPermission(null, PERMISSIONS.QUEST_VIEW)).toBe(false);
    expect(hasPermission("client", "")).toBe(false);
    expect(hasPermission("unknown", PERMISSIONS.QUEST_VIEW)).toBe(false);
  });

  test("hasAllPermissions and hasAnyPermission evaluate arrays correctly", () => {
    expect(
      hasAllPermissions("individual", [
        PERMISSIONS.QUEST_VIEW,
        PERMISSIONS.PROPOSAL_CREATE,
      ])
    ).toBe(true);
    expect(
      hasAllPermissions("individual", [
        PERMISSIONS.QUEST_VIEW,
        PERMISSIONS.QUEST_CREATE,
      ])
    ).toBe(false);
    expect(hasAllPermissions(null, [PERMISSIONS.QUEST_VIEW])).toBe(false);
    expect(hasAllPermissions("admin", ["UNKNOWN_A", "UNKNOWN_B"])).toBe(true);

    expect(
      hasAnyPermission("client", [
        PERMISSIONS.PARTY_CREATE,
        PERMISSIONS.QUEST_CREATE,
      ])
    ).toBe(true);
    expect(
      hasAnyPermission("client", [
        PERMISSIONS.PARTY_CREATE,
        PERMISSIONS.PAYOUT_REQUEST,
      ])
    ).toBe(false);
    expect(hasAnyPermission("", [PERMISSIONS.QUEST_VIEW])).toBe(false);
    expect(hasAnyPermission("admin", ["ANY"])).toBe(true);
  });

  test("sub-roles inherit intended permissions (client_admin, client_member, agency_admin)", () => {
    expect(hasPermission("client_admin", PERMISSIONS.QUEST_CREATE)).toBe(true);
    expect(hasPermission("client_admin", PERMISSIONS.QUEST_DELETE)).toBe(true);
    expect(hasPermission("client_admin", PERMISSIONS.PAYMENT_MANAGE)).toBe(true);
    expect(hasPermission("client_admin", PERMISSIONS.QUEST_APPLY)).toBe(false);

    expect(hasPermission("client_member", PERMISSIONS.QUEST_VIEW)).toBe(true);
    expect(hasPermission("client_member", PERMISSIONS.PROPOSAL_VIEW)).toBe(true);
    expect(hasPermission("client_member", PERMISSIONS.PROFILE_VIEW)).toBe(true);
    expect(hasPermission("client_member", PERMISSIONS.PAYMENT_VIEW)).toBe(true);
    expect(hasPermission("client_member", PERMISSIONS.QUEST_CREATE)).toBe(false);
    expect(hasPermission("client_member", PERMISSIONS.QUEST_DELETE)).toBe(false);
    expect(hasPermission("client_member", PERMISSIONS.PAYMENT_MANAGE)).toBe(false);

    expect(hasPermission("agency_admin", PERMISSIONS.TEAM_MANAGE)).toBe(true);
    expect(hasPermission("agency_admin", PERMISSIONS.QUEST_APPLY)).toBe(true);
    expect(hasPermission("agency_admin", PERMISSIONS.PAYOUT_REQUEST)).toBe(true);
    expect(hasPermission("agency_admin", PERMISSIONS.QUEST_DELETE)).toBe(false);
  });

  test("ROLE_PERMISSIONS maps admin to all declared permissions", () => {
    const allPerms = Object.values(PERMISSIONS);
    expect(ROLE_PERMISSIONS[ROLES.ADMIN]).toEqual(allPerms);
  });

  test("usePermission reads role from AuthContext", () => {
    localStorage.setItem("techguild_token", "valid-token");
    localStorage.setItem("techguild_role", "freelancer");
    localStorage.setItem(
      "techguild_user",
      JSON.stringify({ name: "Priya", email: "priya@techguild.dev", role: "freelancer" })
    );

    render(
      <AuthProvider>
        <PermissionProbe
          permission={PERMISSIONS.PROPOSAL_CREATE}
          all={[PERMISSIONS.QUEST_VIEW, PERMISSIONS.QUEST_APPLY]}
          any={[PERMISSIONS.QUEST_CREATE, PERMISSIONS.PARTY_CREATE]}
        />
      </AuthProvider>
    );

    expect(screen.getByTestId("role")).toHaveTextContent("individual");
    expect(screen.getByTestId("can")).toHaveTextContent("true");
    expect(screen.getByTestId("canAll")).toHaveTextContent("true");
    expect(screen.getByTestId("canAny")).toHaveTextContent("true");
  });
});
