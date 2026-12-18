// src/Modules/Individual/Screen/Pages/Settings/AccountSecurity/AccountSecurity.jsx
import { useEffect, useRef, Fragment, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  Cards,
  DashboardLayout,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  Toggle,
  Loader,
} from "@/Components";
import { useAuth } from "@/context/AuthContext";
import { showSnackbar } from "@/store";
import { settingsApi } from "@/services/api";
import {
  ArrowDown,
  CircleCheck,
  Eye,
  EyeOff,
  Laptop,
  Lock,
  LogOut,
  Monitor,
  MonitorSpeaker,
  RectangleVertical,
  ShieldAlert,
  Smartphone,
  TvMinimal,
  UserLock,
} from "@/Components/icons";
import "../settings.css";
import "./AccountSecurity.css";
import AccountSecurity2FA from "./AccountSecurity2FA";

let cachedAccountSecurity = null;

function setCachedAccountSecurity(nextOrUpdater) {
  cachedAccountSecurity =
    typeof nextOrUpdater === "function"
      ? nextOrUpdater(cachedAccountSecurity)
      : nextOrUpdater;
}

const authenticatorSteps = [
  "You link an authenticator app",
  "Scan QR code",
  "App generates 6-digit code",
  "Enter code to verify",
];

const setupSteps = [
  "Step 1 - Enable authenticator app",
  "Step 2 - Scan QR within 1 min",
  "Step 3 - Enter 6-digit code.",
  "Step 4 - Backup codes saved.",
  "Step 5 - Linked device generates codes for login.",
];

const downloadApps = [
  "Google authenticator",
  "Microsoft authenticator",
  "Authy",
  "Duo Mobile",
];

function LearnRow({ icon: Icon, title, children }) {
  return (
    <div className="account-security-learn-row">
      <span className="account-security-learn-icon">
        <Icon width={16} height={16} />
      </span>
      <div className="account-security-learn-text">
        <div className="account-security-learn-title">{title}</div>
        {children}
      </div>
    </div>
  );
}

function resolveMaskedPasswordChange(prev, nextMasked, cursorEnd) {
  const cursor = cursorEnd ?? nextMasked.length;
  const suffixLen = Math.max(0, nextMasked.length - cursor);
  const suffix = suffixLen > 0 ? prev.slice(prev.length - suffixLen) : "";
  const head = nextMasked.slice(0, cursor);
  const firstNonStar = head.search(/[^*]/);

  if (firstNonStar !== -1) {
    return prev.slice(0, firstNonStar) + head.slice(firstNonStar) + suffix;
  }

  const delta = nextMasked.length - prev.length;
  if (delta > 0) {
    const prefixLen = Math.max(0, cursor - delta);
    return prev.slice(0, prefixLen) + "*".repeat(delta) + suffix;
  }

  return prev.slice(0, cursor) + suffix;
}

const DEFAULT_SESSIONS = [
  {
    id: "mock-current",
    device: "MacBook Pro — Chrome",
    detail: "Pune, India · Now",
    icon: Laptop,
    current: true,
  },
  {
    id: "mock-mobile",
    device: "iPhone 15 — Safari",
    detail: "Pune, India · 2 hours ago",
    icon: Smartphone,
  },
  {
    id: "mock-desktop",
    device: "Windows PC — Edge",
    detail: "Mumbai, India · 3 days ago",
    icon: Monitor,
  },
];

function inferDeviceIcon(label = "") {
  const lower = String(label).toLowerCase();
  if (/iphone|ipad|android|mobile|ios|tablet/.test(lower)) return Smartphone;
  if (/macbook|macintosh|mac os|chromebook|cros|laptop/.test(lower)) return Laptop;
  if (/windows|linux|desktop|\bpc\b/.test(lower)) return Monitor;
  return Laptop;
}

