import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  DashboardLayout,
  Cards,
  Toggle,
  SecondaryButton,
  Loader,
} from "@/Components";
import { Download } from "@/Components/icons";
import { useAuth } from "@/context/AuthContext";
import { profileApi, settingsApi } from "@/services/api";
import { showSnackbar } from "@/store";
import "../settings.css";
import "./PrivacySetting.css";

const CLIENT_VISIBILITY_OPTIONS = [
  "Public",
  "Only invited freelancers/agencies",
];

const INDIVIDUAL_VISIBILITY_OPTIONS = ["Public", "Private"];

const PRIVACY_STORAGE_PREFIX = "techguild_privacy_settings";

const INDIVIDUAL_VISIBILITY_ITEMS = [
  {
    key: "showEarnings",
    label: "Show earnings on profile",
    desc: "Display your total earnings to visitors",
    defaultActive: false,
  },
  {
    key: "showReviewCount",
    label: "Show review count",
    desc: "Display your total review count",
    defaultActive: true,
  },
  {
    key: "showOnlineStatus",
    label: "Show online status",
    desc: "Let others see when you are active",
    defaultActive: true,
  },
  {
    key: "appearInSearch",
    label: "Appear in search results",
    desc: "Allow clients to discover your profile",
    defaultActive: true,
  },
];

const CLIENT_VISIBILITY_ITEMS = [
  {
    key: "showCompanyDetails",
    label: "Show company details",
    desc: "Company name, logo, industry",
    defaultActive: false,
  },
  {
    key: "showProjectHistory",
    label: "Show project history",
    desc: "Past projects visible to freelancers/agencies",
    defaultActive: true,
  },
  {
    key: "showReviewCount",
    label: "Show review count",
    desc: "Number of reviews received from freelancers/agencies",
    defaultActive: true,
  },
  {
    key: "appearInSearch",
    label: "Appear in search results",
    desc: "Allow freelancers/agencies to find your profile",
    defaultActive: true,
  },
];

const INDIVIDUAL_DATA_ITEMS = [
  {
    key: "shareAnalytics",
    label: "Analytics & usage data",
    desc: "Help improve TechGuild by sharing usage data",
    defaultActive: true,
  },
  {
    key: "personalizedRecs",
    label: "Personalised recommendations",
    desc: "Show tailored project and client suggestions",
    defaultActive: true,
  },
];

const CLIENT_DATA_ITEMS = [
  {
    key: "shareAnalytics",
    label: "Analytics & usage data",
    desc: "Allow platform to collect usage for improvements",
    defaultActive: false,
  },
  {
    key: "personalizedRecs",
    label: "Personalised recommendations",
    desc: "Suggest freelancers/agencies based on past hires",
    defaultActive: false,
  },
  {
    key: "financialVisibility",
    label: "Financial data visibility",
    desc: "",
    defaultActive: true,
  },
];

const buildInitialPrivacyState = (isClient) => {
  const items = isClient
    ? [...CLIENT_VISIBILITY_ITEMS, ...CLIENT_DATA_ITEMS]
    : [...INDIVIDUAL_VISIBILITY_ITEMS, ...INDIVIDUAL_DATA_ITEMS];

  return {
    profileVisibility: "Public",
    preferences: items.reduce((acc, item) => {
      acc[item.key] = item.defaultActive;
      return acc;
    }, {}),
  };
};

function hasStoredPrivacy(isClient) {
  try {
    return Boolean(
      localStorage.getItem(
        `${PRIVACY_STORAGE_PREFIX}_${isClient ? "client" : "individual"}`
      )
    );
  } catch {
    return false;
  }
}

function readStoredPrivacy(isClient) {
  const fallback = buildInitialPrivacyState(isClient);
  try {
    const raw = localStorage.getItem(
      `${PRIVACY_STORAGE_PREFIX}_${isClient ? "client" : "individual"}`
    );
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      profileVisibility: parsed?.profileVisibility || fallback.profileVisibility,
      preferences: { ...fallback.preferences, ...(parsed?.preferences || {}) },
    };
  } catch {
    return fallback;
  }
}

