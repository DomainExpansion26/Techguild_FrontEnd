import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";

const STORAGE_PREFIX = "techguild_notifications";

export const IS_NOTIFICATIONS_API_ENABLED =
  import.meta.env.VITE_ENABLE_NOTIFICATIONS_API !== "false";

const TYPE_FILTERS_BY_ROLE = {
  individual: [
    { id: "quest", label: "Quest Board", icon: "Files" },
    { id: "task", label: "Task Management", icon: "ClipboardList" },
    { id: "messages", label: "Messages", icon: "MessageSquareMore" },
    { id: "party", label: "Party Formation", icon: "Users" },
    { id: "finance", label: "Finance", icon: "CreditCard" },
    { id: "verification", label: "Verification", icon: "BadgeCheck" },
    { id: "rank", label: "Rank Progression", icon: "Star" },
    { id: "guild", label: "Guild Hall", icon: "Building2" },
    { id: "support", label: "Help & Support", icon: "CircleQuestionMark" },
  ],
  client: [
    { id: "quest", label: "Quest Board", icon: "Files" },
    { id: "task", label: "Task Management", icon: "ClipboardList" },
    { id: "messages", label: "Messages", icon: "MessageSquareMore" },
    { id: "party", label: "Party Formation", icon: "Users" },
    { id: "finance", label: "Finance", icon: "CreditCard" },
    { id: "verification", label: "Verification", icon: "BadgeCheck" },
    { id: "rank", label: "Analytics", icon: "BarChart3" },
    { id: "guild", label: "Guild Hall", icon: "Building2" },
    { id: "support", label: "Help & Support", icon: "CircleQuestionMark" },
  ],
  agency: [
    { id: "quest", label: "Projects", icon: "Files" },
    { id: "task", label: "Clients", icon: "Building2" },
    { id: "messages", label: "Messages", icon: "MessageSquareMore" },
    { id: "party", label: "Team Management", icon: "Users" },
    { id: "finance", label: "Payments", icon: "CreditCard" },
    { id: "verification", label: "Verification", icon: "BadgeCheck" },
    { id: "rank", label: "Reports", icon: "BarChart3" },
    { id: "support", label: "Help & Support", icon: "CircleQuestionMark" },
  ],
  admin: [
    { id: "quest", label: "Projects", icon: "Files" },
    { id: "messages", label: "Users", icon: "Users" },
    { id: "finance", label: "Payments", icon: "CreditCard" },
    { id: "verification", label: "Verification", icon: "BadgeCheck" },
    { id: "rank", label: "Analytics", icon: "BarChart3" },
    { id: "support", label: "Reports", icon: "CircleQuestionMark" },
  ],
};

