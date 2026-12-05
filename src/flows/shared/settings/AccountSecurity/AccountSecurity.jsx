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
} from "@/Components";
import { useAuth } from "@/context/AuthContext";
import { showSnackbar } from "@/store";
import { authApi } from "@/services/api";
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
import "./AccountSecurity.css";
import AccountSecurity2FA from "./AccountSecurity2FA";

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

export default function AccountSecurity() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, logout } = useAuth();
  const twoFactorEnabled = Boolean(user?.two_factor_enabled);
  const [smsBackup, setSmsBackup] = useState(false);
  const [email, setEmail] = useState(user?.email || "arjun.mehta@gmail.com");
  const [emailError, setEmailError] = useState("");
  const emailTouchedRef = useRef(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});

  // Auth session can resolve after mount on fresh reload — fill the email
  // then, unless the user already typed something.
  useEffect(() => {
    if (user?.email && !emailTouchedRef.current) {
      setEmail(user.email);
    }
  }, [user?.email]);

  const handleUpdatePassword = async () => {
    const errors = {};

    // 1. Validate current password
    if (!currentPassword.trim()) {
      errors.currentPassword = "Current password is required.";
    }

    // 2. Validate new password
    if (!newPassword.trim()) {
      errors.newPassword = "New password is required.";
    } else if (newPassword === currentPassword) {
      errors.newPassword = "New password must be different from current password.";
    } else if (newPassword.length < 8) {
      errors.newPassword = "New password must be at least 8 characters.";
    }

    // 3. Validate confirm password
    if (!confirmPassword.trim()) {
      errors.confirmPassword = "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword =
      "New password and confirmation password do not match.";
    }

    // 4. Store field errors
    setPasswordErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      dispatch(showSnackbar({ message: firstError, type: "error" }));
      return;
    }

    setPasswordLoading(true);
    try {
      // POST /auth/change-password with old_password and new_password
      const res = await authApi.changePassword({
        old_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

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
  const sessions = [
    {
      device: "MacBook Pro — Chrome",
      detail: "Pune, India · Now",
      icon: Laptop,
      current: true,
    },
    {
      device: "iPhone 15 — Safari",
      detail: "Pune, India · 2 hours ago",
      icon: Smartphone,
    },
    {
      device: "Windows PC — Edge",
      detail: "Mumbai, India · 3 days ago",
      icon: Monitor,
    },
  ];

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
                  <span className="account-security-verified">Verified</span>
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
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    error={passwordErrors.currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      setPasswordErrors((prev) => ({ ...prev, currentPassword: "",}));
                    }}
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
                  type="password"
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
                  type="password"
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
                text={passwordLoading ? "Updating Password..." : "Update Password"}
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
            {/* Authenticator App Row */}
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

            {/* Learn about 2FA dropdown (Figma Settings01 closed state) */}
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

              {/* Expanded content (Figma Settings02 expanded state) */}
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

            {/* SMS Backup Row */}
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
              {sessions.map(
                ({ device, detail, icon: SessionIcon, current }) => (
                  <div className="account-security-session" key={device}>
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
                        text="Revoke"
                        className="account-security-revoke"
                      />
                    )}
                  </div>
                ),
              )}
            </div>
            <button
              type="button"
              className="account-security-revoke account-security-signout-others"
            >
              Sign out of all other sessions
            </button>
          </Cards>

          <Cards
            variant="base"
            className="account-security-signout" padding="20px 28px">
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
