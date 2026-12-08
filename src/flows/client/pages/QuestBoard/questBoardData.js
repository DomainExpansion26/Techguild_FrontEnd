// Development-only mock data for Client Quest Board sections lacking backend list endpoints
// (Created Quests, Drafts, Recent Applications). Automatically disabled in production builds.
export const USE_MOCK_QUEST_BOARD_DATA = import.meta.env.DEV;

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

export const MOCK_CLIENT_QUEST_BOARD_DATA = {
  createdQuests: [
    {
      id: "mock-quest-created-1",
      isMock: true,
      title: "UI/UX Design for Mobile App",
      category: "UI/UX Design",
      subCategory: "Mobile App",
      status: "open",
      statusLabel: "Open for Applications",
      postedLabel: "Posted 3 days ago",
      description:
        "Looking for an experienced UI/UX designer to design a modern and user-friendly mobile app for our platform. The app should include...",
      budget_inr: 25000,
      timeline_days: 28,
      timelineLabel: "4 weeks",
      complexity: "intermediate",
      quest_type: "standard",
      applicants_count: 5,
      applicantAvatars: [
        { initials: "RS", bg: "#E0E7FF", color: "#3730A3" },
        { initials: "KM", bg: "#FCE7F3", color: "#9D174D" },
        { initials: "SP", bg: "#DCFCE7", color: "#166534" },
        { initials: "AV", bg: "#FEF3C7", color: "#92400E" },
      ],
      extraApplicantsCount: 2,
    },
  ],
  draftQuests: [
    {
      id: "mock-quest-draft-1",
      isMock: true,
      title: "Website Redesign for E-commerce Brand",
      category: "Full-Stack Web Development",
      displayCategory: "UI/UX Design",
      subCategory: "Website",
      status: "draft",
      statusLabel: "Draft",
      postedLabel: "Last edited 2 days ago",
      description:
        "Redesign the main website with a modern look and improved user experience. Focus on better navigation, clean layout, and...",
      budget_inr: 50000,
      timeline_days: 30,
      timelineLabel: "1 month",
      complexity: "intermediate",
      quest_type: "standard",
      applicants_count: 0,
    },
  ],
  recentApplications: [
    {
      id: "app-1",
      questId: "mock-quest-created-1",
      name: "Riya Sharma",
      initials: "RS",
      avatarBg: "#E0E7FF",
      avatarColor: "#3730A3",
      timeAgo: "2 hours ago",
    },
    {
      id: "app-2",
      questId: "mock-quest-created-1",
      name: "Karan Mehta",
      initials: "KM",
      avatarBg: "#FCE7F3",
      avatarColor: "#9D174D",
      timeAgo: "5 hours ago",
    },
    {
      id: "app-3",
      questId: "mock-quest-created-1",
      name: "Sneha Patil",
      initials: "SP",
      avatarBg: "#DCFCE7",
      avatarColor: "#166534",
      timeAgo: "1 day ago",
    },
    {
      id: "app-4",
      questId: "mock-quest-created-1",
      name: "Aditya Verma",
      initials: "AV",
      avatarBg: "#FEF3C7",
      avatarColor: "#92400E",
      timeAgo: "1 day ago",
    },
    {
      id: "app-5",
      questId: "mock-quest-created-1",
      name: "Neha Kulkarni",
      initials: "NK",
      avatarBg: "#EDE9FE",
      avatarColor: "#5B21B6",
      timeAgo: "2 days ago",
    },
  ],
};

/**
 * Maps real API quest data (`GET /v1/client/task-management/quests/active` or future
 * client quest endpoints) into dashboard buckets without mixing mock data into real arrays.
 * `hasAnyQuests` counts only real (non-mock) quests across created, active, draft, and
 * completed statuses so first-time clients still see the onboarding screen.
 */
export function buildClientQuestBoardState(apiQuests = [], useMock = USE_MOCK_QUEST_BOARD_DATA) {
  const realCreated = [];
  const activeQuests = [];
  const realDrafts = [];
  const completedQuests = [];

  (Array.isArray(apiQuests) ? apiQuests : []).forEach((q) => {
    const id = q.quest_id || q.id;
    const statusKey = String(q.status || "").toLowerCase();
    const normalized = {
      id,
      isMock: false,
      title: q.title || "Untitled Quest",
      category: q.category || "Quest",
      subCategory: "",
      status: statusKey,
      statusLabel: statusKey ? statusKey.replace(/_/g, " ") : "Active",
      postedLabel: q.starts_on
        ? `Starts ${new Date(q.starts_on).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}`
        : q.created_at
          ? `Posted ${new Date(q.created_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}`
          : "",
      description: q.description || "",
      budget_inr: q.budget != null ? Number(q.budget) : q.budget_inr != null ? Number(q.budget_inr) : null,
      timeline_days: q.days_left ?? q.timeline_days ?? null,
      timelineLabel: q.days_left != null ? `${q.days_left} days left` : q.timeline_days != null ? `${q.timeline_days} days` : "—",
      applicants_count: q.applicants_count ?? 0,
      assignee_name: q.assignee_name || "",
    };

    if (statusKey === "completed") {
      completedQuests.push(normalized);
    } else if (statusKey === "draft") {
      realDrafts.push(normalized);
    } else if (statusKey === "open" || statusKey === "published") {
      realCreated.push(normalized);
    } else if (statusKey !== "cancelled" && statusKey !== "closed") {
      activeQuests.push(normalized);
    }
  });

  const createdQuests =
    realCreated.length > 0 ? realCreated : useMock ? MOCK_CLIENT_QUEST_BOARD_DATA.createdQuests : [];
  const draftQuests =
    realDrafts.length > 0 ? realDrafts : useMock ? MOCK_CLIENT_QUEST_BOARD_DATA.draftQuests : [];
  const recentApplications = useMock ? MOCK_CLIENT_QUEST_BOARD_DATA.recentApplications : [];

  const countReal = (arr) => arr.filter((item) => !item?.isMock).length;
  const realTotal =
    countReal(createdQuests) +
    countReal(activeQuests) +
    countReal(draftQuests) +
    countReal(completedQuests);
  const totalDisplayedQuests =
    createdQuests.length + activeQuests.length + draftQuests.length + completedQuests.length;
  const totalApplications = createdQuests.reduce(
    (sum, q) => sum + (Number(q.applicants_count) || 0),
    0
  );

  return {
    hasAnyQuests: realTotal > 0,
    createdQuests,
    activeQuests,
    draftQuests,
    completedQuests,
    recentApplications,
    stats: {
      activeCount: activeQuests.length,
      createdCount: createdQuests.length,
      draftsCount: draftQuests.length,
      completedCount: completedQuests.length,
      totalApplications,
      allCount: totalDisplayedQuests,
    },
  };
}
