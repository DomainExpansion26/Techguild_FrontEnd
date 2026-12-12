// [TechGuild Update: 21-09-2026] Client profile settings & getMyProfile sync
import React, { useCallback, useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Info,
  ChevronDown,
} from "lucide-react";
import { DashboardLayout, Cards } from "@/Components";
import { useAuth } from "@/context/AuthContext";
import { profileApi, settingsApi } from "@/services/api";
import { showSnackbar } from "@/store";
import SettingsLoader from "@/flows/shared/settings/SettingsLoader";
import "@/flows/shared/settings/settings.css";
import "./ClientProfileSetting.css";

const INDUSTRY_OPTIONS = [
  "IT",
  "Software",
  "Fintech",
  "Healthcare",
  "Education",
  "Marketing",
  "Design",
  "Other",
];

let cachedClientProfile = null;

function Field({ label, children, className = "" }) {
  return (
    <>
      <div className={`settings-label ${className}`}>
        <div>{label}</div>
      </div>
      <div>{children}</div>
    </>
  );
}

function VerifiedStep({ label, verified }) {
  return (
    <span className="profile-verify-step">
      {verified ? (
        <CheckCircle2 size={16} className="profile-verify-icon verified" />
      ) : (
        <AlertCircle size={16} className="profile-verify-icon pending" />
      )}
      <span className="profile-verify-label">{label}</span>
    </span>
  );
}

