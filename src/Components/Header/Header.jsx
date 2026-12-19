import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import Cards from "@/Components/Cards/cards";
import Icon from "@/Components/icons/Icon";
import SearchBar from "@/Components/SearchBar/SearchBar";
import AvatarContent from "@/Components/Common/AvatarContent";
import { useAuth } from "@/context/AuthContext";
import { showSnackbar } from "@/store";
import { COLORS, SIZES, STRINGS } from "@/constants";
// [Solved 15-10-2026] Removed unused authApi import (lint no-unused-vars).
import "./header.css";

export default function Header({
  searchPlaceholder = STRINGS.common.globalSearchPlaceholder,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  avatarInitial,
  onBellClick,
  onMailClick,
  onAvatarClick,
  customSearchBar,
  customActions,
  headerCardClass = "",
  userRole,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, role: contextRole, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const effectiveRole = userRole || contextRole;
  const currentPath = location.pathname;
  const isAdminFlow = effectiveRole === "admin" || effectiveRole === "Admin" || currentPath.startsWith("/admin");
  const isAgencyFlow = effectiveRole === "agency" || effectiveRole === "Agency" || currentPath.startsWith("/agency");
  const isClientFlow = effectiveRole === "client" || effectiveRole === "Client" || currentPath.startsWith("/client") || currentPath.startsWith("/client-");
  const settingsBase = isAdminFlow
    ? "/admin/settings"
    : isAgencyFlow
    ? "/agency/settings"
    : isClientFlow
    ? "/client-settings"
    : "/settings";
  const notificationsPath = isAdminFlow
    ? "/admin/notifications"
    : isAgencyFlow
    ? "/agency/notifications"
    : isClientFlow
    ? "/client-notifications"
    : "/notifications";
  const displayName = user?.name || (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : null) || user?.email?.split("@")[0] || STRINGS.nav.myAccount;
  const displayAvatar = avatarInitial || user?.avatar || displayName.charAt(0).toUpperCase();

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleBellClick = (e) => {
    if (onBellClick) {
      onBellClick(e);
    } else {
      navigate(notificationsPath);
    }
  };

  const handleAvatarClick = (e) => {
    if (onAvatarClick) {
      onAvatarClick(e);
    } else {
      setDropdownOpen((prev) => !prev);
    }
  };

  const handleSignOut = async () => {
    setDropdownOpen(false);
    try {
      await logout();
    } finally {
      dispatch(showSnackbar({
        message: STRINGS.auth.signedOut,
        type: "info",
      }));
      navigate("/login");
    }
  };

  return (
    <Cards className={`header-card ${headerCardClass}`} padding="0">
      <header className="header position-relative">
        {customSearchBar ? (
          customSearchBar
        ) : (
          <SearchBar
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={onSearchChange}
            onSearch={onSearchSubmit}
          />
        )}

        <div className="header-actions">
          {customActions ? (
            customActions
          ) : (
            <>
              <button type="button" className="icon-btn" onClick={handleBellClick} aria-label={STRINGS.aria.notifications}>
                <Icon name="Bell" size={SIZES.icon.default} />
              </button>
              <button className="icon-btn" onClick={onMailClick} aria-label={STRINGS.aria.messages}>
                <Icon name="Mail" size={SIZES.icon.default} />
              </button>
              
              <div className="position-relative" ref={dropdownRef}>
                <div
                  className="header-avatar"
                  onClick={handleAvatarClick}
                  title={displayName}
                >
                  <AvatarContent value={displayAvatar} fallbackName={displayName} />
                </div>

                {dropdownOpen && (
                  <div className="header-dropdown-menu shadow-lg">
                    <div className="dropdown-user-info">
                      <div className="dropdown-user-name">{displayName}</div>
                      <div className="dropdown-user-email">{user?.email || STRINGS.nav.signedIn}</div>
                    </div>
                    <div className="dropdown-divider"></div>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate(`${settingsBase}/profile`);
                      }}
                    >
                      <Icon name="User" size={SIZES.icon.sm} />
                      <span>{STRINGS.nav.profileSettings}</span>
                    </button>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigate(`${settingsBase}/account-security`);
                      }}
                    >
                      <Icon name="ShieldCheck" size={SIZES.icon.sm} />
                      <span>{STRINGS.nav.accountSecurity}</span>
                    </button>
                    <div className="dropdown-divider"></div>
                    <button
                      type="button"
                      className="dropdown-item text-danger"
                      onClick={handleSignOut}
                    >
                      <Icon name="LogOut" size={SIZES.icon.sm} color={COLORS.redBright} />
                      <span>{STRINGS.nav.signOut}</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>
    </Cards>
  );
}
