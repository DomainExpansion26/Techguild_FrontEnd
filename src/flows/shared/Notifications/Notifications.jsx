<<<<<<< HEAD
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DashboardLayout, Cards, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import {
  notificationsApi,
  resolveNotificationUserType,
  getTypeFiltersForRole,
  getNotificationSettingsPath,
} from "@/services/api/modules/notificationsApi";
import "./Notifications.css";

=======

import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DashboardLayout,
  Cards,
  PrimaryButton,
  SecondaryButton,
} from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import {
  notificationsApi,
  resolveNotificationUserType,
  getTypeFiltersForRole,
  getNotificationSettingsPath,
} from "@/services/api/modules/notificationsApi";
import "./Notifications.css";

>>>>>>> origin/qa
/* ==========================================================================
   Static config
   ========================================================================== */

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

<<<<<<< HEAD
// TODO(API): hardcoded for now, calculate from created_at once API is there
=======
// TODO(API): calculate from created_at when API supports monthly statistics
>>>>>>> origin/qa
const THIS_MONTH_PLACEHOLDER = 3;

/* ==========================================================================
   Component
   ========================================================================== */

const ROLE_ACTION_PATHS = {
  client: {
    "/my-applications": "/client-applications",
    "/communication": "/client-communication",
    "/individual/task-management": "/client/taskmanagement",
    "/party-formation": "/client-party-formation",
    "/finance": "/client-finance",
    "/profile": "/client-profile",
    "/reputation-rank": "/client-analytics",
    "/guild-hall": "/client-guild-hall",
    "/help-support": "/client-help-support",
  },
  agency: {
    "/my-applications": "/agency/projects",
    "/communication": "/agency/clients",
    "/individual/task-management": "/agency/projects",
    "/party-formation": "/agency/team",
    "/finance": "/agency/payments",
    "/profile": "/agency/settings/profile",
    "/reputation-rank": "/agency/reports",
    "/guild-hall": "/agency/dashboard",
    "/help-support": "/agency/dashboard",
  },
  admin: {
    "/my-applications": "/admin/projects",
    "/communication": "/admin/users",
    "/individual/task-management": "/admin/projects",
    "/party-formation": "/admin/agencies",
    "/finance": "/admin/payments",
    "/profile": "/admin/settings/profile",
    "/reputation-rank": "/admin/analytics",
    "/guild-hall": "/admin/cms",
    "/help-support": "/admin/reports",
  },
};

export default function Notifications() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { role, user } = useAuth();
<<<<<<< HEAD

  // Check the active user type first so we fetch and display that role's notifications.
  const userType = resolveNotificationUserType({ role, user, pathname });
  const userKey = user?.id ?? user?._id ?? user?.email ?? "";
  const notificationSettingsPath = getNotificationSettingsPath(userType);
  const typeFilters = useMemo(() => getTypeFiltersForRole(userType), [userType]);

  const resolveActionPath = (target) =>
    ROLE_ACTION_PATHS[userType]?.[target] || target;

  const [notifications, setNotifications] = useState(() =>
    notificationsApi.getCachedNotifications(userType),
  );
=======

  // Resolve the active user type before fetching notifications.
  const userType = resolveNotificationUserType({ role, user, pathname });
  const userKey = user?.id ?? user?._id ?? user?.email ?? "";
  const notificationSettingsPath = getNotificationSettingsPath(userType);

  const typeFilters = useMemo(
    () => getTypeFiltersForRole(userType),
    [userType],
  );

  const resolveActionPath = (target) =>
    ROLE_ACTION_PATHS[userType]?.[target] || target;

  const [notifications, setNotifications] = useState(() =>
    notificationsApi.getCachedNotifications(userType),
  );

>>>>>>> origin/qa
  const [activeTab, setActiveTab] = useState("all");
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    let active = true;
<<<<<<< HEAD
    setNotifications(notificationsApi.getCachedNotifications(userType));
=======

    setNotifications(
      notificationsApi.getCachedNotifications(userType),
    );
>>>>>>> origin/qa
    setSelectedTypes([]);
    setOpenMenuId(null);

    notificationsApi.fetchNotifications({ userType }).then((res) => {
      if (active && Array.isArray(res?.notifications)) {
        setNotifications(res.notifications);
      }
    });

    return () => {
      active = false;
    };
  }, [userType, userKey]);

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
      {
        id: "total",
        value: counts.all,
        label: "Total",
        tone: "blue",
      },
      {
        id: "unread",
        value: counts.unread,
        label: "Unread",
        tone: "red",
      },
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

        if (
          selectedTypes.length > 0 &&
          !selectedTypes.includes(n.type)
        ) {
          return false;
        }

        return true;
      }),
    [notifications, activeTab, selectedTypes],
  );

  const groupedNotifications = useMemo(
    () =>
      GROUPS.map((group) => ({
        ...group,
        items: visibleNotifications.filter(
          (n) => n.group === group.id,
        ),
      })).filter((group) => group.items.length > 0),
    [visibleNotifications],
  );

  /* ---------- Handlers ---------- */

  const markAllRead = () => {
<<<<<<< HEAD
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
=======
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read: true })),
    );

>>>>>>> origin/qa
    notificationsApi.markAllNotificationsRead({ userType });
  };

  const toggleRead = (id) => {
    const target = notifications.find((n) => n.id === id);
    const nextRead = target ? !target.read : true;
<<<<<<< HEAD
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: nextRead } : n)),
    );
    setOpenMenuId(null);
    notificationsApi.markNotificationRead({ userType, id, read: nextRead });
