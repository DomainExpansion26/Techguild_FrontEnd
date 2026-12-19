import {
  USE_MOCK_APPLICATIONS_DATA,
  MOCK_CLIENT_APPLICATIONS_QUESTS,
  extractQuestsList,
  extractApplicationsList,
  getInitials,
  formatRelativeDate,
  formatBudgetInr,
  getAvailabilityVariant,
  getRankVariant,
  normalizeApplicationRecord,
  buildQuestApplicationGroups,
  filterAndSortApplications,
  paginateApplications,
} from "@/flows/client/pages/Applications/applicationsData";
import {
  USE_MOCK_QUEST_BOARD_DATA,
  buildClientQuestBoardState,
  summarizeQuestMilestones,
  normalizeQuestActivities,
  extractQuestDetail,
  normalizeDraftSkills,
} from "@/flows/client/pages/QuestBoard/questBoardData";

describe("client data modules under Jest", () => {
  test("applicationsData normalizes, filters, sorts, and paginates accurately", () => {
    expect(USE_MOCK_APPLICATIONS_DATA).toBe(false);
    expect(MOCK_CLIENT_APPLICATIONS_QUESTS).toHaveLength(2);
    expect(extractQuestsList({ quests: [{ id: "q1" }] })).toEqual([{ id: "q1" }]);
    expect(extractQuestsList({ active_quests: [{ id: "q2" }] })).toEqual([{ id: "q2" }]);
    expect(extractQuestsList({ data: { active_quests: [{ id: "q3" }] } })).toEqual([{ id: "q3" }]);
    expect(extractApplicationsList({ data: { applications: [{ id: "a1" }] } })).toEqual([{ id: "a1" }]);
    expect(getInitials("Riya Sharma")).toBe("RS");
    expect(formatBudgetInr(25000)).toBe("₹25,000");
    expect(formatRelativeDate("2026-12-08T10:00:00Z", "", new Date("2026-12-08T12:00:00Z").getTime())).toBe("2 hours ago");
    expect(getAvailabilityVariant("Available now")).toBe("now");
    expect(getRankVariant("Rank S")).toBe("rank-s");

    const rec = normalizeApplicationRecord({ id: "a1", freelancer_name: "Dev", proposed_budget_inr: 10000 }, 0);
    expect(rec.freelancerName).toBe("Dev");
    expect(rec.proposedBudget).toBe(10000);

    const groups = buildQuestApplicationGroups(
      [{ quest_id: "q1", title: "API" }],
      [{ status: "rejected", reason: new Error("503") }]
    );
    expect(groups[0].applicationsError).toBe("503");

    const sorted = filterAndSortApplications(
      [
        { id: "1", freelancerName: "A", skills: ["React"], appliedTimestamp: 10 },
        { id: "2", freelancerName: "B", skills: ["React"], appliedTimestamp: 20 },
      ],
      "react",
      "desc"
    );
    expect(sorted.map((x) => x.id)).toEqual(["2", "1"]);
    expect(paginateApplications(sorted, 99, 1).currentPage).toBe(2);
  });

  test("questBoardData categorizes quests, milestones, activities, and drafts", () => {
    expect(USE_MOCK_QUEST_BOARD_DATA).toBe(false);
    const empty = buildClientQuestBoardState([]);
    expect(empty.hasAnyQuests).toBe(false);
    expect(empty.stats.activeCount).toBe(0);

    const loading = buildClientQuestBoardState([], { isLoading: true });
    expect(loading.stats.activeCount).toBeNull();

    const populated = buildClientQuestBoardState([
      { quest_id: "1", title: "Open", status: "open", applicants_count: 2 },
      { quest_id: "2", title: "Active", status: "in_progress" },
      { quest_id: "3", title: "Done", status: "completed" },
      { quest_id: "4", title: "Draft", status: "draft" },
    ]);
    expect(populated.stats.createdCount).toBe(1);
    expect(populated.stats.activeCount).toBe(1);
    expect(populated.stats.completedCount).toBe(1);
    expect(populated.stats.draftsCount).toBe(1);
    expect(populated.stats.totalApplications).toBe(2);

    const ms = summarizeQuestMilestones([
      { id: "m1", status: "completed", order_index: 0 },
      { id: "m2", status: "pending", order_index: 1 },
    ]);
    expect(ms.completionPercent).toBe(50);

    expect(normalizeQuestActivities({ activities: [{ id: "1", action_type: "escrow_funded", title: "Funded", description: "Funded" }] })[0].tone).toBe("progress");
    expect(extractQuestDetail({ quest: { id: "d1" } })).toEqual({ id: "d1" });
    expect(normalizeDraftSkills([], "Design", "beginner")).toEqual([
      { name: "Design", proficiency_level: "beginner", is_core: true },
    ]);
  });
});