export default function ClientProfileSetting() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const settingsBasePath = pathname.startsWith("/client-settings")
    ? "/client-settings"
    : "/client/settings";

  const [loading, setLoading] = useState(
    () => settingsApi.hasValidToken() && !cachedClientProfile
  );
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Form State (matches Figma "Settings 18" rows)
  const [companyName, setCompanyName] = useState(
    () => cachedClientProfile?.companyName || user?.name || ""
  );
  const [industry, setIndustry] = useState(
    () => cachedClientProfile?.industry || "IT"
  );
  const [logoUrl, setLogoUrl] = useState(
    () => cachedClientProfile?.logoUrl || ""
  );
  const [showTrustPoints, setShowTrustPoints] = useState(() =>
    typeof cachedClientProfile?.showTrustPoints === "boolean"
      ? cachedClientProfile.showTrustPoints
      : true
  );
  const [verification, setVerification] = useState(
    () =>
      cachedClientProfile?.verification || {
        email: true,
        phone: true,
        kyc: false,
      }
  );

  const userNameRef = useRef(user?.name || "");
  useEffect(() => {
    userNameRef.current = user?.name || "";
  }, [user?.name]);

  const fetchClientProfile = useCallback(
    async ({ isMounted = () => true, silent = false } = {}) => {
      if (!settingsApi.hasValidToken()) {
        if (userNameRef.current) setCompanyName(userNameRef.current);
        if (isMounted()) setLoading(false);
        return;
      }

      if (!silent) setLoading(true);
      try {
        const res = await profileApi.getProfile();
        if (!isMounted()) return;
        const client = res?.client || res?.data?.client || {};
        const profile = res?.data?.profile || res?.profile || {};

        const resolvedCompanyName =
          client.company_name || userNameRef.current || "";
        const resolvedIndustry = client.industry || "IT";
        const resolvedLogoUrl = client.logo_url || "";
        const resolvedVerification = {
          email: client.email_verified ?? profile.email_verified ?? true,
          phone: client.phone_verified ?? profile.phone_verified ?? true,
          kyc: client.kyc_verified ?? profile.kyc_verified ?? false,
        };
        const resolvedTrustPoints =
          typeof client.show_trust_points === "boolean"
            ? client.show_trust_points
            : true;

        cachedClientProfile = {
          companyName: resolvedCompanyName,
          industry: resolvedIndustry,
          logoUrl: resolvedLogoUrl,
          verification: resolvedVerification,
          showTrustPoints: resolvedTrustPoints,
        };

        if (resolvedCompanyName) setCompanyName(resolvedCompanyName);
        setIndustry(resolvedIndustry);
        setLogoUrl(resolvedLogoUrl);
        setVerification(resolvedVerification);
        setShowTrustPoints(resolvedTrustPoints);
      } catch (err) {
        console.warn("Could not load client profile:", err);
        if (isMounted() && userNameRef.current) {
          setCompanyName(userNameRef.current);
        }
      } finally {
        if (isMounted()) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    fetchClientProfile({
      isMounted: () => active,
      silent: Boolean(cachedClientProfile),
    });
    return () => {
      active = false;
    };
  }, [fetchClientProfile]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const res = await profileApi.uploadLogo(file);
      const url = res?.logo_url || res?.url || URL.createObjectURL(file);
      setLogoUrl(url);
      if (cachedClientProfile) cachedClientProfile.logoUrl = url;
      updateUser({ avatar: url });
      dispatch(showSnackbar({ message: "Company logo uploaded successfully!", type: "success" }));
    } catch (err) {
      console.error("Logo upload error:", err);
      const localUrl = URL.createObjectURL(file);
      setLogoUrl(localUrl);
      if (cachedClientProfile) cachedClientProfile.logoUrl = localUrl;
      updateUser({ avatar: localUrl });
      dispatch(showSnackbar({ message: "Logo preview updated.", type: "info" }));
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveLogo = async () => {
    if (!logoUrl) return;
    try {
      await profileApi.deleteLogo();
    } catch (err) {
      console.warn("Could not delete logo on server:", err);
    }
    setLogoUrl("");
    if (cachedClientProfile) cachedClientProfile.logoUrl = "";
    updateUser({ avatar: null });
  };

  const handleSaveChanges = async () => {
    const trimmedName = companyName.trim();
    if (!trimmedName) {
      dispatch(
        showSnackbar({
          message: "Company name is required.",
          type: "error",
        })
      );
      return;
    }

    setSaving(true);
    try {
      await profileApi.saveClientProfile({
        company_name: trimmedName,
        industry,
        logo_url: logoUrl || "",
        show_trust_points: showTrustPoints,
        phone: user?.phone || "+919999999999",
        project_types: ["fixed", "milestone"],
      }, true);

      cachedClientProfile = {
        companyName: trimmedName,
        industry,
        logoUrl: logoUrl || "",
        verification,
        showTrustPoints,
      };

      setCompanyName(trimmedName);
      updateUser({
        name: trimmedName,
        avatar: logoUrl || trimmedName.charAt(0).toUpperCase(),
      });

      dispatch(showSnackbar({
        message: "Company profile updated successfully!",
        type: "success",
      }));
    } catch (err) {
      console.error("Failed to save client profile:", err);
      setCompanyName(trimmedName);
      updateUser({ name: trimmedName });
      dispatch(showSnackbar({
        message: err?.message || "Company profile saved locally.",
        type: "info",
      }));
    } finally {
      setSaving(false);
    }
  };

  const verifiedCount = Object.values(verification).filter(Boolean).length;
  const verifiedPercent = Math.round((verifiedCount / 3) * 100);

  if (loading) {
    return (
      <SettingsLoader
        isLoading={loading}
        withinLayout
        containerClass="profile-settings-layout"
      />
    );
  }

  return (
    <DashboardLayout activeSettingsTab="profile" containerClass="settings-layout-collapsed-nav profile-settings-layout">
      <div className="settings-scroll-area">
        <div className="settings-container profile-settings-container">
          <header className="settings-header">
            <h1 className="settings-page-title">Profile</h1>
            <p className="settings-page-subtitle">
              Control how you appear to Freelancers and Agencies on TechGuild.
            </p>
          </header>

          <Cards className="settings-section profile-settings-section">
            <div className="settings-section-header">
              <h2 className="settings-section-title">Personal Information</h2>
              <p className="settings-section-desc">
                Update your logo, company name, and other details.
              </p>
            </div>

            <div className="settings-form-grid">
              <Field label="Logo" className="pt-2">
                <div className="settings-photo-container">
                  {logoUrl && (
                    <div
                      className="settings-avatar-large"
                      style={{ backgroundImage: `url(${logoUrl})`, backgroundSize: "cover", color: "transparent" }}
                    />
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    accept="image/*"
                    onChange={handleLogoUpload}
                  />
                  <div className="settings-photo-actions">
                    <button
                      type="button"
                      className="profile-upload-button"
                      disabled={uploadingLogo || loading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} />
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </button>
                    <button
                      type="button"
                      className="profile-remove-button"
                      onClick={handleRemoveLogo}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </Field>

              <div className="settings-divider" />
              <Field label="Company Name">
                <input
                  className="settings-input"
                  id="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Nexora Solutions"
                  disabled={loading}
                />
              </Field>

              <div className="settings-divider" />
              <Field label="Industry">
                <div className="settings-select-wrapper">
                  <select
                    className="settings-input settings-select"
                    id="industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    disabled={loading}
                  >
                    {INDUSTRY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="settings-select-icon" />
                </div>
              </Field>

              <div className="settings-divider" />
              <Field label="Verification Status">
                <div className="profile-verification">
                  <div className="profile-verification-progress">
                    <div className="profile-progress-track">
                      <div
                        className="profile-progress-fill"
                        style={{ width: `${verifiedPercent}%` }}
                      />
                    </div>
                    <span className="profile-progress-label">
                      {verifiedPercent}% Complete
                    </span>
                  </div>

                  <div className="profile-verification-steps">
                    <VerifiedStep label="Email Verified" verified={verification.email} />
                    <span className="profile-verify-connector" />
                    <VerifiedStep label="Phone Verified" verified={verification.phone} />
                    <span className="profile-verify-connector" />
                    <span className="profile-verify-step">
                      {verification.kyc ? (
                        <CheckCircle2 size={16} className="profile-verify-icon verified" />
                      ) : (
                        <AlertCircle size={16} className="profile-verify-icon pending" />
                      )}
                      <span className="profile-verify-label">KYC/ID Verification</span>
                      {!verification.kyc && (
                        <span className="profile-verify-not">Not Verified</span>
                      )}
                    </span>
                    {!verification.kyc && (
                      <button
                        type="button"
                        className="profile-verify-now"
                        onClick={() => navigate(`${settingsBasePath}/account-security`)}
                      >
                        Verify Now
                      </button>
                    )}
                  </div>

                  <div className="profile-verification-banner">
                    <Info size={13} />
                    Complete all steps for full account verification
                  </div>
                </div>
              </Field>

              <div className="settings-divider" />
              <Field label="Show Trust Points & Rank to Freelancers">
                <button
                  type="button"
                  role="switch"
                  aria-checked={showTrustPoints}
                  aria-label="Show Trust Points and Rank to Freelancers"
                  className={`profile-trust-toggle${showTrustPoints ? " is-on" : ""}`}
                  onClick={() => setShowTrustPoints((v) => !v)}
                >
                  <span className="profile-trust-knob" />
                </button>
              </Field>
            </div>
          </Cards>

          <div className="profile-footer-actions">
            <button
              type="button"
              className="settings-btn-secondary"
              onClick={() => fetchClientProfile({ silent: true })}
              disabled={saving || loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="settings-btn-primary"
              onClick={handleSaveChanges}
              disabled={saving || loading}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              className="settings-btn-primary"
              onClick={() => navigate(`${settingsBasePath}/account-security`)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}