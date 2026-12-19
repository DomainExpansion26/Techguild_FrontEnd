import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveDashboardPath,
  resolvePostLoginPath,
  resolveQuestBoardPath,
} from "../../src/utils/postLoginRoute.js";

test("resolveDashboardPath and resolveQuestBoardPath handle individual and freelancer uniformly", () => {
  assert.equal(resolveDashboardPath("individual"), "/dashboard");
  assert.equal(resolveDashboardPath("freelancer"), "/dashboard");
  assert.equal(resolveDashboardPath("Freelancer"), "/dashboard");
  assert.equal(resolveDashboardPath("client"), "/client-dashboard");

  assert.equal(resolveQuestBoardPath("individual"), "/quest-board");
  assert.equal(resolveQuestBoardPath("freelancer"), "/quest-board");
  assert.equal(resolveQuestBoardPath("client"), "/client-quest-board");
  assert.equal(resolveQuestBoardPath("agency"), "/agency/projects");
});

test("resolvePostLoginPath preserves Quest Board deep links for individual/freelancer and isolates client", () => {
  assert.equal(resolvePostLoginPath("individual", null), "/dashboard");
  assert.equal(resolvePostLoginPath("freelancer", null), "/dashboard");

  assert.equal(resolvePostLoginPath("individual", "/quest-board"), "/quest-board");
  assert.equal(resolvePostLoginPath("freelancer", "/quest-board"), "/quest-board");
  assert.equal(
    resolvePostLoginPath("individual", { pathname: "/individual/quest-board", search: "", hash: "" }),
    "/quest-board"
  );
  assert.equal(
    resolvePostLoginPath("freelancer", { pathname: "/quest-board/quest-123", search: "", hash: "" }),
    "/quest-board/quest-123"
  );
  assert.equal(
    resolvePostLoginPath("individual", { pathname: "/quest-board/explore", search: "", hash: "" }),
    "/quest-board/explore"
  );

  // Prevent auth loops and cross-role redirects
  assert.equal(resolvePostLoginPath("individual", "/account-type"), "/dashboard");
  assert.equal(resolvePostLoginPath("individual", "/client-quest-board"), "/dashboard");
  assert.equal(resolvePostLoginPath("client", "/quest-board"), "/client-quest-board");
  assert.equal(resolvePostLoginPath("client", "/individual/quest-board"), "/client-quest-board");
  assert.equal(resolvePostLoginPath("client", { pathname: "/client-quest-board" }), "/client-quest-board");
});
