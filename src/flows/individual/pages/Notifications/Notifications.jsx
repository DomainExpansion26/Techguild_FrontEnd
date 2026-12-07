import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout, Cards, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import "./Notifications.css";

// using dummy data (according to Figma design) till the backend is ready — search TODO(API) to swap these out

/* ==========================================================================
   Static config
   ========================================================================== */

// Notification categories used by the "Filter by Type" panel.
// `icon` values must exist in src/Components/icons/index.js.
const TYPE_FILTERS = [
  { id: "quest", label: "Quest Board", icon: "Files" },
  { id: "task", label: "Task Management", icon: "ClipboardList" },
  { id: "messages", label: "Messages", icon: "MessageSquareMore" },
  { id: "party", label: "Party Formation", icon: "Users" },
  { id: "finance", label: "Finance", icon: "CreditCard" },
  { id: "verification", label: "Verification", icon: "BadgeCheck" },
  { id: "rank", label: "Rank Progression", icon: "Star" },
  { id: "guild", label: "Guild Hall", icon: "Building2" },
  { id: "support", label: "Help & Support", icon: "CircleQuestionMark" },
];

const GROUPS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This Week" },
];

const TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "messages", label: "Messages" },
  { id: "support", label: "Support" },
];

// TODO(API): dummy data, swap with real API later (field names may differ)
const INITIAL_NOTIFICATIONS = [
  {
    id: 1,
    group: "today",
    type: "quest",
    tone: "green",
    icon: "Check",
    title: "Your application has been accepted!",
    description: "Your application for UI/UX Design for Mobile App has been accepted by Futura AI.",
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
];

// TODO(API): hardcoded for now, calculate from created_at once API is there
const THIS_MONTH_PLACEHOLDER = 3;

/* ==========================================================================
   Component
   ========================================================================== */

export default function Notifications() {
  const navigate = useNavigate();

  // TODO(API): start empty and fetch in useEffect, add loading/error too
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedTypes, setSelectedTypes] = useState([]); // empty = "All Notifications"
  const [openMenuId, setOpenMenuId] = useState(null);

  /* ---------- Derived data ---------- */

  const counts = useMemo(
    () => ({
      all: notifications.length,
      unread: notifications.filter((n) => !n.read).length,
      messages: notifications.filter((n) => n.type === "messages").length,
      support: notifications.filter((n) => n.type === "support").length,
    }),
    [notifications],
  );

  const overview = useMemo(
    () => [
      { id: "total", value: counts.all, label: "Total", tone: "blue" },
      { id: "unread", value: counts.unread, label: "Unread", tone: "red" },
      {
        id: "week",
        value: notifications.filter((n) => n.group !== "today").length,
        label: "This Week",
        tone: "sky",
      },
      {
        id: "month",
        value: THIS_MONTH_PLACEHOLDER,
        label: "This Month",
        tone: "green",
      },
    ],
    [counts, notifications],
  );

  const visibleNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        if (activeTab === "unread" && n.read) return false;
        if (activeTab === "messages" && n.type !== "messages") return false;
        if (activeTab === "support" && n.type !== "support") return false;
        if (selectedTypes.length > 0 && !selectedTypes.includes(n.type))
          return false;
        return true;
      }),
    [notifications, activeTab, selectedTypes],
  );

  const groupedNotifications = useMemo(
    () =>
      GROUPS.map((group) => ({
        ...group,
        items: visibleNotifications.filter((n) => n.group === group.id),
      })).filter((group) => group.items.length > 0),
    [visibleNotifications],
  );

  /* ---------- Handlers ---------- */

  // TODO(API): hit mark-all-read endpoint here
  const markAllRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  // TODO(API): hit mark read/unread endpoint here
  const toggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)),
    );
    setOpenMenuId(null);
  };

  // TODO(API): hit delete endpoint here
  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setOpenMenuId(null);
  };

  // TODO(API): mark read + decline-invite call needed here, navigate works only if route is added in AppRoutes
  const handleAction = (notification, action) => {
    if (action.dismiss) {
      removeNotification(notification.id);
      return;
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)),
    );
    if (action.to) navigate(action.to);
  };

  const toggleType = (typeId) =>
    setSelectedTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((id) => id !== typeId)
        : [...prev, typeId],
    );

  const closeMenu = () => setOpenMenuId(null);

  const handleMenuKeyDown = (e) => {
    if (e.key === "Escape") closeMenu();
  };

  /* ---------- Render ---------- */

  return (
    <DashboardLayout>
      <div className="tg-notifications-page">
        {/* Page header */}
        <header className="tg-notifications-header">
          <div>
            <h1 className="tg-notifications-title">Notifications</h1>
            <p className="tg-notifications-subtitle">
              Stay updated on your TechGuild activity. Never miss an important
              update.
            </p>
          </div>

          <div className="tg-notifications-header-actions">
            <SecondaryButton
              className="tg-notif-btn tg-notif-btn--lg"
              icon={<Icon name="Check" size={14} />}
              onClick={markAllRead}
              disabled={counts.unread === 0}
            >
              Mark all as read
            </SecondaryButton>
            <SecondaryButton
              className="tg-notif-btn tg-notif-btn--lg"
              icon={<Icon name="Settings" size={14} />}
              onClick={() => navigate("/settings/notifications")}
            >
              Notification Settings
            </SecondaryButton>
          </div>
        </header>

        {/* Tabs */}
        <Cards
          padding="none"
          shadow="sm"
          className="tg-notifications-tabs-card"
        >
          <div
            className="tg-notifications-tabs"
            role="tablist"
            aria-label="Notification views"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`tg-notifications-tab ${activeTab === tab.id ? "is-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label} ({counts[tab.id]})
              </button>
            ))}
          </div>
        </Cards>

        {/* Body: list + side panels */}
        <div className="tg-notifications-body">
          <section
            className="tg-notifications-list"
            aria-label="Notification list"
          >
            {groupedNotifications.length === 0 && (
              <Cards
                padding="xl"
                shadow="sm"
                className="tg-notifications-empty"
              >
                <div className="tg-notif-icon tg-notif-icon--blue">
                  <Icon name="Bell" size={20} />
                </div>
                <h2>No notifications to show</h2>
                <p>Try a different tab or clear the type filters.</p>
              </Cards>
            )}

            {groupedNotifications.map((group) => (
              <div key={group.id} className="tg-notifications-group">
                <h2 className="tg-notifications-group-label">{group.label}</h2>

                <Cards
                  padding="none"
                  shadow="sm"
                  className="tg-notifications-group-card"
                >
                  <ul className="tg-notifications-items">
                    {group.items.map((n) => (
                      <li
                        key={n.id}
                        className={`tg-notif-item ${n.read ? "is-read" : ""}`}
                      >
                        <div
                          className={`tg-notif-icon tg-notif-icon--${n.tone}`}
                        >
                          <Icon name={n.icon} size={18} />
                        </div>

                        <div className="tg-notif-text">
                          <p className="tg-notif-title">{n.title}</p>
                          <p className="tg-notif-desc">{n.description}</p>
                        </div>

                        <div className="tg-notif-meta">
                          <span className="tg-notif-time">{n.time}</span>
                          <span className="tg-notif-source">{n.source}</span>
                        </div>

                        <span
                          className={`tg-notif-dot ${n.read ? "is-hidden" : ""}`}
                          aria-label={n.read ? undefined : "Unread"}
                          role={n.read ? undefined : "img"}
                        />

                        <div className="tg-notif-actions">
                          {n.actions.map((action) =>
                            action.primary ? (
                              <PrimaryButton
                                key={action.label}
                                className="tg-notif-btn"
                                icon={<Icon name="ArrowRight" size={12} />}
                                onClick={() => handleAction(n, action)}
                              >
                                {action.label}
                              </PrimaryButton>
                            ) : (
                              <SecondaryButton
                                key={action.label}
                                className="tg-notif-btn"
                                icon={
                                  action.dismiss ? undefined : (
                                    <Icon name="ArrowRight" size={12} />
                                  )
                                }
                                iconPosition="right"
                                onClick={() => handleAction(n, action)}
                              >
                                {action.label}
                              </SecondaryButton>
                            ),
                          )}
                        </div>

                        <div className="tg-notif-menu-wrap">
                          <button
                            type="button"
                            className="tg-notif-more"
                            aria-label={`More options for ${n.title}`}
                            aria-haspopup="menu"
                            aria-expanded={openMenuId === n.id}
                            onClick={() =>
                              setOpenMenuId(openMenuId === n.id ? null : n.id)
                            }
                          >
                            <Icon name="MoreHorizontal" size={16} />
                          </button>

                          {openMenuId === n.id && (
                            <>
                              <div
                                className="tg-notification-backdrop"
                                onClick={closeMenu}
                                aria-hidden="true"
                              />
                              <div
                                className="tg-notif-menu"
                                role="menu"
                                tabIndex={-1}
                                ref={(el) => el?.focus()}
                                onKeyDown={handleMenuKeyDown}
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => toggleRead(n.id)}
                                >
                                  {n.read ? "Mark as unread" : "Mark as read"}
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="is-danger"
                                  onClick={() => removeNotification(n.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Cards>
              </div>
            ))}
          </section>

          <aside className="tg-notifications-side">
            {/* Overview */}
            <Cards padding="md" shadow="sm" className="tg-notifications-panel">
              <h2 className="tg-notifications-panel-title">
                Notification Overview
              </h2>
              <div className="tg-notif-overview">
                {overview.map((stat) => (
                  <div
                    key={stat.id}
                    className={`tg-notif-stat tg-notif-stat--${stat.tone}`}
                  >
                    <span className="tg-notif-stat-value">{stat.value}</span>
                    <span className="tg-notif-stat-label">{stat.label}</span>
                  </div>
                ))}
              </div>
            </Cards>

            {/* Filter by type */}
            <Cards padding="md" shadow="sm" className="tg-notifications-panel">
              <h2 className="tg-notifications-panel-title">Filter by Type</h2>
              <ul className="tg-notif-filters">
                <li>
                  <label className="tg-notif-filter">
                    <input
                      type="checkbox"
                      checked={selectedTypes.length === 0}
                      onChange={() => setSelectedTypes([])}
                    />
                    <Icon name="Bell" size={14} />
                    <span>All Notifications</span>
                  </label>
                </li>
                {TYPE_FILTERS.map((type) => (
                  <li key={type.id}>
                    <label className="tg-notif-filter">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes(type.id)}
                        onChange={() => toggleType(type.id)}
                      />
                      <Icon name={type.icon} size={14} />
                      <span>{type.label}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Cards>

            {/* Caught up */}
            <Cards
              padding="lg"
              shadow="sm"
              className="tg-notifications-panel tg-notif-caught-up"
            >
              <div className="tg-notif-bell">
                <Icon name="Bell" size={26} color="#ffffff" />
              </div>
              <h2 className="tg-notif-caught-title">You're all caught up!</h2>
              <p className="tg-notif-caught-text">
                We'll notify you about new updates, messages, quest activities
                and more.
              </p>
            </Cards>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