// TODO(API): fallback role datasets used until backend /v1/notifications is implemented
const DEFAULT_NOTIFICATIONS_BY_ROLE = {
  individual: [
    {
      id: 1,
      group: "today",
      type: "quest",
      tone: "green",
      icon: "Check",
      title: "Your application has been accepted!",
      description:
        "Your application for UI/UX Design for Mobile App has been accepted by Futura AI.",
      time: "5 minutes ago",
      source: "Quest Board",
      read: false,
      actions: [{ label: "View Application", to: "/my-applications" }],
    },
    {
      id: 2,
      group: "today",
      type: "messages",
      tone: "blue",
      icon: "MessageSquareMore",
      title: "New message from Priya Sharma",
      description: "Hey! I've shared the updated project details. Please check.",
      time: "12 minutes ago",
      source: "Communication",
      read: false,
      actions: [{ label: "Reply", to: "/communication" }],
    },
    {
      id: 3,
      group: "today",
      type: "task",
      tone: "blue",
      icon: "FileText",
      title: "New task assigned",
      description: "You have been assigned a new task: Design Login Screens.",
      time: "1 hour ago",
      source: "Task Management",
      read: false,
      actions: [{ label: "View Task", to: "/individual/task-management" }],
    },
    {
      id: 4,
      group: "today",
      type: "party",
      tone: "blue",
      icon: "Users",
      title: "Party invitation received",
      description: "Rohan invited you to join Design Collective.",
      time: "2 hours ago",
      source: "Party Formation",
      read: false,
      actions: [
        { label: "Decline", dismiss: true },
        { label: "View", to: "/party-formation", primary: true },
      ],
    },
    {
      id: 5,
      group: "yesterday",
      type: "finance",
      tone: "blue",
      icon: "CreditCard",
      title: "Milestone payment released",
      description: "₹12,600 has been released for M2 - Prototype Screens.",
      time: "1 day ago",
      source: "Finance",
      read: false,
      actions: [{ label: "View Transaction", to: "/finance" }],
    },
    {
      id: 6,
      group: "yesterday",
      type: "verification",
      tone: "green",
      icon: "BadgeCheck",
      title: "Identity verification approved",
      description: "Your identity has been successfully verified.",
      time: "1 day ago",
      source: "Verification",
      read: false,
      actions: [{ label: "View Profile", to: "/profile" }],
    },
    {
      id: 7,
      group: "yesterday",
      type: "rank",
      tone: "blue",
      icon: "Star",
      title: "You earned 20 Trust Points!",
      description: "You've earned 20 TP for completing a milestone.",
      time: "1 day ago",
      source: "Rank Progression",
      read: false,
      actions: [{ label: "View Rank Progress", to: "/reputation-rank" }],
    },
    {
      id: 8,
      group: "yesterday",
      type: "guild",
      tone: "purple",
      icon: "Users",
      title: "Someone commented on your post",
      description: "Neha commented on your post in Guild Hall.",
      time: "1 day ago",
      source: "Guild Hall",
      read: false,
      actions: [{ label: "View Post", to: "/guild-hall", primary: true }],
    },
    {
      id: 9,
      group: "week",
      type: "quest",
      tone: "blue",
      icon: "Files",
      title: "New application received",
      description: "You have received a new application for Website Redesign.",
      time: "2 days ago",
      source: "Quest Board",
      read: false,
      actions: [{ label: "View Applications", to: "/my-applications" }],
    },
    {
      id: 10,
      group: "week",
      type: "task",
      tone: "orange",
      icon: "Clock",
      title: "Task deadline approaching",
      description: "The deadline for Mobile App Wireframes is in 2 days.",
      time: "2 days ago",
      source: "Task Management",
      read: false,
      actions: [{ label: "View Task", to: "/individual/task-management" }],
    },
    {
      id: 11,
      group: "week",
      type: "rank",
      tone: "blue",
      icon: "TrendingUp",
      title: "Congratulations! You've been upgraded to Rank E!",
      description: "You've completed all the requirements for Rank E.",
      time: "3 days ago",
      source: "Rank Progression",
      read: false,
      actions: [{ label: "View Details", to: "/reputation-rank" }],
    },
    {
      id: 12,
      group: "week",
      type: "support",
      tone: "blue",
      icon: "LifeBuoy",
      title: "Support ticket updated",
      description: "Our team has replied to your support ticket #TG-4821.",
      time: "3 days ago",
      source: "Help & Support",
      read: false,
      actions: [{ label: "View Ticket", to: "/help-support", primary: true }],
    },
  ],
  client: [
    {
      id: "client-1",
      group: "today",
      type: "quest",
      tone: "blue",
      icon: "Files",
      title: "New application received",
      description:
        "PixelCraft Studio submitted a proposal for UI/UX Design for Mobile App.",
      time: "5 minutes ago",
      source: "Quest Board",
      read: false,
      actions: [{ label: "View Applications", to: "/client-applications" }],
    },
    {
      id: "client-2",
      group: "today",
      type: "messages",
      tone: "blue",
      icon: "MessageSquareMore",
      title: "New message from Priya Sharma",
      description: "Hey! I've uploaded the updated milestone deliverables for review.",
      time: "18 minutes ago",
      source: "Communication",
      read: false,
      actions: [{ label: "Reply", to: "/client-communication" }],
    },
    {
      id: "client-3",
      group: "today",
      type: "task",
      tone: "green",
      icon: "Check",
      title: "Milestone deliverable submitted",
      description: "M2 - Prototype Screens is ready for your approval.",
      time: "1 hour ago",
      source: "Task Management",
      read: false,
      actions: [{ label: "Review Work", to: "/client/taskmanagement", primary: true }],
    },
    {
      id: "client-4",
      group: "today",
      type: "party",
      tone: "blue",
      icon: "Users",
      title: "Party bid received on Quest",
      description: "Design Collective applied as a party to Website Redesign.",
      time: "2 hours ago",
      source: "Party Formation",
      read: false,
      actions: [{ label: "View Party", to: "/client-party-formation" }],
    },
    {
      id: "client-5",
      group: "yesterday",
      type: "finance",
      tone: "blue",
      icon: "CreditCard",
      title: "Escrow payment released",
      description: "₹12,600 has been released from escrow for M1 - Wireframes.",
      time: "1 day ago",
      source: "Finance",
      read: false,
      actions: [{ label: "View Transaction", to: "/client-finance" }],
    },
    {
      id: "client-6",
      group: "yesterday",
      type: "verification",
      tone: "green",
      icon: "BadgeCheck",
      title: "Business verification approved",
      description: "Your company verification has been approved.",
      time: "1 day ago",
      source: "Verification",
      read: false,
      actions: [{ label: "View Status", to: "/client-verification" }],
    },
    {
      id: "client-7",
      group: "yesterday",
      type: "guild",
      tone: "purple",
      icon: "Users",
      title: "Someone commented on your post",
      description: "Rohan replied to your discussion in Guild Hall.",
      time: "1 day ago",
      source: "Guild Hall",
      read: false,
      actions: [{ label: "View Post", to: "/client-guild-hall", primary: true }],
    },
    {
      id: "client-8",
      group: "week",
      type: "task",
      tone: "orange",
      icon: "Clock",
      title: "Milestone approval pending",
      description: "Mobile App Wireframes has been waiting for approval for 2 days.",
      time: "2 days ago",
      source: "Task Management",
      read: false,
      actions: [{ label: "Open Task Board", to: "/client/taskmanagement" }],
    },
    {
      id: "client-9",
      group: "week",
      type: "rank",
      tone: "blue",
      icon: "Star",
      title: "Trust Points updated",
      description: "You earned 15 Trust Points for timely milestone approval.",
      time: "3 days ago",
      source: "Analytics",
      read: false,
      actions: [{ label: "View Analytics", to: "/client-analytics" }],
    },
    {
      id: "client-10",
      group: "week",
      type: "support",
      tone: "blue",
      icon: "LifeBuoy",
      title: "Support ticket updated",
      description: "Our team has replied to your support ticket #TG-4821.",
      time: "3 days ago",
      source: "Help & Support",
      read: false,
      actions: [{ label: "View Ticket", to: "/client-help-support", primary: true }],
    },
  ],
  agency: [
    {
      id: "agency-1",
      group: "today",
      type: "quest",
      tone: "green",
      icon: "Check",
      title: "Client project proposal accepted!",
      description: "Futura AI accepted your agency proposal for Enterprise Web Portal.",
      time: "10 minutes ago",
      source: "Projects",
      read: false,
      actions: [{ label: "View Project", to: "/agency/projects", primary: true }],
    },
    {
      id: "agency-2",
      group: "today",
      type: "messages",
      tone: "blue",
      icon: "MessageSquareMore",
      title: "New message from Futura AI",
      description: "We reviewed the sprint plan. Please share the milestone schedule.",
      time: "25 minutes ago",
      source: "Clients",
      read: false,
      actions: [{ label: "View Clients", to: "/agency/clients" }],
    },
    {
      id: "agency-3",
      group: "today",
      type: "party",
      tone: "blue",
      icon: "Users",
      title: "Team member accepted invitation",
      description: "Ananya Verma joined your agency workspace.",
      time: "2 hours ago",
      source: "Team Management",
      read: false,
      actions: [{ label: "View Team", to: "/agency/team" }],
    },
    {
      id: "agency-4",
      group: "yesterday",
      type: "finance",
      tone: "blue",
      icon: "CreditCard",
      title: "Client milestone payment released",
      description: "₹45,000 has been released for M2 - Design System & Components.",
      time: "1 day ago",
      source: "Payments",
      read: false,
      actions: [{ label: "View Payments", to: "/agency/payments" }],
    },
    {
      id: "agency-5",
      group: "yesterday",
      type: "verification",
      tone: "green",
      icon: "BadgeCheck",
      title: "Agency verification approved",
      description: "Your agency KYC and business profile have been verified.",
      time: "1 day ago",
      source: "Verification",
      read: false,
      actions: [{ label: "View Profile", to: "/agency/settings/profile" }],
    },
    {
      id: "agency-6",
      group: "week",
      type: "task",
      tone: "orange",
      icon: "Clock",
      title: "Client project deadline approaching",
      description: "Phase 2 delivery for FinTech Dashboard is due in 2 days.",
      time: "2 days ago",
      source: "Projects",
      read: false,
      actions: [{ label: "View Projects", to: "/agency/projects" }],
    },
    {
      id: "agency-7",
      group: "week",
      type: "rank",
      tone: "blue",
      icon: "TrendingUp",
      title: "Monthly agency report ready",
      description: "Your monthly delivery and revenue report is available.",
      time: "3 days ago",
      source: "Reports",
      read: false,
      actions: [{ label: "View Reports", to: "/agency/reports" }],
    },
    {
      id: "agency-8",
      group: "week",
      type: "support",
      tone: "blue",
      icon: "LifeBuoy",
      title: "Support ticket updated",
      description: "Our team has replied to your agency support request #TG-5104.",
      time: "3 days ago",
      source: "Help & Support",
      read: false,
      actions: [{ label: "Open Dashboard", to: "/agency/dashboard", primary: true }],
    },
  ],
  admin: [
    {
      id: "admin-1",
      group: "today",
      type: "verification",
      tone: "orange",
      icon: "BadgeCheck",
      title: "New verification submissions awaiting review",
      description: "3 user verification requests are pending manual review.",
      time: "15 minutes ago",
      source: "Verification Queue",
      read: false,
      actions: [{ label: "View Users", to: "/admin/users", primary: true }],
    },
    {
      id: "admin-2",
      group: "yesterday",
      type: "finance",
      tone: "blue",
      icon: "CreditCard",
      title: "Escrow settlement batch completed",
      description: "Daily payout settlements processed successfully.",
      time: "1 day ago",
      source: "Payments",
      read: false,
      actions: [{ label: "View Payments", to: "/admin/payments" }],
    },
    {
      id: "admin-3",
      group: "week",
      type: "support",
      tone: "blue",
      icon: "LifeBuoy",
      title: "Weekly moderation summary",
      description: "New platform report generated for review.",
      time: "2 days ago",
      source: "Reports",
      read: false,
      actions: [{ label: "View Reports", to: "/admin/reports" }],
    },
  ],
};