function writeStoredPrivacy(isClient, state) {
  try {
    localStorage.setItem(
      `${PRIVACY_STORAGE_PREFIX}_${isClient ? "client" : "individual"}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors
  }
}

function mapVisibilityToApi(option) {
  return String(option || "").toLowerCase() === "public" ? "public" : "private";
}

function mapVisibilityFromApi(apiValue, isClient) {
  if (String(apiValue || "").toLowerCase() === "private") {
    return isClient ? "Only invited freelancers/agencies" : "Private";
  }
  return "Public";
}

// Priority: explicit `role` prop -> AuthContext role -> URL prefix
const resolveIsClient = (roleProp, contextRole, pathname) => {
  const normalizedRole = (roleProp || contextRole || "").toLowerCase();
  if (normalizedRole) {
    return normalizedRole === "client" || normalizedRole.startsWith("client_");
  }
  return (
    pathname.startsWith("/client") || pathname.startsWith("/client-settings")
  );
};

export default function Privacy({ role: roleProp }) {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { role: contextRole } = useAuth();
  const isClient = resolveIsClient(roleProp, contextRole, pathname);

  const [privacyState, setPrivacyState] = useState(() =>
    readStoredPrivacy(isClient)
  );
  const [loading, setLoading] = useState(
    () => settingsApi.hasValidToken() && !hasStoredPrivacy(isClient)
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const localState = readStoredPrivacy(isClient);
    setPrivacyState(localState);
    setMenuOpen(false);

    if (!settingsApi.hasValidToken()) {
      setLoading(false);
      return;
    }

    let active = true;
    const shouldShowLoader = !hasStoredPrivacy(isClient);
    setLoading(shouldShowLoader);
    settingsApi
      .getPrivacySettings()
      .then((res) => {
        if (!active || !res?.profile_visibility) return;
        const mappedVisibility = mapVisibilityFromApi(
          res.profile_visibility,
          isClient
        );
        setPrivacyState((prev) => {
          const next = { ...prev, profileVisibility: mappedVisibility };
          writeStoredPrivacy(isClient, next);
          return next;
        });
      })
      .catch(() => {
        // Keep stored fallback silently if privacy endpoint is unavailable
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isClient]);

  // Optimistic update with rollback synced to PATCH /v1/settings/privacy
  const handleVisibilitySelect = useCallback(
    async (nextValue) => {
      let previousState = null;
      setMenuOpen(false);

      setPrivacyState((prev) => {
        previousState = prev;
        const next = { ...prev, profileVisibility: nextValue };
        writeStoredPrivacy(isClient, next);
        return next;
      });

      if (!settingsApi.hasValidToken()) return;

      try {
        const res = await settingsApi.updatePrivacySettings({
          profile_visibility: mapVisibilityToApi(nextValue),
        });
        dispatch(
          showSnackbar({
            message: res?.message || "Privacy settings updated.",
            type: "success",
          })
        );
      } catch (err) {
        if (previousState) {
          setPrivacyState(previousState);
          writeStoredPrivacy(isClient, previousState);
        }
        const status = err?.status || err?.response?.status;
        const rawMsg = err?.response?.data?.detail || err?.response?.data?.message || err?.message || "";
        const message =
          isClient && (status === 404 || /profile not found/i.test(rawMsg))
            ? "Please save your Client Profile details first before changing profile visibility."
            : err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || "Failed to update privacy setting.";
        dispatch(
          showSnackbar({
            message,
            type: "error",
          })
        );
      }
    },
    [dispatch, isClient]
  );

  // Optimistic toggle update persisted locally
  const handleToggle = useCallback(
    (key) => {
      setPrivacyState((prev) => {
        const next = {
          ...prev,
          preferences: {
            ...prev.preferences,
            [key]: !prev.preferences[key],
          },
        };
        writeStoredPrivacy(isClient, next);
        return next;
      });
    },
    [isClient]
  );

  const handleDownloadData = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const res = await profileApi.exportProfile();
      if (res?.download_url) {
        window.open(res.download_url, "_blank", "noopener,noreferrer");
      } else if (res && typeof res === "object") {
        const blob = new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "profile-data.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
      dispatch(
        showSnackbar({
          message: res?.message || "Your profile data export is ready.",
          type: "success",
        })
      );
    } catch (err) {
      const status = err?.status || err?.response?.status;
      const message =
        status === 404 || status === 405 || status === 501
          ? "Data export is not integrated on the server yet."
          : err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || "Could not export your data right now.";
      dispatch(
        showSnackbar({
          message,
          type: "error",
        })
      );
    } finally {
      setIsExporting(false);
    }
  }, [dispatch, isExporting]);

  const visibilityItems = isClient
    ? CLIENT_VISIBILITY_ITEMS
    : INDIVIDUAL_VISIBILITY_ITEMS;
  const visibilityOptions = isClient
    ? CLIENT_VISIBILITY_OPTIONS
    : INDIVIDUAL_VISIBILITY_OPTIONS;
  const dataItems = isClient ? CLIENT_DATA_ITEMS : INDIVIDUAL_DATA_ITEMS;

  if (loading) {
    return (
      <DashboardLayout containerClass="settings-layout-collapsed-nav privacy-layout">
        <div className="settings-scroll-area" style={{ display: "flex", flexDirection: "column" }}>
          <div className="settings-container privacy-settings-container" style={{ flex: 1, display: "flex", flexDirection: "column", width: "100%" }}>
            <Cards variant="base" className="settings-section privacy-settings-section" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader />
            </Cards>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout containerClass="settings-layout-collapsed-nav privacy-layout">
      <div className="settings-scroll-area">
        <div className="settings-container privacy-settings-container">
          <div className="settings-header">
            <h1 className="settings-page-title">Privacy</h1>
            <p className="settings-page-subtitle">
              Control your visibility and how TechGuild uses your data.
            </p>
          </div>

          <Cards
            variant="base"
            className="settings-section privacy-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Profile Visibility</h2>
              <p className="settings-section-desc text-muted small">
                Control what others can see on your public profile.
              </p>
            </div>

            <div className="privacy-list-container">
              {/* Client renders "Select" button + Filter popover; Individual renders static "Public" button */}
              <div className="privacy-list-item">
                <div>
                  <div className="privacy-item-title">Profile visible to</div>
                  <div className="privacy-item-desc">
                    Who can view your profile
                  </div>
                </div>

                <div
                  className="privacy-visibility-dropdown"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) {
                      setMenuOpen(false);
                    }
                  }}
                >
                  <SecondaryButton
                    text={privacyState.profileVisibility || "Select"}
                    className="primary-secondary-btn"
                    aria-expanded={menuOpen}
                    aria-haspopup="listbox"
                    onClick={() => setMenuOpen((prev) => !prev)}
                  />
                  {menuOpen && (
                    <div className="privacy-visibility-menu" role="listbox">
                      {visibilityOptions.map((option) => (
                        <button
                          key={option}
                          type="button"
                          role="option"
                          aria-selected={
                            privacyState.profileVisibility === option
                          }
                          className={`privacy-visibility-option${
                            privacyState.profileVisibility === option
                              ? " active"
                              : ""
                          }`}
                          onClick={() => handleVisibilitySelect(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {visibilityItems.map((item) => (
                <div key={item.key} className="privacy-list-item">
                  <div>
                    <div className="privacy-item-title">{item.label}</div>
                    {item.desc && (
                      <div className="privacy-item-desc">{item.desc}</div>
                    )}
                  </div>
                  <Toggle
                    active={!!privacyState.preferences[item.key]}
                    onClick={() => handleToggle(item.key)}
                  />
                </div>
              ))}
            </div>
          </Cards>

          <Cards
            variant="base"
            className="settings-section privacy-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Data & Privacy</h2>
              <p className="settings-section-desc text-muted small">
                Manage how TechGuild uses your data.
              </p>
            </div>

            <div className="privacy-list-container">
              {dataItems.map((item) => (
                <div key={item.key} className="privacy-list-item">
                  <div>
                    <div className="privacy-item-title">{item.label}</div>
                    {item.desc && (
                      <div className="privacy-item-desc">{item.desc}</div>
                    )}
                  </div>
                  <Toggle
                    active={!!privacyState.preferences[item.key]}
                    onClick={() => handleToggle(item.key)}
                  />
                </div>
              ))}
            </div>

            <div className="privacy-download-row">
              <SecondaryButton
                icon={isExporting ? <Loader size={18} /> : <Download color="Black" width={14} height={14} />}
                text={isExporting ? "Preparing Data..." : "Download My Data"}
                iconPosition="left"
                disabled={isExporting}
                onClick={handleDownloadData}
              />
            </div>
          </Cards>
        </div>
      </div>
    </DashboardLayout>
  );
}