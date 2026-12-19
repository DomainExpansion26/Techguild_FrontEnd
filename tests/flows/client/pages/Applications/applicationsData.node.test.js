import test from "node:test";
import assert from "node:assert/strict";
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
  normalizeQuestWithApplications,
  buildQuestApplicationGroups,
  filterAndSortApplications,
  paginateApplications,
} from "../../../../../src/flows/client/pages/Applications/applicationsData.js";

test("USE_MOCK_APPLICATIONS_DATA safely evaluates to false outside Vite", () => {
  assert.equal(USE_MOCK_APPLICATIONS_DATA, false);
  assert.equal(MOCK_CLIENT_APPLICATIONS_QUESTS.length, 2);
});

test("extractQuestsList and extractApplicationsList handle common API payload shapes", () => {
  assert.deepEqual(extractQuestsList({ quests: [{ id: "q1" }] }), [{ id: "q1" }]);
  assert.deepEqual(extractQuestsList({ data: { items: [{ id: "q2" }] } }), [{ id: "q2" }]);
  assert.deepEqual(extractQuestsList([{ id: "q3" }]), [{ id: "q3" }]);
  assert.deepEqual(extractQuestsList(null), []);

  assert.deepEqual(extractApplicationsList({ applications: [{ id: "a1" }] }), [{ id: "a1" }]);
  assert.deepEqual(extractApplicationsList({ data: { applications: [{ id: "a2" }] } }), [
    { id: "a2" },
  ]);
  assert.deepEqual(extractApplicationsList({ results: [{ id: "a3" }] }), [{ id: "a3" }]);
  assert.deepEqual(extractApplicationsList(undefined), []);
});

test("formatting and badge helpers produce expected outputs", () => {
  const refNow = new Date("2026-12-08T12:00:00Z").getTime();

  assert.equal(getInitials("Riya Sharma"), "RS");
  assert.equal(getInitials("Single"), "SI");
  assert.equal(getInitials(""), "AP");

  assert.equal(formatBudgetInr(25000), "₹25,000");
  assert.equal(formatBudgetInr(null), "—");
  assert.equal(formatBudgetInr("abc"), "—");

  assert.equal(
    formatRelativeDate("2026-12-08T10:00:00Z", "", refNow),
    "2 hours ago"
  );
  assert.equal(
    formatRelativeDate("2026-12-05T12:00:00Z", "Posted", refNow),
    "Posted 3 days ago"
  );
  assert.equal(
    formatRelativeDate("2026-12-08T11:59:30Z", "", refNow),
    "just now"
  );
  assert.equal(formatRelativeDate(""), "");

  assert.equal(getAvailabilityVariant("Available now"), "now");
  assert.equal(getAvailabilityVariant("Within 7 days"), "soon");
  assert.equal(getAvailabilityVariant("Within 14 days"), "later");
  assert.equal(getAvailabilityVariant("—"), "neutral");

  assert.equal(getRankVariant("Rank S"), "rank-s");
  assert.equal(getRankVariant("Rank A"), "rank-a");
  assert.equal(getRankVariant("Rank B"), "rank-b");
  assert.equal(getRankVariant("Bronze"), "rank-default");
});

test("normalizeApplicationRecord maps diverse backend payloads without hardcoded user defaults", () => {
  const refNow = new Date("2026-12-08T12:00:00Z").getTime();
  const normalized = normalizeApplicationRecord(
    {
      application_id: "app-42",
      freelancer: {
        full_name: "Ananya Iyer",
        is_verified: true,
        rank: "Rank A",
        trust_score: 96,
        completed_quests: 14,
      },
      created_at: "2026-12-08T07:00:00Z",
      availability: "Within 7 days",
      relevant_skills: [{ name: "React" }, { label: "TypeScript" }, "CSS"],
      experience_years: 4,
      proposed_rate: 32000,
      estimated_duration: "3 weeks",
      cover_letter: "Experienced frontend architect.",
      status: "SUBMITTED",
    },
    0,
    refNow
  );

  assert.equal(normalized.id, "app-42");
  assert.equal(normalized.isMock, false);
  assert.equal(normalized.freelancerName, "Ananya Iyer");
  assert.equal(normalized.initials, "AI");
  assert.equal(normalized.isVerified, true);
  assert.equal(normalized.rank, "Rank A");
  assert.equal(normalized.trustScore, 96);
  assert.equal(normalized.completedQuests, 14);
  assert.equal(normalized.appliedLabel, "5 hours ago");
  assert.deepEqual(normalized.skills, ["React", "TypeScript", "CSS"]);
  assert.equal(normalized.experience, "4 years");
  assert.equal(normalized.proposedBudget, 32000);
  assert.equal(normalized.status, "submitted");

  const minimal = normalizeApplicationRecord({}, 1, refNow);
  assert.equal(minimal.freelancerName, "Applicant");
  assert.equal(minimal.rank, null);
  assert.equal(minimal.proposedBudget, null);
  assert.equal(minimal.experience, "—");
  assert.equal(minimal.availability, "—");
  assert.equal(minimal.appliedTimestamp, 0);
  assert.deepEqual(minimal.skills, []);

  const liveSchemaItem = normalizeApplicationRecord(
    {
      id: "app-live-1",
      freelancer_id: "fl-1",
      freelancer_name: "Priya Nair",
      freelancer_rank: "S",
      is_agency: false,
      cover_letter: "Ready to deliver high-craft UI.",
      proposed_budget_inr: 72000,
      currency: "INR",
      estimated_duration: "4 weeks",
      status: "pending",
      created_at: "2026-12-08T10:00:00Z",
    },
    0,
    refNow
  );
  assert.equal(liveSchemaItem.freelancerName, "Priya Nair");
  assert.equal(liveSchemaItem.rank, "Rank S");
  assert.equal(liveSchemaItem.proposedBudget, 72000);
  assert.equal(liveSchemaItem.estimatedDuration, "4 weeks");
  assert.equal(liveSchemaItem.appliedLabel, "2 hours ago");
});