// Avoid repeating 404/501 console noise within the same session if the backend
// notifications feed endpoint has not been deployed yet.
let isFeedEndpointUnavailable = false;
const inFlightFeedRequests = new Map();

export function resolveNotificationUserType({ role, user, pathname } = {}) {
  const rawRole = String(
    role ||
      user?.account_type ||
      user?.role ||
      (typeof localStorage !== "undefined" ? localStorage.getItem("techguild_role") : "") ||
      "",
  )
    .toLowerCase()
    .trim();

  if (rawRole === "admin") return "admin";
  if (rawRole === "agency" || rawRole === "agency_admin") return "agency";
  if (rawRole === "client" || rawRole === "client_admin" || rawRole === "client_member") return "client";
  if (rawRole === "individual" || rawRole === "freelancer") return "individual";

  if (pathname?.startsWith("/admin")) return "admin";
  if (pathname?.startsWith("/agency")) return "agency";
  if (pathname?.startsWith("/client") || pathname?.startsWith("/client-")) return "client";
  return "individual";
}

export function getTypeFiltersForRole(userType = "individual") {
  return TYPE_FILTERS_BY_ROLE[userType] || TYPE_FILTERS_BY_ROLE.individual;
}

export function getNotificationSettingsPath(userType = "individual") {
  if (userType === "admin") return "/admin/settings/notifications";
  if (userType === "agency") return "/agency/settings/notifications";
  if (userType === "client") return "/client-settings/notifications";
  return "/settings/notifications";
}

