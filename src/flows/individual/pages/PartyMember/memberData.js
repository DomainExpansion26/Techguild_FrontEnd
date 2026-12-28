// [TechGuild Update: 23-10-2026] Party Management — member-state UI config (no mock data).

export const ACTIVITY_ICONS = {
  joined: { icon: "CircleCheck", bg: "#dcfce7", fg: "#16a34a" },
  progress: { icon: "TrendingUp", bg: "#eaf2ff", fg: "#075bff" },
  chat: { icon: "MessageSquareMore", bg: "#f4e8ff", fg: "#8028df" },
  quest: { icon: "Bell", bg: "#fff2d1", fg: "#b96b00" },
  review: { icon: "Star", bg: "#fff2d1", fg: "#ef8c00" },
};

export const MEMBER_QUICK_ACTIONS = [
  { key: "chat", label: "Open Party Chat", icon: "MessageSquareMore", color: "#075bff" },
  { key: "quests", label: "Browse Quests", icon: "Bookmark", color: "#8028df" },
  { key: "leaderboard", label: "View Leaderboard", icon: "Trophy", color: "#d97706" },
  { key: "leave", label: "Leave Party", icon: "LogOut", color: "#dc2626" },
];
