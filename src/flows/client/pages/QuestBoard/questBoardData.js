// Client Quest Board static UI constants and pure live-API normalization helpers.
// Safe under Node ESM tests (`import.meta.env?.DEV`) and production builds.
export const USE_MOCK_QUEST_BOARD_DATA = false;

export const CLIENT_QUEST_BOARD_TABS = [
  { id: "all", label: "All Quests", icon: "FileText" },
  { id: "created", label: "Created Quests", icon: "FileText" },
  { id: "active", label: "Active Quests", icon: "Clock" },
  { id: "drafts", label: "Drafts", icon: "Pencil" },
  { id: "completed", label: "Completed Quests", icon: "CheckCircle2" },
];

export const CLIENT_QUEST_TIPS = [
  "Write a clear and detailed scope",
  "Set a realistic budget and timeline",
  "Add relevant tags and skills",
  "Respond to applications quickly",
];

const COMPLETED_MILESTONE_STATUSES = new Set(["completed", "released", "approved"]);
const ACTIVE_MILESTONE_STATUSES = new Set([
  "in_progress",
  "work_in_progress",
  "funded",
  "submitted_for_release",
  "awaiting_client_review",
  "revision_requested",
  "under_review",
]);

function formatShortDate(dateValue, prefix = "") {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  const formatted = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return prefix ? `${prefix} ${formatted}` : formatted;
}

/**
 * Normalizes live API quest records (`GET /v1/client/task-management/quests/active`)
 * into Client Quest Board overview buckets without injecting mock data or fabricating
 * unavailable counts (`draftsCount`, `totalApplications`).
 */
export function buildClientQuestBoardState(
  apiQuests = [],
  { isLoading = false, hasError = false } = {}
) {
  const createdQuests = [];
  const activeQuests = [];
  const draftQuests = [];
  const completedQuests = [];

  (Array.isArray(apiQuests) ? apiQuests : []).forEach((q) => {
    const id = q.quest_id || q.id;
    const statusKey = String(q.status || "").toLowerCase();
    const applicantsCount =
      q.applicants_count != null && !Number.isNaN(Number(q.applicants_count))
        ? Number(q.applicants_count)
        : null;

    const postedLabel = q.starts_on
      ? formatShortDate(q.starts_on, "Starts")
      : q.created_at
        ? formatShortDate(q.created_at, "Posted")
        : "";

    const timelineDays = q.days_left ?? q.timeline_days ?? null;
    const timelineLabel =
      q.days_left != null
        ? `${q.days_left} ${Number(q.days_left) === 1 ? "day" : "days"} left`
        : q.timeline_days != null
          ? `${q.timeline_days} ${Number(q.timeline_days) === 1 ? "day" : "days"}`
          : "—";

    const normalized = {
      id,
      isMock: false,
      title: q.title || "Untitled Quest",
      category: q.category || "Quest",
      subCategory: "",
      status: statusKey,
      statusLabel: statusKey ? statusKey.replace(/_/g, " ") : "Active",
      postedLabel,
      description: q.description || "",
      budget_inr:
        q.budget != null
          ? Number(q.budget)
          : q.budget_inr != null
            ? Number(q.budget_inr)
            : null,
      timeline_days: timelineDays,
      timelineLabel,
      applicants_count: applicantsCount,
      assignee_name: q.assignee_name || "",
    };

    if (statusKey === "completed") {
      completedQuests.push(normalized);
    } else if (statusKey === "draft") {
      draftQuests.push(normalized);
    } else if (statusKey === "open" || statusKey === "published") {
      createdQuests.push(normalized);
    } else if (statusKey !== "cancelled" && statusKey !== "closed") {
      activeQuests.push(normalized);
    }
  });

  const realTotal =
    createdQuests.length +
    activeQuests.length +
    draftQuests.length +
    completedQuests.length;

  const hasKnownApplicantsCount = createdQuests.some((q) => q.applicants_count != null);
  const totalApplications = hasKnownApplicantsCount
    ? createdQuests.reduce((sum, q) => sum + (q.applicants_count ?? 0), 0)
    : null;

  const unavailableState = isLoading || hasError;

  return {
    hasAnyQuests: !isLoading && !hasError && realTotal > 0,
    hasLoadedData: !isLoading && !hasError,
    createdQuests,
    activeQuests,
    draftQuests,
    completedQuests,
    recentApplications: [],
    stats: {
      activeCount: unavailableState ? null : activeQuests.length,
      createdCount: unavailableState ? null : createdQuests.length,
      // Live GET /v1/client/task-management/quests/active excludes drafts;
      // expose count only if a real draft item was returned.
      draftsCount: unavailableState
        ? null
        : draftQuests.length > 0
          ? draftQuests.length
          : null,
      completedCount: unavailableState ? null : completedQuests.length,
      totalApplications: unavailableState ? null : totalApplications,
      allCount: unavailableState ? null : realTotal,
    },
  };
}