function getStoredUserKey() {
  try {
    const raw = localStorage.getItem("techguild_user");
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    const id = parsed?.id ?? parsed?._id ?? parsed?.user_id ?? parsed?.email;
    return id ? String(id).trim().toLowerCase() : "";
  } catch {
    return "";
  }
}

function getStorageKey(userType = "individual") {
  const userKey = getStoredUserKey();
  return userKey ? `${STORAGE_PREFIX}_${userType}_${userKey}` : `${STORAGE_PREFIX}_${userType}`;
}

function cloneDefaultNotifications(userType = "individual") {
  const list = DEFAULT_NOTIFICATIONS_BY_ROLE[userType] || DEFAULT_NOTIFICATIONS_BY_ROLE.individual;
  return list.map((item) => ({
    ...item,
    actions: Array.isArray(item.actions) ? item.actions.map((a) => ({ ...a })) : [],
  }));
}

function readStoredNotifications(userType = "individual") {
  try {
    const raw = localStorage.getItem(getStorageKey(userType));
    if (!raw) return cloneDefaultNotifications(userType);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : cloneDefaultNotifications(userType);
  } catch {
    return cloneDefaultNotifications(userType);
  }
}

function writeStoredNotifications(list, userType = "individual") {
  try {
    localStorage.setItem(getStorageKey(userType), JSON.stringify(list));
  } catch {
    // Ignore storage quota/availability errors
  }
}

