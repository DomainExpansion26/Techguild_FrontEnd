// [TechGuild Update: 14-10-2026] Party Lead dashboard — static UI configuration (no mock party data).

export const QUICK_ACTIONS = [
  { key: "chat", label: "Open Party Chat", icon: "MessageSquareMore", tone: "blue" },
  { key: "quests", label: "Browse Quests", icon: "Bookmark", tone: "purple" },
  { key: "leaderboard", label: "View Leaderboard", icon: "Trophy", tone: "amber" },
  { key: "leave", label: "Leave Party", icon: "LogOut", tone: "red" },
  { key: "delete", label: "Delete Party", icon: "Trash2", tone: "red" },
];

export const LEAD_TIPS = [
  "Share your party link or invite collaborators directly using their User UUID.",
  "You can remove a member or update party skills from Party Management.",
  "Aim for at least 5 confirmed members to build a balanced squad.",
  "Invites expire in 7 days if not accepted.",
];
