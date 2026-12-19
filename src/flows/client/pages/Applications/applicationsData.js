// Temporary development-only mock data and API normalization helpers for Client Quest Applications.
// Automatically disabled in production builds (`import.meta.env.DEV === false`) and safe under Node ESM.

export const USE_MOCK_APPLICATIONS_DATA = Boolean(import.meta.env?.DEV);

export const ROWS_PER_PAGE_OPTIONS = [5, 10, 25];

const AVATAR_PALETTES = [
  { bg: "#E0E7FF", color: "#3730A3" },
  { bg: "#FCE7F3", color: "#9D174D" },
  { bg: "#DCFCE7", color: "#166534" },
  { bg: "#FEF3C7", color: "#92400E" },
  { bg: "#EDE9FE", color: "#5B21B6" },
];

export function extractQuestsList(res) {
  if (Array.isArray(res?.quests)) return res.quests;
  if (Array.isArray(res?.active_quests)) return res.active_quests;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data?.quests)) return res.data.quests;
  if (Array.isArray(res?.data?.active_quests)) return res.data.active_quests;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

export function extractApplicationsList(res) {
  if (Array.isArray(res?.applications)) return res.applications;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data?.applications)) return res.data.applications;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function pickAvatarPalette(seedStr = "", index = 0) {
  let hash = index;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function formatRelativeDate(dateInput, prefix = "", referenceNowMs = Date.now()) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);

  const diffMs = referenceNowMs - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  let rel;
  if (diffMs < 0) {
    rel = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return prefix ? `${prefix} ${rel}` : rel;
  }
  if (diffMins < 60) {
    rel = diffMins <= 1 ? "just now" : `${diffMins} mins ago`;
  } else if (diffHours < 24) {
    rel = diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`;
  } else if (diffDays < 30) {
    rel = diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;
  } else {
    rel = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  return prefix ? `${prefix} ${rel}` : rel;
}

export function formatBudgetInr(value) {
  if (value == null || value === "" || Number.isNaN(Number(value))) return "—";
  return `₹${Math.round(Number(value)).toLocaleString("en-IN")}`;
}

export function getAvailabilityVariant(availability = "") {
  const norm = String(availability).trim().toLowerCase();
  if (!norm || norm === "—") return "neutral";
  if (norm.includes("now") || norm.includes("immediate")) return "now";
  if (norm.includes("7")) return "soon";
  if (norm.includes("14") || norm.includes("month") || norm.includes("week")) return "later";
  return "soon";
}

export function getRankVariant(rank = "") {
  const norm = String(rank).trim().toLowerCase();
  if (norm.endsWith("s")) return "rank-s";
  if (norm.endsWith("a")) return "rank-a";
  if (norm.endsWith("b")) return "rank-b";
  return "rank-default";
}

export function normalizeApplicationRecord(app = {}, index = 0, referenceNowMs = Date.now()) {
  const id = app.id || app.application_id || app._id || `app-${index}`;
  const freelancerName =
    app.freelancer?.full_name ||
    app.freelancer?.name ||
    app.applicant?.full_name ||
    app.applicant?.name ||
    app.applicant_name ||
    app.freelancer_name ||
    app.user?.full_name ||
    app.user?.name ||
    app.name ||
    "Applicant";

  const palette = pickAvatarPalette(freelancerName, index);
  const avatarUrl =
    app.freelancer?.avatar_url ||
    app.freelancer?.avatar ||
    app.applicant?.avatar_url ||
    app.avatar_url ||
    app.avatar ||
    null;

  const rawSkills =
    app.relevant_skills || app.skills || app.freelancer?.skills || app.freelancer?.top_skills || [];
  const skills = Array.isArray(rawSkills)
    ? rawSkills
        .map((s) => (typeof s === "string" ? s : s?.name || s?.label || ""))
        .filter(Boolean)
    : typeof rawSkills === "string"
      ? rawSkills.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

  const expValue =
    app.experience ??
    app.experience_years ??
    app.freelancer?.experience_years ??
    app.freelancer?.experience;
  const experienceLabel =
    expValue == null || expValue === ""
      ? "—"
      : typeof expValue === "number"
        ? `${expValue} ${expValue === 1 ? "year" : "years"}`
        : String(expValue);

  const createdRaw = app.applied_at || app.created_at || null;
  const parsedCreatedMs = createdRaw ? new Date(createdRaw).getTime() : Number.NaN;
  const appliedTimestamp = Number.isNaN(parsedCreatedMs) ? 0 : parsedCreatedMs;

  const rawRank = app.freelancer_rank || app.rank || app.freelancer?.rank || null;
  const formattedRank = rawRank
    ? /^rank\s+/i.test(String(rawRank).trim())
      ? String(rawRank).trim()
      : `Rank ${String(rawRank).trim()}`
    : null;

  return {
    id,
    isMock: Boolean(app.isMock || String(id).startsWith("mock-")),
    freelancerName,
    initials: app.initials || getInitials(freelancerName),
    avatarUrl,
    avatarBg: app.avatarBg || palette.bg,
    avatarColor: app.avatarColor || palette.color,
    isVerified: Boolean(
      app.isVerified ?? app.freelancer?.is_verified ?? app.freelancer?.verified ?? app.is_verified
    ),
    rank: formattedRank,
    trustScore:
      app.trustScore ?? app.trust_score ?? app.freelancer?.trust_score ?? null,
    completedQuests:
      app.completedQuests ?? app.completed_quests ?? app.freelancer?.completed_quests ?? null,
    appliedLabel:
      app.appliedLabel ||
      (createdRaw ? formatRelativeDate(createdRaw, "", referenceNowMs) : "Recently"),
    appliedTimestamp,
    availability: app.availability || app.freelancer?.availability || "—",
    skills,
    experience: experienceLabel,
    status: String(app.status || "submitted").toLowerCase(),
    coverLetter: app.cover_letter || app.coverLetter || "",
    proposedBudget:
      app.proposed_budget_inr ??
      app.proposed_budget ??
      app.proposed_rate ??
      app.bid_amount ??
      app.proposedBudget ??
      null,
    estimatedDuration: app.estimated_duration || app.estimatedDuration || "",
  };
}

export function normalizeQuestWithApplications(
  questRaw = {},
  applicationsRaw = [],
  { applicationsError = null, referenceNowMs = Date.now() } = {}
) {
  const id = questRaw.quest_id || questRaw.id || questRaw._id;
  const status = String(questRaw.status || "open").toLowerCase();
  const isMock = Boolean(questRaw.isMock || String(id || "").startsWith("mock-"));

  let dateLabel = questRaw.dateLabel || questRaw.postedLabel || "";
  if (!dateLabel) {
    if (status === "draft" && (questRaw.updated_at || questRaw.created_at)) {
      dateLabel = formatRelativeDate(
        questRaw.updated_at || questRaw.created_at,
        "Last edited",
        referenceNowMs
      );
    } else if (questRaw.created_at) {
      dateLabel = formatRelativeDate(questRaw.created_at, "Posted", referenceNowMs);
    } else if (questRaw.starts_on) {
      dateLabel = `Starts ${new Date(questRaw.starts_on).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`;
    }
  }

  const budgetInr =
    questRaw.budgetInr != null
      ? Number(questRaw.budgetInr)
      : questRaw.budget != null
        ? Number(questRaw.budget)
        : questRaw.budget_inr != null
          ? Number(questRaw.budget_inr)
          : questRaw.budget_minor != null
            ? Number(questRaw.budget_minor) / 100
            : null;

  const timelineDays = questRaw.days_left ?? questRaw.timeline_days ?? null;
  const timelineLabel =
    questRaw.timelineLabel ||
    (timelineDays != null
      ? Number(timelineDays) % 7 === 0 && Number(timelineDays) >= 7
        ? `${Number(timelineDays) / 7} ${Number(timelineDays) / 7 === 1 ? "week" : "weeks"}`
        : `${timelineDays} days`
      : "—");

  const normalizedApps = (Array.isArray(applicationsRaw) ? applicationsRaw : []).map((app, idx) =>
    normalizeApplicationRecord(app, idx, referenceNowMs)
  );

  return {
    id,
    isMock,
    title: questRaw.title || "Untitled Quest",
    category: questRaw.displayCategory || questRaw.category || "Quest",
    subCategory: questRaw.subCategory || questRaw.quest_type_label || "",
    dateLabel,
    status,
    budgetInr,
    timelineLabel,
    applications: normalizedApps,
    applicationsError,
  };
}

export function buildQuestApplicationGroups(
  rawQuests = [],
  appSettledResults = [],
  referenceNowMs = Date.now()
) {
  return (Array.isArray(rawQuests) ? rawQuests : []).map((q, idx) => {
    const result = appSettledResults[idx];
    if (result?.status === "rejected") {
      return normalizeQuestWithApplications(q, [], {
        applicationsError: result.reason?.message || "Failed to load applications for this quest.",
        referenceNowMs,
      });
    }
    const appsRaw =
      result?.status === "fulfilled" ? extractApplicationsList(result.value) : [];
    return normalizeQuestWithApplications(q, appsRaw, { referenceNowMs });
  });
}

export function filterAndSortApplications(applications = [], searchQuery = "", sortDir = "desc") {
  const normalizedQuery = String(searchQuery || "").trim().toLowerCase();
  const list = Array.isArray(applications) ? applications : [];

  const filtered = normalizedQuery
    ? list.filter((app) => {
        const haystack = [
          app.freelancerName,
          app.rank,
          app.availability,
          app.experience,
          app.status,
          app.coverLetter,
          ...(Array.isArray(app.skills) ? app.skills : []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : list;

  return [...filtered].sort((a, b) =>
    sortDir === "asc"
      ? (a.appliedTimestamp || 0) - (b.appliedTimestamp || 0)
      : (b.appliedTimestamp || 0) - (a.appliedTimestamp || 0)
  );
}

export function paginateApplications(applications = [], requestedPage = 1, rowsPerPage = 5) {
  const list = Array.isArray(applications) ? applications : [];
  const safeRowsPerPage = Math.max(1, Number(rowsPerPage) || 5);
  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeRowsPerPage));
  const currentPage = Math.min(Math.max(1, Number(requestedPage) || 1), totalPages);
  const startIndex = (currentPage - 1) * safeRowsPerPage;
  const endIndex = Math.min(startIndex + safeRowsPerPage, totalItems);
  const items = list.slice(startIndex, endIndex);

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    rowsPerPage: safeRowsPerPage,
  };
}

const nowMs = Date.now();

export const MOCK_CLIENT_APPLICATIONS_QUESTS = [
  {
    id: "mock-quest-created-1",
    isMock: true,
    title: "UI/UX Design for Mobile App",
    category: "UI/UX Design",
    subCategory: "Mobile App",
    dateLabel: "Posted 3 days ago",
    status: "open",
    budgetInr: 25000,
    timelineLabel: "4 weeks",
    applicationsError: null,
    applications: [
      {
        id: "mock-app-1",
        isMock: true,
        freelancerName: "Riya Sharma",
        initials: "RS",
        avatarBg: "#E0E7FF",
        avatarColor: "#3730A3",
        isVerified: true,
        rank: "Rank S",
        trustScore: 98,
        completedQuests: 24,
        appliedLabel: "2 hours ago",
        appliedTimestamp: nowMs - 2 * 3600000,
        availability: "Available now",
        skills: ["Figma", "UI Design", "UX Research", "Wireframing", "Prototyping"],
        experience: "3 years",
        status: "submitted",
        proposedBudget: 24000,
        estimatedDuration: "4 weeks",
        coverLetter:
          "I have led end-to-end mobile product redesigns across fintech and SaaS apps, including interactive Figma component libraries and moderated usability testing.",
      },
      {
        id: "mock-app-2",
        isMock: true,
        freelancerName: "Karan Mehta",
        initials: "KM",
        avatarBg: "#FCE7F3",
        avatarColor: "#9D174D",
        isVerified: true,
        rank: "Rank A",
        trustScore: 95,
        completedQuests: 18,
        appliedLabel: "5 hours ago",
        appliedTimestamp: nowMs - 5 * 3600000,
        availability: "Within 7 days",
        skills: ["UI Design", "Prototyping", "Design Systems"],
        experience: "5 years",
        status: "submitted",
        proposedBudget: 25000,
        estimatedDuration: "4 weeks",
        coverLetter:
          "5+ years crafting iOS and Android design systems with developer-ready Figma tokens and micro-interaction specs.",
      },
      {
        id: "mock-app-3",
        isMock: true,
        freelancerName: "Sneha Patil",
        initials: "SP",
        avatarBg: "#DCFCE7",
        avatarColor: "#166534",
        isVerified: true,
        rank: "Rank A",
        trustScore: 92,
        completedQuests: 12,
        appliedLabel: "1 day ago",
        appliedTimestamp: nowMs - 24 * 3600000,
        availability: "Within 7 days",
        skills: ["Figma", "UX Research", "Wireframing", "User Flows"],
        experience: "4 years",
        status: "submitted",
        proposedBudget: 23500,
        estimatedDuration: "3.5 weeks",
        coverLetter:
          "Specialized in user discovery interviews, information architecture, and rapid clickable prototypes validated with target users.",
      },
      {
        id: "mock-app-4",
        isMock: true,
        freelancerName: "Aditya Verma",
        initials: "AV",
        avatarBg: "#FEF3C7",
        avatarColor: "#92400E",
        isVerified: true,
        rank: "Rank B",
        trustScore: 88,
        completedQuests: 9,
        appliedLabel: "1 day ago",
        appliedTimestamp: nowMs - 28 * 3600000,
        availability: "Within 14 days",
        skills: ["UI Design", "Prototyping", "Interaction Design"],
        experience: "3 years",
        status: "submitted",
        proposedBudget: 22000,
        estimatedDuration: "4 weeks",
        coverLetter:
          "Focused on clean visual hierarchy, accessible contrast ratios, and smooth mobile onboarding flows.",
      },
      {
        id: "mock-app-5",
        isMock: true,
        freelancerName: "Neha Kulkarni",
        initials: "NK",
        avatarBg: "#EDE9FE",
        avatarColor: "#5B21B6",
        isVerified: true,
        rank: "Rank B",
        trustScore: 90,
        completedQuests: 11,
        appliedLabel: "2 days ago",
        appliedTimestamp: nowMs - 48 * 3600000,
        availability: "Available now",
        skills: ["Figma", "Design Systems", "UX Research"],
        experience: "4 years",
        status: "submitted",
        proposedBudget: 25000,
        estimatedDuration: "4 weeks",
        coverLetter:
          "Available immediately to start Sprint 1 wireframes and collaborate closely with your engineering handoff.",
      },
    ],
  },
  {
    id: "mock-quest-draft-1",
    isMock: true,
    title: "Website Redesign for E-commerce Brand",
    category: "UI/UX Design",
    subCategory: "Website",
    dateLabel: "Last edited 2 days ago",
    status: "draft",
    budgetInr: 40000,
    timelineLabel: "6 weeks",
    applicationsError: null,
    applications: [],
  },
];