function formatGroupFromDate(dateValue) {
  if (!dateValue) return "today";
  const created = new Date(dateValue);
  if (Number.isNaN(created.getTime())) return "today";
  const diffHours = (Date.now() - created.getTime()) / (1000 * 60 * 60);
  if (diffHours < 24) return "today";
  if (diffHours < 48) return "yesterday";
  return "week";
}

function formatRelativeTime(dateValue) {
  if (!dateValue) return "Just now";
  const created = new Date(dateValue);
  if (Number.isNaN(created.getTime())) return String(dateValue);
  const diffMinutes = Math.max(1, Math.floor((Date.now() - created.getTime()) / (1000 * 60)));
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? "" : "s"} ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

function inferTypeIconAndTone(type) {
  const key = String(type || "quest").toLowerCase();
  if (key === "messages" || key === "message") return { icon: "MessageSquareMore", tone: "blue" };
  if (key === "task") return { icon: "FileText", tone: "blue" };
  if (key === "party" || key === "team") return { icon: "Users", tone: "blue" };
  if (key === "finance" || key === "payment" || key === "payments") return { icon: "CreditCard", tone: "blue" };
  if (key === "verification") return { icon: "BadgeCheck", tone: "green" };
  if (key === "rank" || key === "analytics" || key === "reports") return { icon: "Star", tone: "blue" };
  if (key === "guild") return { icon: "Users", tone: "purple" };
  if (key === "support") return { icon: "LifeBuoy", tone: "blue" };
  return { icon: "Files", tone: "blue" };
}

function normalizeGroup(groupValue, dateValue) {
  if (!groupValue) return formatGroupFromDate(dateValue);
  const key = String(groupValue).toLowerCase().trim();
  if (key === "today") return "today";
  if (key === "yesterday") return "yesterday";
  return "week";
}

function normalizeServerNotification(item, index) {
  const type = String(item?.type || item?.category || "quest").toLowerCase();
  const defaults = inferTypeIconAndTone(type);
  const createdAt = item?.created_at || item?.createdAt || item?.timestamp;
  return {
    id: item?.id ?? `srv-${index}`,
    group: normalizeGroup(item?.group, createdAt),
    type,
    tone: item?.tone || defaults.tone,
    icon: item?.icon || defaults.icon,
    title: item?.title || "Notification",
    description: item?.description || item?.message || item?.body || "",
    time: item?.time || formatRelativeTime(createdAt),
    source: item?.source || item?.category_label || "TechGuild",
    read: Boolean(item?.read ?? item?.is_read),
    actions: Array.isArray(item?.actions)
      ? item.actions
      : item?.action_url || item?.link
        ? [{ label: item?.action_label || "View", to: item.action_url || item.link }]
        : [],
    created_at: createdAt || null,
  };
}

function isEndpointMissingError(error) {
  const status = error?.status || error?.response?.status;
  return status === 404 || status === 501 || status === 405;
}

