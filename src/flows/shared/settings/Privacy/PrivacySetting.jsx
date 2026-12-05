import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import {
  DashboardLayout,
  Cards,
  Toggle,
  SecondaryButton,
} from "@/Components";
import { Download } from "@/Components/icons";
import { useAuth } from "@/context/AuthContext";
import "../settings.css";
import "./PrivacySetting.css";

const CLIENT_VISIBILITY_OPTIONS = [
  "Public",
  "Only invited freelancers/agencies",
];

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

// Builds initial state shaped for future GET/PATCH privacy API integration
const buildInitialPrivacyState = (isClient) => {
  const items = isClient
    ? [...CLIENT_VISIBILITY_ITEMS, ...CLIENT_DATA_ITEMS]
    : [...INDIVIDUAL_VISIBILITY_ITEMS, ...INDIVIDUAL_DATA_ITEMS];

  return {
    profileVisibility: isClient ? "" : "Public",
    preferences: items.reduce((acc, item) => {
      acc[item.key] = item.defaultActive;
      return acc;
    }, {}),
  };
};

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
  const { pathname } = useLocation();
  const { role: contextRole } = useAuth();
  const isClient = resolveIsClient(roleProp, contextRole, pathname);

  const [privacyState, setPrivacyState] = useState(() =>
    buildInitialPrivacyState(isClient)
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    setPrivacyState(buildInitialPrivacyState(isClient));
    setMenuOpen(false);
    // TODO(api): Hydrate saved settings from GET /settings/privacy once endpoint exists
  }, [isClient]);

  // Optimistic update with rollback for Client "Profile visible to" selection
  const handleVisibilitySelect = useCallback(async (nextValue) => {
    let previousValue = "";
    setMenuOpen(false);

    setPrivacyState((prev) => {
      previousValue = prev.profileVisibility;
      return { ...prev, profileVisibility: nextValue };
    });

    try {
      // TODO(api): PATCH /settings/privacy { profileVisibility: nextValue }
    } catch {
      setPrivacyState((prev) => ({
        ...prev,
        profileVisibility: previousValue,
      }));
    }
  }, []);

  // Optimistic toggle update with rollback on API failure
  const handleToggle = useCallback(async (key) => {
    let nextValue = false;

    setPrivacyState((prev) => {
      nextValue = !prev.preferences[key];
      return {
        ...prev,
        preferences: { ...prev.preferences, [key]: nextValue },
      };
    });

    try {
      // TODO(api): PATCH /settings/privacy { [key]: nextValue }
    } catch {
      setPrivacyState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, [key]: !nextValue },
      }));
    }
  }, []);

  const handleDownloadData = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      // TODO(api): POST /settings/privacy/export once backend export endpoint is ready
    } finally {
      setIsExporting(false);
    }
  }, [isExporting]);

  const visibilityItems = isClient
    ? CLIENT_VISIBILITY_ITEMS
    : INDIVIDUAL_VISIBILITY_ITEMS;
  const dataItems = isClient ? CLIENT_DATA_ITEMS : INDIVIDUAL_DATA_ITEMS;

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

                {isClient ? (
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
                        {CLIENT_VISIBILITY_OPTIONS.map((option) => (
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
                ) : (
                  <SecondaryButton
                    text="Public"
                    className="primary-secondary-btn"
                  />
                )}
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
                icon={<Download color="Black" width={14} height={14} />}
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