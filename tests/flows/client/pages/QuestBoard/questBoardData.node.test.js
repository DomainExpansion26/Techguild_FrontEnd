import test from "node:test";
import assert from "node:assert/strict";
import {
  USE_MOCK_QUEST_BOARD_DATA,
  buildClientQuestBoardState,
  summarizeQuestMilestones,
  normalizeQuestActivities,
  extractQuestDetail,
  normalizeDraftSkills,
} from "../../../../../src/flows/client/pages/QuestBoard/questBoardData.js";

test("USE_MOCK_QUEST_BOARD_DATA is disabled so production never uses mock data", () => {
  assert.equal(USE_MOCK_QUEST_BOARD_DATA, false);
});

test("buildClientQuestBoardState classifies empty API response as first-time client without mocks", () => {
  const state = buildClientQuestBoardState([]);
  assert.equal(state.hasAnyQuests, false);
  assert.equal(state.hasLoadedData, true);
  assert.deepEqual(state.createdQuests, []);
  assert.deepEqual(state.activeQuests, []);
  assert.deepEqual(state.draftQuests, []);
  assert.deepEqual(state.completedQuests, []);
  assert.deepEqual(state.recentApplications, []);
  assert.equal(state.stats.activeCount, 0);
  assert.equal(state.stats.createdCount, 0);
  assert.equal(state.stats.completedCount, 0);
  assert.equal(state.stats.draftsCount, null);
  assert.equal(state.stats.totalApplications, null);
  assert.equal(state.stats.allCount, 0);
});

test("buildClientQuestBoardState returns null stats and false hasAnyQuests during loading or API errors", () => {
  const loadingState = buildClientQuestBoardState([], { isLoading: true, hasError: false });
  assert.equal(loadingState.hasAnyQuests, false);
  assert.equal(loadingState.hasLoadedData, false);
  assert.equal(loadingState.stats.activeCount, null);
  assert.equal(loadingState.stats.createdCount, null);
  assert.equal(loadingState.stats.draftsCount, null);
  assert.equal(loadingState.stats.completedCount, null);
  assert.equal(loadingState.stats.totalApplications, null);
  assert.equal(loadingState.stats.allCount, null);

  const errorState = buildClientQuestBoardState([], { isLoading: false, hasError: true });
  assert.equal(errorState.hasAnyQuests, false);
  assert.equal(errorState.hasLoadedData, false);
  assert.equal(errorState.stats.activeCount, null);
  assert.equal(errorState.stats.createdCount, null);
  assert.equal(errorState.stats.completedCount, null);
  assert.equal(errorState.stats.totalApplications, null);
});

test("buildClientQuestBoardState accurately categorizes open, active, completed, draft and closed quests", () => {
  const apiQuests = [
    {
      quest_id: "q-open",
      title: "Mobile App UI",
      category: "UI/UX Design",
      status: "open",
      budget: 25000,
    },
    {
      quest_id: "q-active",
      title: "API Backend",
      category: "Backend",
      status: "in_progress",
      budget: 50000,
      days_left: 12,
      assignee_name: "Riya Sharma",
    },
    {
      quest_id: "q-done",
      title: "Audit Report",
      category: "Security",
      status: "completed",
      budget: 18000,
    },
    {
      quest_id: "q-draft",
      title: "Future Draft",
      category: "Web Dev",
      status: "draft",
      budget: 40000,
    },
    {
      quest_id: "q-cancelled",
      title: "Old Cancelled",
      category: "Design",
      status: "cancelled",
      budget: 10000,
    },
  ];

  const state = buildClientQuestBoardState(apiQuests);
  assert.equal(state.hasAnyQuests, true);
  assert.equal(state.createdQuests.length, 1);
  assert.equal(state.createdQuests[0].id, "q-open");
  assert.equal(state.createdQuests[0].applicants_count, null);
  assert.equal(state.activeQuests.length, 1);
  assert.equal(state.activeQuests[0].id, "q-active");
  assert.equal(state.activeQuests[0].timelineLabel, "12 days left");
  assert.equal(state.completedQuests.length, 1);
  assert.equal(state.draftQuests.length, 1);
  assert.equal(state.stats.createdCount, 1);
  assert.equal(state.stats.activeCount, 1);
  assert.equal(state.stats.completedCount, 1);
  assert.equal(state.stats.draftsCount, 1);
  assert.equal(state.stats.totalApplications, null);
  assert.equal(state.stats.allCount, 4);
});