function parseUserAgentInfo(ua = "") {
  const source = String(ua || "");
  if (!source.trim()) return { os: "", browser: "" };

  let os = "";
  if (/iphone/i.test(source)) os = "iPhone";
  else if (/ipad/i.test(source)) os = "iPad";
  else if (/android/i.test(source)) os = "Android Mobile";
  else if (/macintosh|mac os x|macbook/i.test(source)) os = "MacBook";
  else if (/cros/i.test(source)) os = "Chromebook";
  else if (/windows/i.test(source)) os = "Windows PC";
  else if (/linux/i.test(source)) os = "Linux PC";

  let browser = "";
  if (/edg(?:e|a|ios)?\//i.test(source)) browser = "Edge";
  else if (/opr\/|opera/i.test(source)) browser = "Opera";
  else if (/samsungbrowser\//i.test(source)) browser = "Samsung Internet";
  else if (/crios\/|chrome\//i.test(source)) browser = "Chrome";
  else if (/fxios\/|firefox\//i.test(source)) browser = "Firefox";
  else if (/safari\//i.test(source)) browser = "Safari";

  return { os, browser };
}

function formatSessionDeviceLabel(device, userAgent, idx) {
  const rawDevice = String(device || "").trim();
  const rawUa = String(userAgent || "").trim();
  const isRawUaString = /mozilla\/|applewebkit|gecko\/|trident\//i.test(rawDevice);
  const isPlaceholder = !rawDevice || /^(device|unknown)$/i.test(rawDevice);

  const { os, browser } = parseUserAgentInfo(
    rawUa || (isRawUaString ? rawDevice : "")
  );

  if (!isPlaceholder && !isRawUaString) {
    if (browser && !rawDevice.toLowerCase().includes(browser.toLowerCase())) {
      return `${rawDevice} · ${browser}`;
    }
    return rawDevice;
  }

  if (os && browser) return `${os} · ${browser}`;
  if (os) return os;
  if (browser) return browser;
  return `Session ${idx + 1}`;
}

function formatSessionTimestamp(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapServerSession(session, idx) {
  const deviceLabel = formatSessionDeviceLabel(
    session?.device,
    session?.user_agent,
    idx
  );
  const isCurrent = Boolean(session?.is_current);
  const when = isCurrent
    ? "Now"
    : formatSessionTimestamp(session?.last_active_at || session?.created_at);
  const detail =
    [session?.ip_address, when].filter(Boolean).join(" · ") || "Active session";

  return {
    id: session?.id || `session-${idx}`,
    device: deviceLabel,
    detail,
    icon: inferDeviceIcon(
      `${deviceLabel} ${session?.device || ""} ${session?.user_agent || ""}`
    ),
    current: isCurrent,
  };
}

export default function AccountSecurity() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, logout } = useAuth();
  const twoFactorEnabled = Boolean(user?.two_factor_enabled);
  const [smsBackup, setSmsBackup] = useState(false);
  const [email, setEmail] = useState(
    () => cachedAccountSecurity?.email || user?.email || "arjun.mehta@gmail.com"
  );
  const [emailVerified, setEmailVerified] = useState(() =>
    typeof cachedAccountSecurity?.emailVerified === "boolean"
      ? cachedAccountSecurity.emailVerified
      : true
  );
  const [emailError, setEmailError] = useState("");
  const emailTouchedRef = useRef(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [initialLoading, setInitialLoading] = useState(
    () => settingsApi.hasValidToken() && !cachedAccountSecurity
  );
  const [sessions, setSessions] = useState(() => {
    if (!settingsApi.hasValidToken()) return DEFAULT_SESSIONS;
    return cachedAccountSecurity?.sessions || [];
  });
  const [revokingSessionId, setRevokingSessionId] = useState(null);
  const [revokingOthers, setRevokingOthers] = useState(false);

  useEffect(() => {
    if (user?.email && !emailTouchedRef.current) {
      setEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!settingsApi.hasValidToken()) {
      setInitialLoading(false);
      return;
    }
    let active = true;
    if (!cachedAccountSecurity) setInitialLoading(true);

    Promise.allSettled([
      settingsApi.getAccountSettings(),
      settingsApi.getSessions(),
    ])
      .then(([accountRes, sessionsRes]) => {
        if (!active) return;
        let nextEmail =
          cachedAccountSecurity?.email || user?.email || "arjun.mehta@gmail.com";
        let nextEmailVerified = cachedAccountSecurity?.emailVerified ?? true;
        let nextSessions = cachedAccountSecurity?.sessions || [];

        if (accountRes.status === "fulfilled" && accountRes.value) {
          if (accountRes.value.email) {
            nextEmail = accountRes.value.email;
            if (!emailTouchedRef.current) setEmail(nextEmail);
          }
          if (typeof accountRes.value.email_verified === "boolean") {
            nextEmailVerified = accountRes.value.email_verified;
            setEmailVerified(nextEmailVerified);
          }
        }
        if (
          sessionsRes.status === "fulfilled" &&
          Array.isArray(sessionsRes.value?.sessions)
        ) {
          nextSessions = sessionsRes.value.sessions.map(mapServerSession);
          setSessions(nextSessions);
        }

        setCachedAccountSecurity({
          email: nextEmail,
          emailVerified: nextEmailVerified,
          sessions: nextSessions,
        });
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const makeMaskedPasswordProps = (val, setVal, fieldKey, visible = false) => ({
    type: "text",
    autoComplete: "off",
    spellCheck: false,
    value: visible ? val : "*".repeat(val.length),
    onCopy: (e) => {
      if (!visible) e.preventDefault();
    },
    onChange: (e) => {
      if (visible) {
        setVal(e.target.value);
      } else {
        const target = e.target;
        const cursor = target.selectionEnd ?? target.value.length;
        setVal(resolveMaskedPasswordChange(val, target.value, cursor));
        requestAnimationFrame(() => {
          if (document.activeElement === target) {
            target.setSelectionRange(cursor, cursor);
          }
        });
      }
      setPasswordErrors((prev) => ({ ...prev, [fieldKey]: "" }));
    },
  });

  const handleUpdatePassword = async () => {
    const errors = {};

    if (!currentPassword.trim()) {
      errors.currentPassword = "Current password is required.";
    }

    if (!newPassword.trim()) {
      errors.newPassword = "New password is required.";
    } else if (newPassword === currentPassword) {
      errors.newPassword = "New password must be different from current password.";
    } else if (newPassword.length < 8) {
      errors.newPassword = "New password must be at least 8 characters.";
    } else if (newPassword.length > 72) {
      errors.newPassword = "New password must be at most 72 characters.";
    }

    if (!confirmPassword.trim()) {
      errors.confirmPassword = "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword =
        "New password and confirmation password do not match.";
    }

    setPasswordErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      dispatch(showSnackbar({ message: firstError, type: "error" }));
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await settingsApi.updateAccountPassword({
        password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      if (res?.status >= 400) {
        const errDetail = res?.errors?.[0]?.message || res?.detail || res?.message || "";
        if (res.status === 401 || /incorrect|invalid|wrong.*password/i.test(errDetail)) {
          setPasswordErrors((prev) => ({ ...prev, currentPassword: "Old password is incorrect." }));
          dispatch(showSnackbar({ message: "Old password is incorrect.", type: "error" }));
          return;
        }
        dispatch(showSnackbar({ message: errDetail || "Failed to update password.", type: "error" }));
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordErrors({});

      dispatch(
        showSnackbar({
          message: res?.message || "Password changed successfully",
          type: "success",
        })
      );
    } catch (err) {
      const errorMsg = err?.message || "Failed to update password.";
      dispatch(showSnackbar({ message: errorMsg, type: "error" }));
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleChangeEmailClick = () => {
    dispatch(
      showSnackbar({
        message: "Email change is coming soon.",
        type: "info",
      })
    );
  };

  const handleSignOut = async () => {
    setCachedAccountSecurity(null);
    try {
      await logout();
    } finally {
      dispatch(
        showSnackbar({
          message: "You have been signed out.",
          type: "info",
        })
      );
      navigate("/login");
    }
  };
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);
  const [manage2FAOpen, setManage2FAOpen] = useState(false);

  const refreshSessions = async () => {
    if (!settingsApi.hasValidToken()) return;
    try {
      const sessionsRes = await settingsApi.getSessions();
      if (Array.isArray(sessionsRes?.sessions)) {
        const mapped = sessionsRes.sessions.map(mapServerSession);
        setSessions(mapped);
        setCachedAccountSecurity((prev) =>
          prev ? { ...prev, sessions: mapped } : prev
        );
      }
    } catch (err) {
      // Keep current filtered state if refetch temporarily fails
    }
  };

  const handleRevokeSession = async (sessionId) => {
    if (!sessionId || revokingSessionId) return;
    setRevokingSessionId(sessionId);
    try {
      const isLiveSession =
        settingsApi.hasValidToken() && !String(sessionId).startsWith("mock-");
      if (isLiveSession) {
        await settingsApi.revokeSession(sessionId);
      }
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== sessionId);
        setCachedAccountSecurity((cached) =>
          cached ? { ...cached, sessions: next } : cached
        );
        return next;
      });
      if (isLiveSession) {
        await refreshSessions();
      }
      dispatch(
        showSnackbar({
          message: "Session revoked successfully.",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        showSnackbar({
          message: err?.message || "Failed to revoke session.",
          type: "error",
        })
      );
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleSignOutOtherSessions = async () => {
    const hasOthers = sessions.some((s) => !s.current);
    if (!hasOthers || revokingOthers) return;
    setRevokingOthers(true);
    try {
      const hasToken = settingsApi.hasValidToken();
      if (hasToken) {
        await settingsApi.signOutOtherSessions();
      }
      setSessions((prev) => {
        const next = prev.filter((s) => s.current);
        setCachedAccountSecurity((cached) =>
          cached ? { ...cached, sessions: next } : cached
        );
        return next;
      });
      if (hasToken) {
        await refreshSessions();
      }
      dispatch(
        showSnackbar({
          message: "Signed out of all other sessions.",
          type: "success",
        })
      );
    } catch (err) {
      dispatch(
        showSnackbar({
          message: err?.message || "Failed to sign out of other sessions.",
          type: "error",
        })
      );
    } finally {
      setRevokingOthers(false);
    }
  };

  if (initialLoading) {
    return (
      <DashboardLayout containerClass="settings-layout-collapsed-nav account-security-layout">
        <div className="settings-scroll-area" style={{ display: "flex", flexDirection: "column" }}>
          <main className="settings-container account-security-container" style={{ flex: 1, display: "flex", flexDirection: "column", width: "100%" }}>
            <Cards variant="base" className="settings-section account-security-section" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader />
            </Cards>
          </main>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      containerClass="settings-layout-collapsed-nav account-security-layout"
      activeSettingsTab="account-security"
    >
      <div className="settings-scroll-area">
        <main className="settings-container account-security-container">
          <header className="settings-header">
            <h1 className="settings-page-title">Account &amp; Security</h1>
            <p className="settings-page-subtitle">
              Manage your login credentials, two-factor authentication, and
              active sessions.
            </p>
          </header>

          <Cards
            variant="base"
            className="settings-section account-security-section"
            padding="24px 28px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Email Address</h2>
              <p className="settings-section-desc">
                Your login email and where we send important notifications.
              </p>
            </div>
            <div className="settings-form-grid account-security-grid">
              <div className="settings-label">
                <div>Current Email</div>
                <p className="settings-caption">
                  <span className="account-security-verified">
                    {emailVerified ? "Verified" : "Unverified"}
                  </span>
                </p>
              </div>
              <div className="account-security-field-control">
                <div className="account-security-inline-control">
                  <TextInput
                    value={email}
                    maxLength={100}
                    disabled
                    error={emailError}
                    onChange={(e) => {
                      emailTouchedRef.current = true;
                      const value = e.target.value;
                      setEmail(value);

                      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                      if (value && !emailPattern.test(value)) {
                        setEmailError("Enter a valid email address");
                      } else {
                        setEmailError("");
                      }
                    }}
                    className="settings-input account-security-email-input"
                  />
                  <SecondaryButton
                    text="Change Email"
                    onClick={handleChangeEmailClick}
                  />
                </div>
              </div>
            </div>
          </Cards>

          <Cards
            variant="base"
            className="settings-section account-security-section"
            padding="24px 28px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Password</h2>
              <p className="settings-section-desc">
                Use a strong, unique password for your TechGuild account.
              </p>
            </div>
            <div className="settings-form-grid account-security-grid">
              <div className="settings-label">
                <div>Current Password</div>
              </div>
              <div className="account-security-field-control">
                <div className="account-security-password-input">
                  <TextInput
                    {...makeMaskedPasswordProps(
                      currentPassword,
                      setCurrentPassword,
                      "currentPassword",
                      showCurrentPassword
                    )}
                    error={passwordErrors.currentPassword}
                    className="settings-input"
                  />
                  <button
                    type="button"
                    className="account-security-password-visibility"
                    aria-label={
                      showCurrentPassword
                        ? "Hide current password"
                        : "Show current password"
                    }
                    aria-pressed={showCurrentPassword}
                    onClick={() =>
                      setShowCurrentPassword((visible) => !visible)
                    }
                  >
                    {showCurrentPassword ? (
                      <EyeOff width={14} height={14} />
                    ) : (
                      <Eye width={14} height={14} />
                    )}
                  </button>
                </div>
              </div>
              <div className="settings-label">
                <div>New Password</div>
              </div>
              <div className="account-security-field-control">
                <TextInput
                  type="text"
                  autoComplete="new-password"
                  value={newPassword}
                  error={passwordErrors.newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
                  }}
                  className="settings-input"
                />
              </div>
              <div className="settings-label">
                <div>Confirm Password</div>
              </div>
              <div className="account-security-field-control">
                <TextInput
                  type="text"
                  autoComplete="new-password"
                  value={confirmPassword}
                  error={passwordErrors.confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  className="settings-input"
                />
              </div>
            </div>
            <div className="account-security-actions">
              <PrimaryButton
                loading={passwordLoading}
                loaderSize={16}
                text="Update Password"
                className="account-security-primary-button"
                disabled={passwordLoading}
                onClick={handleUpdatePassword}
              />
            </div>
          </Cards>

          <Cards
            variant="base"
            className="settings-section account-security-section"
            padding="24px 28px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Two-Factor Authentication</h2>
              <p className="settings-section-desc">
                Add an extra layer of security to your account.
              </p>
            </div>
            <div className="account-security-setting-row">
              <div className="account-security-left-group">
                <div>
                  <div className="account-security-row-title">
                    Authenticator App
                  </div>
                  <p>Use Google Authenticator or Authy</p>
                </div>
                <span className="account-security-enabled">
                  {twoFactorEnabled ? (
                    <>
                      <CircleCheck width={13} height={13} /> Enabled
                    </>
                  ) : (
                    <>
                      <Lock width={13} height={13} /> Not Enabled
                    </>
                  )}
                </span>
              </div>
              <div className="account-security-row-action">
                <SecondaryButton
                  text="Manage"
                  onClick={() => setManage2FAOpen(true)}
                />
              </div>
            </div>

            <div className="account-security-learn-wrap">
              <button
                type="button"
                className="account-security-learn-toggle"
                aria-expanded={learnMoreOpen}
                aria-controls="account-security-learn-content"
                onClick={() => setLearnMoreOpen((open) => !open)}
              >
                <span>Learn about two factor authentication</span>
                <ArrowDown
                  width={20}
                  height={20}
                  className="account-security-learn-chevron"
                />
              </button>

              {learnMoreOpen && (
                <div
                  id="account-security-learn-content"
                  className="account-security-learn-content"
                >
                  <LearnRow icon={ShieldAlert} title="What is 2FA?">
                    <p>2FA adds an extra layer of security to your account.</p>
                  </LearnRow>
                  <LearnRow icon={UserLock} title="Why use 2FA?">
                    <p>
                      Protects your account even if your password is stolen.
                    </p>
                  </LearnRow>
                  <LearnRow icon={MonitorSpeaker} title="How it works?">
                    <div className="account-security-learn-steps">
                      {authenticatorSteps.map((step, index) => (
                        <Fragment key={step}>
                          {index > 0 && (
                            <span className="account-security-learn-arrow">
                              &rarr;
                            </span>
                          )}
                          <span>{step}</span>
                        </Fragment>
                      ))}
                    </div>
                  </LearnRow>
                  <LearnRow icon={RectangleVertical} title="Apps you can use :">
                    <p>
                      Google authenticator, microsoft authenticator, authy, duo
                      mobile
                    </p>
                  </LearnRow>
                  <LearnRow icon={TvMinimal} title="Set-up Process :">
                    <div className="account-security-learn-list">
                      {setupSteps.map((step) => (
                        <p key={step}>{step}</p>
                      ))}
                    </div>
                  </LearnRow>
                  <LearnRow
                    icon={RectangleVertical}
                    title="Download Authenticator Apps :"
                  >
                    <div className="account-security-learn-apps">
                      {downloadApps.map((app) => (
                        <span className="account-security-learn-app" key={app}>
                          <span className="account-security-learn-app-icon">
                            <Smartphone width={12} height={12} />
                          </span>
                          <span className="account-security-learn-app-name">
                            {app}
                          </span>
                        </span>
                      ))}
                    </div>
                  </LearnRow>
                </div>
              )}
            </div>

            <div className="account-security-setting-row">
              <div className="account-security-left-group">
                <div>
                  <div className="account-security-row-title">SMS Backup</div>
                  <p>Receive a one-time code by SMS</p>
                </div>
                <Toggle
                  active={smsBackup}
                  onChange={() => setSmsBackup((enabled) => !enabled)}
                  ariaLabel="Enable SMS backup"
                />
              </div>
              <div className="account-security-row-action">
                <SecondaryButton text="Setup" />
              </div>
            </div>
          </Cards>

          <Cards
            variant="base"
            className="settings-section account-security-section"
            padding="24px 28px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Active Sessions</h2>
              <p className="settings-section-desc">
                Devices currently logged in to your account.
              </p>
            </div>
            <div className="account-security-sessions">
              {sessions.length === 0 ? (
                <div className="account-security-session">
                  <span className="text-muted small">No active sessions found.</span>
                </div>
              ) : (
                sessions.map(
                  ({ id, device, detail, icon: SessionIcon, current }) => (
                    <div className="account-security-session" key={id || device}>
                      <div className="account-security-device">
                        <span className="account-security-device-icon">
                          <SessionIcon width={16} height={16} />
                        </span>
                        <span>
                          <b>{device}</b>
                          <small>{detail}</small>
                        </span>
                      </div>
                      {current ? (
                        <span className="account-security-current">Current</span>
                      ) : (
                        <SecondaryButton
                          loading={revokingSessionId === id}
                          loaderSize={14}
                          text="Revoke"
                          className="account-security-revoke"
                          disabled={revokingSessionId === id || revokingOthers}
                          onClick={() => handleRevokeSession(id)}
                        />
                      )}
                    </div>
                  )
                )
              )}
            </div>
            <button
              type="button"
              className="account-security-revoke account-security-signout-others"
              disabled={revokingOthers || !sessions.some((s) => !s.current)}
              onClick={handleSignOutOtherSessions}
              style={{ position: "relative" }}
            >
              <span style={{ visibility: revokingOthers ? "hidden" : "visible" }}>Sign out of all other sessions</span>
              {revokingOthers && (
                <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                  <Loader size={16} />
                </span>
              )}
            </button>
          </Cards>

          <Cards
            variant="base"
            className="account-security-signout"
            padding="20px 28px"
          >
            <div className="account-security-signout-content">
              <div>
                <h2>Sign Out</h2>
                <p>You will be signed out of this device immediately.</p>
              </div>
              <SecondaryButton
                text="Sign Out"
                icon={<LogOut width={14} height={14} />}
                className="account-security-signout-button"
                onClick={handleSignOut}
              />
            </div>
          </Cards>
        </main>
      </div>
      <AccountSecurity2FA
        open={manage2FAOpen}
        onClose={() => setManage2FAOpen(false)}
        enabled={twoFactorEnabled}
      />
    </DashboardLayout>
  );
}