function hasAuthToken() {
  try {
    const token = localStorage.getItem("techguild_token");
    return Boolean(token && token !== "mock-jwt-token");
  } catch {
    return false;
  }
}

const SETTINGS_STORAGE_PREFIX = "techguild_notification_settings";

const SECTION_API_KEY_MAP = {
  "Project & Work": "project_work",
  Messages: "messages",
  Payments: "payments",
  "Reviews & Trust": "reviews",
  Marketing: "marketing",
};

function getSettingsStorageKey(userType = "individual") {
  const userKey = getStoredUserKey();
  return userKey
    ? `${SETTINGS_STORAGE_PREFIX}_${userType}_${userKey}`
    : `${SETTINGS_STORAGE_PREFIX}_${userType}`;
}

function cloneSections(sections = []) {
  return sections.map((section) => ({
    ...section,
    items: Array.isArray(section.items) ? section.items.map((item) => ({ ...item })) : [],
  }));
}

function readStoredSettings(userType = "individual") {
  try {
    const raw = localStorage.getItem(getSettingsStorageKey(userType));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredSettings(sections, userType = "individual") {
  try {
    localStorage.setItem(getSettingsStorageKey(userType), JSON.stringify(sections));
  } catch {
    // Ignore storage quota/availability errors
  }
}

function applyServerSettingsToSections(sections, serverData) {
  if (!serverData || typeof serverData !== "object") return cloneSections(sections);
  return sections.map((section) => {
    const apiKey = section.apiKey || SECTION_API_KEY_MAP[section.title];
    const pref = apiKey ? serverData[apiKey] : null;
    if (!pref || typeof pref !== "object") {
      return {
        ...section,
        items: section.items.map((item) => ({ ...item })),
      };
    }
    return {
      ...section,
      items: section.items.map((item) => ({
        ...item,
        email: typeof pref.email === "boolean" ? pref.email : item.email,
        push: typeof pref.push === "boolean" ? pref.push : item.push,
      })),
    };
  });
}

function extractAggregatePreferences(sections = []) {
  const allItems = sections.flatMap((s) => s.items || []);
  return {
    email: allItems.some((item) => Boolean(item.email)),
    push: allItems.some((item) => Boolean(item.push)),
  };
}

let isSettingsEndpointUnavailable = false;

export const notificationsApi = {
  getCachedNotifications: (userType = "individual") =>
    readStoredNotifications(userType),

  fetchNotifications: async ({ userType, role, user, pathname } = {}) => {
    const resolvedType =
      userType || resolveNotificationUserType({ role, user, pathname });
    const cached = readStoredNotifications(resolvedType);

    if (!IS_NOTIFICATIONS_API_ENABLED || isFeedEndpointUnavailable || !hasAuthToken()) {
      return { userType: resolvedType, notifications: cached, source: "fallback" };
    }

    if (inFlightFeedRequests.has(resolvedType)) {
      return inFlightFeedRequests.get(resolvedType);
    }

    const requestPromise = (async () => {
      try {
        const res = await apiClient.get(ENDPOINTS.NOTIFICATIONS.BASE, {
          params: { account_type: resolvedType },
        });
        const rawList = Array.isArray(res)
          ? res
          : res?.notifications || res?.items || res?.data?.notifications || res?.data || [];

        if (Array.isArray(rawList)) {
          const normalized = rawList.map(normalizeServerNotification);
          writeStoredNotifications(normalized, resolvedType);
          return { userType: resolvedType, notifications: normalized, source: "api" };
        }

        return { userType: resolvedType, notifications: cached, source: "fallback" };
      } catch (error) {
        if (isEndpointMissingError(error)) {
          isFeedEndpointUnavailable = true;
        }
        return { userType: resolvedType, notifications: cached, source: "fallback" };
      } finally {
        inFlightFeedRequests.delete(resolvedType);
      }
    })();

    inFlightFeedRequests.set(resolvedType, requestPromise);
    return requestPromise;
  },

  markNotificationRead: async ({ userType = "individual", id, read = true }) => {
    const current = readStoredNotifications(userType);
    const updated = current.map((n) => (n.id === id ? { ...n, read } : n));
    writeStoredNotifications(updated, userType);

    if (!IS_NOTIFICATIONS_API_ENABLED || isFeedEndpointUnavailable || !hasAuthToken()) {
      return updated;
    }

    try {
      const endpoint = read
        ? ENDPOINTS.NOTIFICATIONS.MARK_READ(id)
        : ENDPOINTS.NOTIFICATIONS.MARK_UNREAD(id);
      await apiClient.patch(endpoint, { account_type: userType, read });
    } catch (error) {
      if (isEndpointMissingError(error)) {
        isFeedEndpointUnavailable = true;
      }
    }
    return updated;
  },

  markAllNotificationsRead: async ({ userType = "individual" } = {}) => {
    const current = readStoredNotifications(userType);
    const updated = current.map((n) => ({ ...n, read: true }));
    writeStoredNotifications(updated, userType);

    if (!IS_NOTIFICATIONS_API_ENABLED || isFeedEndpointUnavailable || !hasAuthToken()) {
      return updated;
    }

    try {
      await apiClient.patch(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ, {
        account_type: userType,
      });
    } catch (error) {
      if (isEndpointMissingError(error)) {
        isFeedEndpointUnavailable = true;
      }
    }
    return updated;
  },

  deleteNotification: async ({ userType = "individual", id }) => {
    const current = readStoredNotifications(userType);
    const updated = current.filter((n) => n.id !== id);
    writeStoredNotifications(updated, userType);

    if (!IS_NOTIFICATIONS_API_ENABLED || isFeedEndpointUnavailable || !hasAuthToken()) {
      return updated;
    }

    try {
      await apiClient.delete(ENDPOINTS.NOTIFICATIONS.DELETE(id), {
        params: { account_type: userType },
      });
    } catch (error) {
      if (isEndpointMissingError(error)) {
        isFeedEndpointUnavailable = true;
      }
    }
    return updated;
  },

  // Documented OpenAPI endpoints: GET / PATCH /v1/settings/notifications
  canFetchNotificationSettingsFromApi: (userType = "individual") =>
    !isSettingsEndpointUnavailable &&
    hasAuthToken() &&
    !readStoredSettings(userType),

  getCachedNotificationSettings: (userType = "individual", defaultSections = []) =>
    readStoredSettings(userType) || cloneSections(defaultSections),

  fetchNotificationSettings: async ({
    userType = "individual",
    defaultSections = [],
  } = {}) => {
    const stored = readStoredSettings(userType);
    if (stored) {
      return { userType, sections: stored, source: "local" };
    }

    const baseline = cloneSections(defaultSections);
    if (isSettingsEndpointUnavailable || !hasAuthToken()) {
      return { userType, sections: baseline, source: "fallback" };
    }

    try {
      const serverData = await apiClient.get(ENDPOINTS.SETTINGS.NOTIFICATIONS);
      const hydrated = applyServerSettingsToSections(defaultSections, serverData);
      writeStoredSettings(hydrated, userType);
      return { userType, sections: hydrated, source: "api" };
    } catch (error) {
      if (isEndpointMissingError(error)) {
        isSettingsEndpointUnavailable = true;
      }
      return { userType, sections: baseline, source: "fallback" };
    }
  },

  updateNotificationSettings: async ({
    userType = "individual",
    sections = [],
    preferences,
  } = {}) => {
    writeStoredSettings(sections, userType);

    if (isSettingsEndpointUnavailable || !hasAuthToken()) {
      return sections;
    }

    // OpenAPI UpdateNotificationsRequest (additionalProperties: false):
    // { preferences: { email: boolean, push: boolean } }
    const payloadPreferences = preferences || extractAggregatePreferences(sections);

    try {
      await apiClient.patch(ENDPOINTS.SETTINGS.NOTIFICATIONS, {
        preferences: {
          email: Boolean(payloadPreferences.email),
          push: Boolean(payloadPreferences.push),
        },
      });
    } catch (error) {
      if (isEndpointMissingError(error)) {
        isSettingsEndpointUnavailable = true;
      }
    }
    return sections;
  },

  getSettings: () => apiClient.get(ENDPOINTS.SETTINGS.NOTIFICATIONS),
  updateSettings: (preferences) =>
    apiClient.patch(ENDPOINTS.SETTINGS.NOTIFICATIONS, { preferences }),
};

export default notificationsApi;