test("buildClientQuestBoardState sums totalApplications only when real quests provide applicants_count", () => {
  const state = buildClientQuestBoardState([
    { quest_id: "q1", title: "Open 1", status: "published", applicants_count: 3 },
    { quest_id: "q2", title: "Open 2", status: "open", applicants_count: 2 },
  ]);
  assert.equal(state.stats.createdCount, 2);
  assert.equal(state.stats.totalApplications, 5);
});

test("summarizeQuestMilestones handles empty and mixed real milestone records", () => {
  const emptySummary = summarizeQuestMilestones([]);
  assert.equal(emptySummary.total, 0);
  assert.equal(emptySummary.completionPercent, 0);
  assert.deepEqual(emptySummary.items, []);

  const summary = summarizeQuestMilestones([
    { id: "m2", title: "UI Polish", amount: 15000, due_days: 14, order_index: 1, status: "in_progress" },
    { id: "m1", title: "Wireframes", amount: 10000, due_days: 7, order_index: 0, status: "completed" },
    { id: "m3", title: "Handoff", amount: 5000, due_days: 21, order_index: 2, status: "pending" },
    { id: "m4", title: "QA Signoff", amount: 5000, due_days: 25, order_index: 3, status: "released" },
  ]);

  assert.equal(summary.total, 4);
  assert.equal(summary.completed, 2);
  assert.equal(summary.inProgress, 1);
  assert.equal(summary.pending, 1);
  assert.equal(summary.completionPercent, 50);
  assert.deepEqual(
    summary.items.map((m) => m.id),
    ["m1", "m2", "m3", "m4"]
  );
  assert.equal(summary.items[0].bucket, "completed");
  assert.equal(summary.items[1].bucket, "in_progress");
  assert.equal(summary.items[2].bucket, "pending");
});

test("normalizeQuestActivities normalizes QuestActivitiesTMDResponse shapes cleanly", () => {
  assert.deepEqual(normalizeQuestActivities({ activities: [] }), []);
  assert.deepEqual(normalizeQuestActivities(null), []);

  const items = normalizeQuestActivities({
    quest_id: "q1",
    total: 2,
    activities: [
      {
        id: "act-1",
        action_type: "milestone_completed",
        title: "Wireframes approved",
        description: "Client approved Milestone 1",
        created_at: "2026-12-08T10:00:00Z",
      },
      {
        id: "act-2",
        action_type: "escrow_funded",
        title: "Milestone funded",
        description: "Milestone funded",
        created_at: "2026-12-07T08:30:00Z",
      },
    ],
  });

  assert.equal(items.length, 2);
  assert.equal(items[0].tone, "success");
  assert.equal(items[0].description, "Client approved Milestone 1");
  assert.equal(items[1].tone, "progress");
  assert.equal(items[1].description, "");
  assert.ok(items[0].timeLabel.length > 0);
});

test("extractQuestDetail and normalizeDraftSkills map full GET /v1/quests/{id} draft responses", () => {
  assert.equal(extractQuestDetail(null), null);
  assert.deepEqual(extractQuestDetail({ quest: { id: "d1", title: "Draft" } }), {
    id: "d1",
    title: "Draft",
  });
  assert.deepEqual(extractQuestDetail({ data: { id: "d2", title: "Wrapped" } }), {
    id: "d2",
    title: "Wrapped",
  });
  assert.deepEqual(extractQuestDetail({ id: "d3", title: "Direct" }), {
    id: "d3",
    title: "Direct",
  });

  const normalizedSkills = normalizeDraftSkills(
    [
      { id: "sk-1", name: "Figma", proficiency_level: "expert", is_core: true },
      { id: "sk-2", name: "React", is_core: false },
    ],
    "UI/UX Design",
    "advanced"
  );
  assert.deepEqual(normalizedSkills, [
    { name: "Figma", proficiency_level: "expert", is_core: true },
    { name: "React", proficiency_level: "intermediate", is_core: false },
  ]);

  assert.deepEqual(normalizeDraftSkills([], "Full-Stack Web Development", "beginner"), [
    { name: "Full-Stack Web Development", proficiency_level: "beginner", is_core: true },
  ]);
});