test("buildQuestApplicationGroups preserves per-quest errors instead of silent zero counts", () => {
  const refNow = new Date("2026-12-08T12:00:00Z").getTime();
  const quests = [
    {
      quest_id: "q-ok",
      title: "API Integration",
      category: "Backend",
      status: "open",
      budget: 30000,
      timeline_days: 14,
      created_at: "2026-12-06T12:00:00Z",
    },
    {
      quest_id: "q-fail",
      title: "Mobile Redesign",
      category: "UI/UX",
      status: "open",
      budget_minor: 2000000,
      timeline_days: 10,
    },
  ];

  const settled = [
    {
      status: "fulfilled",
      value: {
        applications: [
          {
            id: "a-1",
            applicant_name: "Dev Patel",
            skills: "Node.js, PostgreSQL",
            experience: "5 years",
          },
        ],
      },
    },
    {
      status: "rejected",
      reason: new Error("503 Service Unavailable"),
    },
  ];

  const groups = buildQuestApplicationGroups(quests, settled, refNow);
  assert.equal(groups.length, 2);

  assert.equal(groups[0].applicationsError, null);
  assert.equal(groups[0].timelineLabel, "2 weeks");
  assert.equal(groups[0].dateLabel, "Posted 2 days ago");
  assert.equal(groups[0].applications.length, 1);
  assert.deepEqual(groups[0].applications[0].skills, ["Node.js", "PostgreSQL"]);

  assert.equal(groups[1].budgetInr, 20000);
  assert.equal(groups[1].timelineLabel, "10 days");
  assert.equal(groups[1].applicationsError, "503 Service Unavailable");
  assert.equal(groups[1].applications.length, 0);

  const customErrGroup = normalizeQuestWithApplications(quests[1], [], {
    applicationsError: "Timeout",
    referenceNowMs: refNow,
  });
  assert.equal(customErrGroup.applicationsError, "Timeout");
});

test("filterAndSortApplications and paginateApplications filter, sort, and slice accurately", () => {
  const sampleApps = [
    {
      id: "1",
      freelancerName: "Riya Sharma",
      rank: "Rank S",
      availability: "Available now",
      skills: ["Figma", "UI Design"],
      experience: "3 years",
      status: "submitted",
      coverLetter: "Design systems",
      appliedTimestamp: 3000,
    },
    {
      id: "2",
      freelancerName: "Karan Mehta",
      rank: "Rank A",
      availability: "Within 7 days",
      skills: ["Prototyping"],
      experience: "5 years",
      status: "submitted",
      coverLetter: "Mobile UX",
      appliedTimestamp: 1000,
    },
    {
      id: "3",
      freelancerName: "Sneha Patil",
      rank: "Rank A",
      availability: "Available now",
      skills: ["Figma", "UX Research"],
      experience: "4 years",
      status: "accepted",
      coverLetter: "Discovery",
      appliedTimestamp: 2000,
    },
  ];

  const descAll = filterAndSortApplications(sampleApps, "", "desc");
  assert.deepEqual(
    descAll.map((a) => a.id),
    ["1", "3", "2"]
  );

  const ascAll = filterAndSortApplications(sampleApps, "", "asc");
  assert.deepEqual(
    ascAll.map((a) => a.id),
    ["2", "3", "1"]
  );

  const figmaMatches = filterAndSortApplications(sampleApps, "  figma ", "desc");
  assert.deepEqual(
    figmaMatches.map((a) => a.id),
    ["1", "3"]
  );

  const page1 = paginateApplications(descAll, 1, 2);
  assert.deepEqual(
    page1.items.map((a) => a.id),
    ["1", "3"]
  );
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.startIndex, 0);
  assert.equal(page1.endIndex, 2);

  const clampedPage = paginateApplications(descAll, 99, 2);
  assert.equal(clampedPage.currentPage, 2);
  assert.deepEqual(
    clampedPage.items.map((a) => a.id),
    ["2"]
  );

  const emptyPage = paginateApplications([], 2, 5);
  assert.equal(emptyPage.currentPage, 1);
  assert.equal(emptyPage.totalPages, 1);
  assert.deepEqual(emptyPage.items, []);
});
