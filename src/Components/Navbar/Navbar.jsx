
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "@/Components/icons/Icon";
import BrandLogo from "../BrandLogo/BrandLogo";
import AvatarContent from "@/Components/Common/AvatarContent";
import { useAuth } from "@/context/AuthContext";
import {
  COLORS,
  SIZES,
  STRINGS,
  INDIVIDUAL_MENU_ITEMS,
  CLIENT_MENU_ITEMS,
  AGENCY_MENU_ITEMS,
  ADMIN_MENU_ITEMS,
  SETTINGS_SUBMENU_ITEMS,
  FINANCE_SUBMENU_ITEMS,
  INDIVIDUAL_FINANCE_SUBMENU_ITEMS,
} from "@/constants";
import "./navbar.css";

export default function Navbar({
  items,
  userRole,
  activeSettingsTab,
  onSelectSettingsTab,
  onBellClick,
  onMailClick,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role: contextRole } = useAuth();
  const currentPath = location.pathname;

  const displayName =
    user?.name ||
    (user?.first_name
      ? `${user.first_name} ${user.last_name || ""}`.trim()
      : null) ||
    user?.email?.split("@")[0] ||
    "User";

  const displayAvatar =
    user?.avatar || displayName.charAt(0).toUpperCase();

  const effectiveRole = userRole || contextRole;

  const isAdminFlow =
    effectiveRole === "admin" ||
    effectiveRole === "Admin" ||
    currentPath.startsWith("/admin");

  const isAgencyFlow =
    effectiveRole === "agency" ||
    effectiveRole === "Agency" ||
    currentPath.startsWith("/agency");

  const isClientFlow =
    effectiveRole === "client" ||
    effectiveRole === "Client" ||
    currentPath.startsWith("/client") ||
    currentPath.startsWith("/client-");

  const resolvedMenuItems = isAdminFlow
    ? ADMIN_MENU_ITEMS
    : isAgencyFlow
    ? AGENCY_MENU_ITEMS
    : isClientFlow
    ? CLIENT_MENU_ITEMS
    : INDIVIDUAL_MENU_ITEMS;

  const menuItems = items || resolvedMenuItems;

  const roleLabel = isAdminFlow
    ? STRINGS.nav.roles.admin
    : isAgencyFlow
    ? STRINGS.nav.roles.agency
    : isClientFlow
    ? STRINGS.nav.roles.client
    : STRINGS.nav.roles.freelancer;

  const isSettingsPath =
    currentPath.startsWith("/settings") ||
    currentPath.startsWith("/client-settings") ||
    currentPath.startsWith("/client/settings") ||
    currentPath.startsWith("/agency/settings") ||
    currentPath.startsWith("/admin/settings");

  const isFinancePath =
    currentPath === "/client-finance" ||
    currentPath.startsWith("/client-finance/") ||
    currentPath === "/client-payments" ||
    currentPath.startsWith("/client-payments/") ||
    currentPath === "/client-payouts" ||
    currentPath.startsWith("/client-payouts/") ||
    currentPath === "/client/finance" ||
    currentPath.startsWith("/client/finance/") ||
    currentPath === "/client/payments" ||
    currentPath.startsWith("/client/payments/") ||
    currentPath === "/client/payouts" ||
    currentPath.startsWith("/client/payouts/") ||
    currentPath === "/finance" ||
    currentPath.startsWith("/finance/") ||
    currentPath === "/earnings-payouts" ||
    currentPath.startsWith("/earnings-payouts") ||
    currentPath === "/individual/earnings" ||
    currentPath.startsWith("/individual/earnings") ||
    currentPath === "/individual/finance" ||
    currentPath.startsWith("/individual/finance");

  const isFinanceMode = isFinancePath && !isSettingsPath;
  const isSettingsMode = isSettingsPath;

  const financeSubMenuItems = isClientFlow
    ? FINANCE_SUBMENU_ITEMS
    : INDIVIDUAL_FINANCE_SUBMENU_ITEMS;

  const settingsSubMenuItems = SETTINGS_SUBMENU_ITEMS;

  const activeFinanceTab =
    new URLSearchParams(location.search).get("tab") || "overview";

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileOpen]);

  const handleFinanceSubClick = (subItem) => {
    navigate(`${currentPath}?tab=${subItem.id}`);
    setIsMobileOpen(false);
  };

  const pathParts = currentPath.split("/").filter(Boolean);

  const pathTab =
    isSettingsPath && pathParts.length >= 2
      ? pathParts[pathParts.length - 1]
      : "profile";

  const activeTabId = activeSettingsTab || pathTab;

  const handleSettingsSubClick = (subItem) => {
    if (onSelectSettingsTab) {
      onSelectSettingsTab(subItem.id);
    }

    const target = isAdminFlow
      ? subItem.adminPath || subItem.path
      : isAgencyFlow
      ? subItem.agencyPath || subItem.path
      : isClientFlow
      ? subItem.clientPath || subItem.path
      : subItem.path;

    navigate(target);
  };

  const settingsProfilePath = isAdminFlow
    ? "/admin/settings/profile"
    : isAgencyFlow
    ? "/agency/settings/profile"
    : isClientFlow
    ? "/client-settings/profile"
    : "/settings/profile";
  const notificationsPath = isAdminFlow
    ? "/admin/notifications"
    : isAgencyFlow
    ? "/agency/notifications"
    : isClientFlow
    ? "/client-notifications"
    : "/notifications";

  

  const getItemTarget = (item) =>
    item.path || (item.id === "dashboard" ? "/dashboard" : `/${item.id}`);

  const isMenuItemActive = (item) => {
    const targetPath = getItemTarget(item);

    if (currentPath === targetPath) return true;
    if (currentPath.startsWith(`${targetPath}/`)) return true;
    if (item.id === "dashboard" && currentPath === "/") return true;

    const aliases = item.aliases || [];

    if (aliases.includes(currentPath)) return true;

    return aliases.some((alias) => currentPath.startsWith(`${alias}/`));
  };

  const handleMainItemClick = (item, event) => {
    if (item.id === "settings") {
      event.preventDefault();
      navigate(settingsProfilePath);
    }
  };

  return (
    <>
      {/* Mobile & Tablet Top Header Bar (< 992px) */}
      <div className="mobile-header-bar d-flex d-lg-none align-items-center justify-content-between w-100">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <button
            type="button"
            className="mobile-hamburger-btn border-0 bg-transparent p-0 d-flex align-items-center justify-content-center"
            onClick={() => setIsMobileOpen(true)}
            aria-label={STRINGS.aria.openMenu}
            aria-expanded={isMobileOpen}
          >
            <Icon name="Menu" size={SIZES.icon.lg} color={COLORS.blackSoft} />
          </button>

          <BrandLogo />
        </div>

        <div className="mobile-header-actions d-flex align-items-center gap-1 flex-shrink-0">
          <button
            type="button"
            className="icon-btn"
            aria-label={STRINGS.aria.notifications}
            onClick={(e) => {
              if (onBellClick) {
                onBellClick(e);
              } else {
                navigate(notificationsPath);
              }
            }}
          >
            <Icon name="Bell" size={SIZES.icon.md} />
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label={STRINGS.aria.messages}
            onClick={onMailClick}
          >
            <Icon name="Mail" size={SIZES.icon.md} />
          </button>

          <div
            className="header-avatar"
            style={{ cursor: "pointer" }}
            onClick={() => navigate(settingsProfilePath)}
          >
            <AvatarContent
              value={displayAvatar}
              fallbackName={displayName}
            />
          </div>
        </div>
      </div>

      {/* Desktop Sidebar (>= 992px) */}
      <aside
        className={`card shadow-sm border border-light-subtle rounded-3 p-0 sidebar shrink-0 d-none d-lg-flex ${
          isSettingsMode ? "settings-mode" : ""
        } ${isFinanceMode ? "finance-mode" : ""}`}
      >
        <div className="card-body p-0 d-flex flex-column h-100 justify-content-between">
          {/* Logo Header */}
          {!isFinanceMode && (
            <div className="sidebar-logo-container">
              <BrandLogo />
            </div>
          )}

          {/* Standard Main Menu View */}
          {!isSettingsMode && !isFinanceMode && (
            <>
              <div className="sidebar-menu-container grow">
                <ul className="sidebar-menu">
                  {menuItems.map((item) => {
                    const targetPath = getItemTarget(item);
                    const isActive = isMenuItemActive(item);

                    return (
                      <li key={item.id}>
                        <Link
                          to={targetPath}
                          className={`sidebar-item ${isActive ? "active" : ""}`}
                          onClick={(event) =>
                            handleMainItemClick(item, event)
                          }
                        >
                          <Icon name={item.icon} size={20} />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div
                className="sidebar-footer"
                style={{ cursor: "pointer" }}
                title="View Profile & Settings"
                onClick={() => navigate(settingsProfilePath)}
              >
                <div className="sidebar-avatar">
                  <AvatarContent
                    value={displayAvatar}
                    fallbackName={displayName}
                  />
                </div>

                <div className="sidebar-user-info">
                  <span className="sidebar-username">{displayName}</span>
                  <span className="sidebar-role">{roleLabel}</span>
                </div>
              </div>
            </>
          )}

          {/* Split Settings Sub-Menu View */}
          {isSettingsMode && (
            <div className="sidebar-split-body">
              <div className="sidebar-rail">
                <ul className="sidebar-rail-menu">
                  {menuItems.map((item) => {
                    const targetPath = getItemTarget(item);
                    const isSettingsItem = item.id === "settings";
                    const isActive =
                      isSettingsItem || isMenuItemActive(item);

                    return (
                      <li key={item.id}>
                        <Link
                          to={targetPath}
                          className={`sidebar-rail-item ${
                            isActive ? "active" : ""
                          }`}
                          title={item.label}
                          onClick={(event) =>
                            handleMainItemClick(item, event)
                          }
                        >
                          <Icon name={item.icon} size={18} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="sidebar-rail-footer">
                  <div className="sidebar-avatar">
                    <AvatarContent
                      value={displayAvatar}
                      fallbackName={displayName}
                    />
                  </div>
                </div>
              </div>

              <div className="sidebar-panel">
                <div className="sidebar-panel-header">{STRINGS.nav.settingsHeader}</div>

                <ul className="sidebar-sub-menu">
                  {settingsSubMenuItems.map((subItem) => {
                    const isSubActive = subItem.id === activeTabId;

                    return (
                      <li key={subItem.id}>
                        <button
                          type="button"
                          className={`sidebar-sub-item ${
                            isSubActive ? "active" : ""
                          } ${subItem.isDanger ? "danger" : ""}`}
                          onClick={() =>
                            handleSettingsSubClick(subItem)
                          }
                        >
                          <Icon name={subItem.icon} size={18} />
                          <span>{subItem.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}

          {/* Split Finance View */}
          {isFinanceMode && (
            <div className="sidebar-split-body">
              <div className="sidebar-rail">
                <div className="sidebar-rail-logo">T</div>

                <ul className="sidebar-rail-menu">
                  {menuItems.map((item) => {
                    const isDashboard = item.id === "dashboard";
                    const targetPath =
                      item.path ||
                      (isDashboard ? "/dashboard" : `/${item.id}`);

                    const isActive = item.id === "finance";

                    return (
                      <li key={item.id}>
                        <Link
                          to={targetPath}
                          className={`sidebar-rail-item ${
                            isActive ? "active" : ""
                          }`}
                          title={item.label}
                          onClick={(event) =>
                            handleMainItemClick(item, event)
                          }
                        >
                          <Icon name={item.icon} size={18} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="sidebar-rail-footer">
                  <div className="sidebar-avatar">
                    <AvatarContent
                      value={displayAvatar}
                      fallbackName={displayName}
                    />
                  </div>
                </div>
              </div>

              <div className="sidebar-panel">
                <div className="sidebar-panel-header">{STRINGS.nav.financeHeader}</div>

                <ul className="sidebar-sub-menu">
                  {financeSubMenuItems.map((subItem) => {
                    const isSubActive =
                      subItem.id === activeFinanceTab;

                    return (
                      <li key={subItem.id}>
                        <button
                          type="button"
                          className={`sidebar-finance-item ${
                            isSubActive ? "active" : ""
                          }`}
                          onClick={() =>
                            handleFinanceSubClick(subItem)
                          }
                        >
                          <span>{subItem.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet Drawer Off-Canvas Navigation */}
      <div
        className={`mobile-drawer-wrapper d-lg-none ${
          isMobileOpen ? "is-open" : ""
        }`}
        aria-hidden={!isMobileOpen}
      >
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setIsMobileOpen(false)}
        />

        <div className="mobile-drawer-content d-flex flex-column justify-content-between">
          <div className="d-flex flex-column overflow-hidden h-100">
            {/* Drawer Header */}
            <div className="mobile-drawer-header d-flex align-items-center justify-content-between shrink-0">
              <div className="d-flex align-items-center gap-2">
                <BrandLogo />

                <button
                  type="button"
                  className="mobile-drawer-close border-0 bg-transparent p-1 ms-2 d-flex align-items-center justify-content-center"
                  onClick={() => setIsMobileOpen(false)}
                  aria-label={STRINGS.aria.closeMenu}
                >
                  <Icon name="X" size={SIZES.icon.default} color={COLORS.blackSoft} />
                </button>
              </div>

              <div
                className="header-avatar ms-auto"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setIsMobileOpen(false);
                  navigate(settingsProfilePath);
                }}
              >
                <AvatarContent
                  value={displayAvatar}
                  fallbackName={displayName}
                />
              </div>
            </div>

            {/* Drawer Menu List */}
            <div className="mobile-drawer-body grow overflow-y-auto">
              <ul className="mobile-drawer-menu">
                {menuItems.map((item) => {
                  const targetPath = getItemTarget(item);
                  const isActive = isMenuItemActive(item);

                  return (
                    <React.Fragment key={item.id}>
                      <li>
                        <Link
                          to={targetPath}
                          className={`mobile-drawer-item ${
                            isActive ? "active" : ""
                          }`}
                          onClick={(event) => {
                            if (item.id === "settings") {
                              handleMainItemClick(item, event);
                              setIsMobileOpen(false);
                            } else {
                              setIsMobileOpen(false);
                            }
                          }}
                        >
                          <Icon name={item.icon} size={20} />
                          <span>{item.label}</span>
                        </Link>
                      </li>

                      {/* Finance submenu expanded in Mobile Drawer */}
                      {item.id === "finance" && isFinanceMode && (
                        <li className="ms-3 my-1">
                          <div className="sidebar-panel-header px-2 py-1 mb-1">
                            FINANCE
                          </div>

                          <ul className="sidebar-sub-menu">
                            {financeSubMenuItems.map((subItem) => {
                              const isSubActive =
                                subItem.id === activeFinanceTab;

                              return (
                                <li key={subItem.id}>
                                  <button
                                    type="button"
                                    className={`sidebar-finance-item ${
                                      isSubActive ? "active" : ""
                                    }`}
                                    onClick={() =>
                                      handleFinanceSubClick(subItem)
                                    }
                                  >
                                    <span>{subItem.label}</span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </li>
                      )}

                      {/* Settings submenu expanded in Mobile Drawer */}
                      {item.id === "settings" && isSettingsMode && (
                        <li className="ms-3 my-1">
                          <div className="sidebar-panel-header px-2 py-1 mb-1">
                            SETTINGS
                          </div>

                          <ul className="sidebar-sub-menu">
                            {settingsSubMenuItems.map((subItem) => {
                              const isSubActive =
                                subItem.id === activeTabId;

                              return (
                                <li key={subItem.id}>
                                  <button
                                    type="button"
                                    className={`sidebar-sub-item ${
                                      isSubActive ? "active" : ""
                                    } ${
                                      subItem.isDanger ? "danger" : ""
                                    }`}
                                    onClick={() => {
                                      handleSettingsSubClick(subItem);
                                      setIsMobileOpen(false);
                                    }}
                                  >
                                    <Icon name={subItem.icon} size={18} />
                                    <span>{subItem.label}</span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </li>
                      )}
                    </React.Fragment>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Drawer Footer User Card */}
          <div
            className="mobile-drawer-footer d-flex align-items-center justify-content-between shrink-0"
            style={{ cursor: "pointer" }}
            onClick={() => {
              setIsMobileOpen(false);
              navigate(settingsProfilePath);
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <div className="sidebar-avatar">
                <AvatarContent
                  value={displayAvatar}
                  fallbackName={displayName}
                />
              </div>

              <div className="sidebar-user-info">
                <span className="sidebar-username">{displayName}</span>
                <span className="sidebar-role">{roleLabel}</span>
              </div>
            </div>

            <Icon name="ChevronRight" size={SIZES.icon.default} color={COLORS.gray500} />
          </div>
        </div>
      </div>
    </>
  );
}
