import { cn } from "@/utils/cn";
import {
  POST_LOGIN_REDIRECT_KEY,
  resolveDashboardPath,
  resolveQuestBoardPath,
  resolvePostLoginPath,
  savePendingRedirect,
  readPendingRedirect,
  clearPendingRedirect,
} from "@/utils/postLoginRoute";

describe("cn utility", () => {
  test("joins strings, numbers, arrays, and truthy object keys", () => {
    expect(cn("a", "b", 123, null, undefined, false, "")).toBe("a b 123");
    expect(cn(["x", ["y", false]], { active: true, hidden: false })).toBe(
      "x y active"
    );
    expect(cn()).toBe("");
    expect(cn({ onlyFalse: false })).toBe("");
    expect(cn([""])).toBe("");
  });
});

describe("postLoginRoute helpers", () => {
  test("resolveDashboardPath handles all roles and unknown fallback", () => {
    expect(resolveDashboardPath("individual")).toBe("/dashboard");
    expect(resolveDashboardPath("freelancer")).toBe("/dashboard");
    expect(resolveDashboardPath("client")).toBe("/client-dashboard");
    expect(resolveDashboardPath("client_admin")).toBe("/client-dashboard");
    expect(resolveDashboardPath("client_member")).toBe("/client-dashboard");
    expect(resolveDashboardPath("agency")).toBe("/agency/dashboard");
    expect(resolveDashboardPath("agency_admin")).toBe("/agency/dashboard");
    expect(resolveDashboardPath("admin")).toBe("/admin/dashboard");
    expect(resolveDashboardPath(null)).toBe("/account-type");
  });

  test("resolveQuestBoardPath handles all roles and unknown fallback", () => {
    expect(resolveQuestBoardPath("individual")).toBe("/quest-board");
    expect(resolveQuestBoardPath("freelancer")).toBe("/quest-board");
    expect(resolveQuestBoardPath("client")).toBe("/client-quest-board");
    expect(resolveQuestBoardPath("agency")).toBe("/agency/projects");
    expect(resolveQuestBoardPath("admin")).toBeNull();
  });

  test("resolvePostLoginPath blocks open redirects, auth loops, and cross-role targets", () => {
    // Open redirect rejected
    expect(resolvePostLoginPath("individual", "//evil.example/phish")).toBe(
      "/dashboard"
    );
    expect(resolvePostLoginPath("individual", "https://evil.example")).toBe(
      "/dashboard"
    );

    // Auth-exempt routes fall back to dashboard
    expect(resolvePostLoginPath("individual", "/login")).toBe("/dashboard");
    expect(resolvePostLoginPath("client", "/signup")).toBe("/client-dashboard");
    expect(resolvePostLoginPath("agency", "/forgot-password")).toBe(
      "/agency/dashboard"
    );

    // Cross-role isolation
    expect(resolvePostLoginPath("individual", "/client-dashboard")).toBe(
      "/dashboard"
    );
    expect(resolvePostLoginPath("individual", "/admin/users")).toBe(
      "/dashboard"
    );
    expect(resolvePostLoginPath("client", "/quest-board/abc")).toBe(
      "/client-dashboard"
    );
    expect(resolvePostLoginPath("client", "/my-applications")).toBe(
      "/client-dashboard"
    );
    expect(resolvePostLoginPath("client", "/active-quests")).toBe(
      "/client-dashboard"
    );
    expect(resolvePostLoginPath("client", "/earnings-payouts")).toBe(
      "/client-dashboard"
    );
    expect(resolvePostLoginPath("client", "/party-formation/create")).toBe(
      "/client-dashboard"
    );
    expect(resolvePostLoginPath("agency", "/client-quest-board")).toBe(
      "/agency/dashboard"
    );
    expect(resolvePostLoginPath("agency", "/my-applications")).toBe(
      "/agency/dashboard"
    );
    expect(resolvePostLoginPath("agency", "/individual/profile")).toBe(
      "/agency/dashboard"
    );

    // Deep link preserved with query and hash
    expect(
      resolvePostLoginPath("individual", {
        pathname: "/quest-board/q-99",
        search: "?tab=details",
        hash: "#scope",
      })
    ).toBe("/quest-board/q-99?tab=details#scope");

    // Admin allowed everywhere non-auth
    expect(resolvePostLoginPath("admin", "/client-dashboard")).toBe(
      "/client-dashboard"
    );
    // Admin on generic /quest-board falls back to dashboard
    expect(resolvePostLoginPath("admin", "/quest-board")).toBe(
      "/admin/dashboard"
    );
  });

  test("savePendingRedirect, readPendingRedirect, and clearPendingRedirect manage sessionStorage safely", () => {
    savePendingRedirect("//evil.example");
    expect(readPendingRedirect()).toBeNull();

    savePendingRedirect({ pathname: "/quest-board", search: "?sort=new" });
    expect(sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY)).toBe(
      "/quest-board?sort=new"
    );
    expect(readPendingRedirect()).toBe("/quest-board?sort=new");

    clearPendingRedirect();
    expect(readPendingRedirect()).toBeNull();
  });
});