/**
 * Summarizes real milestone records returned by `GET /v1/quests/{id}`.
 */
export function summarizeQuestMilestones(milestones = []) {
  const list = (Array.isArray(milestones) ? milestones : [])
    .slice()
    .sort((a, b) => (Number(a?.order_index) || 0) - (Number(b?.order_index) || 0));

  let completed = 0;
  let inProgress = 0;
  let pending = 0;

  const items = list.map((m, idx) => {
    const rawStatus = String(m?.status || "pending").toLowerCase();
    let bucket = "pending";
    if (COMPLETED_MILESTONE_STATUSES.has(rawStatus)) {
      completed += 1;
      bucket = "completed";
    } else if (ACTIVE_MILESTONE_STATUSES.has(rawStatus)) {
      inProgress += 1;
      bucket = "in_progress";
    } else {
      pending += 1;
    }

    return {
      id: m?.id || `milestone-${idx}`,
      title: m?.title || `Milestone ${idx + 1}`,
      amount: m?.amount != null && !Number.isNaN(Number(m.amount)) ? Number(m.amount) : null,
      dueDays: m?.due_days != null ? Number(m.due_days) : null,
      orderIndex: m?.order_index != null ? Number(m.order_index) : idx,
      status: rawStatus,
      statusLabel: rawStatus.replace(/_/g, " "),
      bucket,
    };
  });

  const total = items.length;
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    inProgress,
    pending,
    completionPercent,
    items,
  };
}

function getActivityTone(actionType = "") {
  const key = String(actionType).toLowerCase();
  if (
    key.includes("complet") ||
    key.includes("approv") ||
    key.includes("releas") ||
    key.includes("accept") ||
    key.includes("publish")
  ) {
    return "success";
  }
  if (
    key.includes("start") ||
    key.includes("fund") ||
    key.includes("submit") ||
    key.includes("creat") ||
    key.includes("progress")
  ) {
    return "progress";
  }
  return "default";
}

/**
 * Normalizes `GET /v1/client/task-management/quests/{quest_id}/activities` responses.
 */
export function normalizeQuestActivities(response = {}) {
  const rawList = Array.isArray(response?.activities)
    ? response.activities
    : Array.isArray(response?.data?.activities)
      ? response.data.activities
      : Array.isArray(response)
        ? response
        : [];

  return rawList.map((act, idx) => {
    const createdAt = act?.created_at || null;
    const parsedDate = createdAt ? new Date(createdAt) : null;
    const timeLabel =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })
        : "";

    return {
      id: act?.id || `activity-${idx}`,
      title: act?.title || act?.description || "Quest update",
      description: act?.description && act.description !== act?.title ? act.description : "",
      actionType: act?.action_type || "",
      tone: getActivityTone(act?.action_type),
      timeLabel,
    };
  });
}

/**
 * Extracts a single quest detail object from `GET /v1/quests/{id}` responses.
 */
export function extractQuestDetail(response) {
  if (!response || typeof response !== "object") return null;
  if (response.quest && typeof response.quest === "object") return response.quest;
  if (response.data && typeof response.data === "object" && !Array.isArray(response.data)) {
    return response.data;
  }
  return response;
}

/**
 * Normalizes `skills` returned by `GET /v1/quests/{id}` (`QuestDetailSkill[]`)
 * into the `UpdateQuestBody.skills` shape required by `PATCH /v1/quests/{id}`.
 */
export function normalizeDraftSkills(
  skills,
  fallbackCategory = "",
  fallbackComplexity = "intermediate"
) {
  const defaultProf = fallbackComplexity === "beginner" ? "beginner" : "intermediate";
  const mapped = (Array.isArray(skills) ? skills : [])
    .map((sk) => {
      if (typeof sk === "string") {
        const name = sk.trim();
        return name ? { name, proficiency_level: defaultProf, is_core: true } : null;
      }
      const name = String(sk?.name || "").trim();
      if (!name) return null;
      return {
        name,
        proficiency_level: String(sk?.proficiency_level || defaultProf),
        is_core: typeof sk?.is_core === "boolean" ? sk.is_core : true,
      };
    })
    .filter(Boolean);

  if (mapped.length > 0) return mapped;
  const fallbackName = String(fallbackCategory || "").trim();
  return fallbackName
    ? [{ name: fallbackName, proficiency_level: defaultProf, is_core: true }]
    : [];
}