=======

    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read: nextRead } : n,
      ),
    );

    setOpenMenuId(null);

    notificationsApi.markNotificationRead({
      userType,
      id,
      read: nextRead,
    });
>>>>>>> origin/qa
  };

  const removeNotification = (id) => {
    setNotifications((prev) =>
      prev.filter((n) => n.id !== id),
    );

    setOpenMenuId(null);
<<<<<<< HEAD
=======

>>>>>>> origin/qa
    notificationsApi.deleteNotification({ userType, id });
  };

  const handleAction = (notification, action) => {
    if (action.dismiss) {
      removeNotification(notification.id);
      return;
    }

    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notification.id ? { ...n, read: true } : n,
      ),
    );
<<<<<<< HEAD
    notificationsApi.markNotificationRead({ userType, id: notification.id, read: true });
    if (action.to) navigate(resolveActionPath(action.to));
=======

    notificationsApi.markNotificationRead({
      userType,
      id: notification.id,
      read: true,
    });

    if (action.to) {
      navigate(resolveActionPath(action.to));
    }
>>>>>>> origin/qa
  };

  const toggleType = (typeId) => {
    setSelectedTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((id) => id !== typeId)
        : [...prev, typeId],
    );
  };

  const closeMenu = () => setOpenMenuId(null);

  const handleMenuKeyDown = (e) => {
    if (e.key === "Escape") {
      closeMenu();
    }
  };

  /* ---------- Render ---------- */

  return (
    <DashboardLayout>
      <div className="tg-notifications-page">
        {/* Page header */}
        <header className="tg-notifications-header">
          <div>
            <h1 className="tg-notifications-title">
              Notifications
            </h1>

            <p className="tg-notifications-subtitle">
              Stay updated on your TechGuild activity. Never miss an
              important update.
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
              onClick={() => navigate(notificationSettingsPath)}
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
                className={`tg-notifications-tab ${
                  activeTab === tab.id ? "is-active" : ""
                }`}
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
              <div
                key={group.id}
                className="tg-notifications-group"
              >
                <h2 className="tg-notifications-group-label">
                  {group.label}
                </h2>

                <Cards
                  padding="none"
                  shadow="sm"
                  className="tg-notifications-group-card"
                >
                  <ul className="tg-notifications-items">
                    {group.items.map((n) => (
                      <li
                        key={n.id}
                        className={`tg-notif-item ${
                          n.read ? "is-read" : ""
                        }`}
                      >
                        <div
                          className={`tg-notif-icon tg-notif-icon--${n.tone}`}
                        >
                          <Icon name={n.icon} size={18} />
                        </div>

                        <div className="tg-notif-text">
                          <p className="tg-notif-title">
                            {n.title}
                          </p>

                          <p className="tg-notif-desc">
                            {n.description}
                          </p>
                        </div>

                        <div className="tg-notif-meta">
                          <span className="tg-notif-time">
                            {n.time}
                          </span>

                          <span className="tg-notif-source">
                            {n.source}
                          </span>
                        </div>

                        <span
                          className={`tg-notif-dot ${
                            n.read ? "is-hidden" : ""
                          }`}
                          aria-label={
                            n.read ? undefined : "Unread"
                          }
                          role={n.read ? undefined : "img"}
                        />

                        <div className="tg-notif-actions">
                          {n.actions.map((action) =>
                            action.primary ? (
                              <PrimaryButton
                                key={action.label}
                                className="tg-notif-btn"
                                icon={
                                  <Icon
                                    name="ArrowRight"
                                    size={12}
                                  />
                                }
                                onClick={() =>
                                  handleAction(n, action)
                                }
                              >
                                {action.label}
                              </PrimaryButton>
                            ) : (
                              <SecondaryButton
                                key={action.label}
                                className="tg-notif-btn"
                                icon={
                                  action.dismiss ? undefined : (
                                    <Icon
                                      name="ArrowRight"
                                      size={12}
                                    />
                                  )
                                }
                                iconPosition="right"
                                onClick={() =>
                                  handleAction(n, action)
                                }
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
                              setOpenMenuId(
                                openMenuId === n.id ? null : n.id,
                              )
                            }
                          >
                            <Icon
                              name="MoreHorizontal"
                              size={16}
                            />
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
                                  {n.read
                                    ? "Mark as unread"
                                    : "Mark as read"}
                                </button>

                                <button
                                  type="button"
                                  role="menuitem"
                                  className="is-danger"
                                  onClick={() =>
                                    removeNotification(n.id)
                                  }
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
            <Cards
              padding="md"
              shadow="sm"
              className="tg-notifications-panel"
            >
              <h2 className="tg-notifications-panel-title">
                Notification Overview
              </h2>

              <div className="tg-notif-overview">
                {overview.map((stat) => (
                  <div
                    key={stat.id}
                    className={`tg-notif-stat tg-notif-stat--${stat.tone}`}
                  >
                    <span className="tg-notif-stat-value">
                      {stat.value}
                    </span>

                    <span className="tg-notif-stat-label">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            </Cards>

            {/* Filter by type */}
            <Cards
              padding="md"
              shadow="sm"
              className="tg-notifications-panel"
            >
              <h2 className="tg-notifications-panel-title">
                Filter by Type
              </h2>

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
<<<<<<< HEAD
=======

>>>>>>> origin/qa
                {typeFilters.map((type) => (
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
                <Icon
                  name="Bell"
                  size={26}
                  color="#ffffff"
                />
              </div>

              <h2 className="tg-notif-caught-title">
                You're all caught up!
              </h2>

              <p className="tg-notif-caught-text">
                We'll notify you about new updates, messages, quest
                activities and more.
              </p>
            </Cards>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
