// [TechGuild Update: 21-09-2026] Individual profile settings & getMyProfile sync
import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import {
  DashboardLayout,
  Cards,
  Toggle,
  TextInput,
  PrimaryButton,
  SecondaryButton,
} from "@/Components";
import { useAuth } from "@/context/AuthContext";
import { profileApi } from "@/services/api";
import { showSnackbar } from "@/store";
import "@/flows/shared/settings/settings.css";
import "./ProfileSetting.css";

export default function ProfileSetting() {
  const dispatch = useDispatch();
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);
  // Tracks fields the user has typed in, so a slow API response on
  // fresh reload never clobbers their keystrokes.
  const touchedRef = useRef(new Set());
  const markTouched = (key) => touchedRef.current.add(key);

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form State
  const [errors, setErrors] = useState({});
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("");
  const [languages, setLanguages] = useState("");
  const [bio, setBio] = useState("");
  const [website, setWebsite] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [hoursPerWeek, setHoursPerWeek] = useState("40");
  const savedAvailabilityRef = useRef(null);

  // Fetch live profile from backend API.
  // Skips fields the user already edited (unless force=true, e.g. Cancel),
  // so a late response on fresh reload can't wipe typed input.
  // NOTE: inputs are intentionally never disabled while loading, so the
  // form is always interactive even if the API is slow or fails.
  const fetchProfileData = async (force = false) => {
    const apply = (key, setter, value) => {
      if (value === undefined || value === null || value === "") return;
      if (force || !touchedRef.current.has(key)) setter(value);
    };

    try {
      const res = await profileApi.getMyProfile();
      const profile = res?.individual || {};

      if (profile) {
        apply("headline", setHeadline, profile.headline);
        apply("bio", setBio, profile.bio);
        apply("website", setWebsite, profile.portfolio_url);
        apply("avatarUrl", setAvatarUrl, profile.avatar_url);
        apply("timezone", setTimezone, profile.timezone);
        apply("languages", setLanguages, profile.preferred_language);
        if (
          profile.availability &&
          (force || !touchedRef.current.has("isAvailable"))
        ) {
          savedAvailabilityRef.current = profile.availability;
          setIsAvailable(profile.availability !== "unavailable");
        }
        if (
          profile.hours_per_week !== undefined &&
          profile.hours_per_week !== null &&
          String(profile.hours_per_week) !== "" &&
          (force || !touchedRef.current.has("hoursPerWeek"))
        ) {
          setHoursPerWeek(String(profile.hours_per_week));
        }

        const cityCountry = [profile.city, profile.country].filter(Boolean).join(", ");
        apply("location", setLocation, cityCountry);
      }

      const initialName =
        user?.name ||
        (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "") ||
        (user?.email ? user.email.split("@")[0] : "");
      apply("fullName", setFullName, initialName);
      apply(
        "username",
        setUsername,
        user?.username || (user?.email ? user.email.split("@")[0] : "")
      );
    } catch (err) {
      console.warn("Could not fetch profile from API, using auth session:", err);
      const initialName =
        user?.name ||
        (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "") ||
        (user?.email ? user.email.split("@")[0] : "");
      apply("fullName", setFullName, initialName);
      apply(
        "username",
        setUsername,
        user?.username || (user?.email ? user.email.split("@")[0] : "")
      );
    }
  };

  useEffect(() => {
    fetchProfileData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auth session can resolve after mount on fresh reload — fill name /
  // username then, unless the user already typed something.
  useEffect(() => {
    if (!user) return;
    if (!touchedRef.current.has("fullName")) {
      const initialName =
        user?.name ||
        (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "") ||
        (user?.email ? user.email.split("@")[0] : "");
      if (initialName) setFullName(initialName);
    }
    if (!touchedRef.current.has("username")) {
      const initialUsername =
        user?.username || (user?.email ? user.email.split("@")[0] : "");
      if (initialUsername) setUsername(initialUsername);
    }
  }, [user]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    try {
      const res = await profileApi.uploadAvatar(file);
      const uploadedUrl = res?.avatar_url || res?.url || URL.createObjectURL(file);
      setAvatarUrl(uploadedUrl);
      updateUser({ avatar: uploadedUrl });
      dispatch(showSnackbar({ message: "Profile photo uploaded successfully!", type: "success" }));
    } catch (err) {
      console.error("Failed to upload avatar:", err);
      // Local preview fallback
      const localUrl = URL.createObjectURL(file);
      setAvatarUrl(localUrl);
      updateUser({ avatar: localUrl });
      dispatch(showSnackbar({ message: "Avatar preview updated.", type: "info" }));
    } finally {
      setUploadingPhoto(false);
      // reset input so the same file can be picked again
      if (e.target) e.target.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    try {
      await profileApi.deleteAvatar();
    } catch {
      // ignore
    }
    setAvatarUrl("");
    updateUser({ avatar: null });
    dispatch(showSnackbar({ message: "Profile photo removed.", type: "info" }));
  };

  const validateProfile = () => {
    const newErrors = {};

    // 1. Full Name validation
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      newErrors.fullName = "Enter your full name";
    } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(trimmedName)) {
      newErrors.fullName = "Use letters and spaces only";
    } else if (trimmedName.length > 500) {
      newErrors.fullName = "Full name cannot exceed 500 characters";
    }

    // 2. Professional Headline validation
    const trimmedHeadline = headline.trim();
    if (trimmedHeadline.length > 500) {
    newErrors.headline = "Headline cannot exceed 500 characters";
    } else if (!/^[A-Za-z0-9 ., '&()/-]*$/.test(trimmedHeadline)) {
      newErrors.headline = "Special characters are not allowed";
    }

    // 3. Website / Portfolio validation
    const trimmedWebsite = website.trim();
    const urlPattern = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/[^\s]*)?$/;
    if (trimmedWebsite && !urlPattern.test(trimmedWebsite)) {
      newErrors.website = "Enter a valid website URL";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveChanges = async () => {
    if (!validateProfile()) return;
    setSaving(true);
    try {
      const [city = "", country = ""] = location.split(",").map((s) => s.trim());
      const mappedAvailability = !isAvailable
        ? null
        : savedAvailabilityRef.current === "contract"
          ? "contract"
          : Number(hoursPerWeek) >= 30
            ? "full-time"
            : "part-time";

      await profileApi.saveIndividualProfile(
        {
          headline,
          bio,
          portfolio_url: website,
          timezone,
          preferred_language: languages,
          city,
          country,
          availability: mappedAvailability,
        },
        true
      );

      // Update auth context so headers, navbar, and layouts immediately show the live name & details
      updateUser({
        name: fullName,
        username,
        headline,
        location,
        timezone,
        avatar: avatarUrl || (fullName ? fullName.charAt(0).toUpperCase() : "U"),
      });

      dispatch(
        showSnackbar({
          message: "Profile updated and saved to API successfully!",
          type: "success",
        })
      );
    } catch (err) {
      console.error("Save profile error:", err);
      // Still update local context so user experience is not blocked
      updateUser({
        name: fullName,
        username,
        headline,
        location,
        timezone,
      });
      dispatch(
        showSnackbar({
          message: err?.message || "Profile updated locally.",
          type: "info",
        })
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Revert counts as an explicit reset: clear typed-field guards and
    // force-fill from the API.
    touchedRef.current.clear();
    fetchProfileData(true);
    dispatch(showSnackbar({ message: "Changes reverted.", type: "info" }));
  };

  const initials = fullName
    ? fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <DashboardLayout
      activeSettingsTab="profile"
      containerClass="settings-layout-collapsed-nav profile-settings-layout"
    >
      <div className="settings-scroll-area">
        <div className="settings-container profile-settings-container">
          <header className="settings-header">
            <h1 className="settings-page-title">Profile</h1>
            <p className="settings-page-subtitle">
              Control how you appear to clients and collaborators on TechGuild.
            </p>
          </header>
          <Cards
            variant="base"
            className="settings-section profile-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Personal Information</h2>
              <p className="settings-section-desc">
                Update your name, headline, and public-facing details.
              </p>
            </div>
            <div className="settings-form-grid">
              <div className="settings-label">
                <div>Full Name</div>
              </div>
              <div>
                <TextInput
                  id="fullName"
                  value={fullName}
                  maxLength={500}
                  error={errors.fullName || ""}
                  onChange={(e) => {
                    markTouched("fullName");
                    setFullName(e.target.value);
                    if (!/^[A-Za-z ]*$/.test(e.target.value)) { 
                      setErrors((prev) => ({ 
                        ...prev, 
                        fullName: "Use letters and spaces only" 
                      }));
                    } else {
                      setErrors((prev) => ({ 
                        ...prev, 
                        fullName: "" 
                      }));
                    }
                  }}
                  placeholder="Full Name"
                />
              </div>
              <div className="settings-label pt-2">
                <div>Profile Photo</div>
              </div>
              <div>
                <div className="settings-photo-container">
                  <div
                    className="settings-avatar-large"
                    aria-label={fullName || "User Profile"}
                    style={
                      avatarUrl
                        ? {
                            backgroundImage: `url(${avatarUrl})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                            color: "transparent",
                          }
                        : {}
                    }
                  >
                    {!avatarUrl && initials}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    accept="image/*"
                    onChange={handlePhotoUpload}
                  />
                  <div className="settings-photo-actions">
                    <SecondaryButton
                      text={uploadingPhoto ? "Uploading..." : "Upload Photo"}
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                    />
                    <button
                      type="button"
                      className="profile-remove-button"
                      onClick={handleRemovePhoto}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
              <div className="settings-label">
                <div>Bio</div>
                <p className="settings-caption">Shown on your public profile</p>
              </div>
              <div>
                <TextInput
                  id="bio"
                  className="profile-bio-input"
                  inputClassName="profile-bio-input-field"
                  value={bio}
                  onChange={(e) => {
                    markTouched("bio");
                    setBio(e.target.value);
                  }}
                  placeholder="Tell clients and guild members about your experience and skills..."
                />
              </div>
              <div className="settings-label">
                <div>Professional Headline</div>
              </div>
              <div>
                <TextInput
                  id="headline"
                  value={headline}
                  maxLength={500}
                  error={errors.headline || ""}
                  onChange={(e) => {
                    markTouched("headline");
                    setHeadline(e.target.value);
                    if (!/^[A-Za-z0-9 ., '&()/-]*$/.test(e.target.value)) {
                      setErrors((prev) => ({
                        ...prev,
                        headline: "Special characters are not allowed",
                      }));
                    } else {
                      setErrors((prev) => ({
                        ...prev,
                        headline: "",
                      }));
                    }
                  }}
                  placeholder="Professional Headline"
                />
              </div>
              <div className="settings-label">
                <div>Username</div>
                <p className="settings-caption">techguild.com/u/{username || "username"}</p>
              </div>
              <div>
                <TextInput
                  id="username"
                  value={username}
                  onChange={(e) => {
                    markTouched("username");
                    setUsername(e.target.value);
                  }}
                  placeholder="Username"
                />
              </div>
              <div className="settings-label">
                <div>Languages</div>
                <p className="settings-caption">Languages you can communicate in</p>
              </div>
              <div>
                <TextInput
                  id="languages"
                  value={languages}
                  onChange={(e) => {
                    markTouched("languages");
                    setLanguages(e.target.value);
                  }}
                  placeholder="Languages"
                />
              </div>
              <div className="settings-label">
                <div>Location</div>
              </div>
              <div>
                <TextInput
                  id="location"
                  value={location}
                  onChange={(e) => {
                    markTouched("location");
                    setLocation(e.target.value);
                  }}
                  placeholder="Location"
                />
              </div>
              <div className="settings-label">
                <div>Timezone</div>
              </div>
              <div>
                <TextInput
                  id="timezone"
                  value={timezone}
                  onChange={(e) => {
                    markTouched("timezone");
                    setTimezone(e.target.value);
                  }}
                  placeholder="Timezone"
                />
              </div>
              <div className="settings-label">
                <div>Website / Portfolio</div>
              </div>
              <div>
                <TextInput
                  id="website"
                  value={website}
                  error={errors.website || ""}
                  onChange={(e) => {
                    markTouched("website");
                    setWebsite(e.target.value);
                    const urlPattern = /^(https?:\/\/)?(www\.)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/[^\s]*)?$/;
                    if (e.target.value.trim() && !urlPattern.test(e.target.value.trim())) {
                      setErrors((prev) => ({
                        ...prev,
                        website: "Enter a valid website URL",
                      }));
                    } else {
                      setErrors((prev) => ({
                        ...prev,
                        website: "",
                      }));
                    }
                  }}
                  placeholder="Website / Portfolio"
                />
              </div>
            </div>
            <div className="settings-actions">
              <SecondaryButton
                text="Cancel"
                className="settings-btn-secondary"
                onClick={handleCancel}
                disabled={saving}
              />
              <PrimaryButton
                text={saving ? "Saving..." : "Save Changes"}
                className="settings-btn-primary"
                onClick={handleSaveChanges}
                disabled={saving}
              />
            </div>
          </Cards>
          <Cards
            variant="base"
            className="settings-section profile-settings-section availability-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Availability</h2>
              <p className="settings-section-desc">
                Let clients know when you are open to new work.
              </p>
            </div>
            <div className="settings-form-grid align-center">
              <div className="settings-label">
                <div>Availability Status</div>
              </div>
              <div>
                <div className="settings-toggle-container">
                  <Toggle
                    active={isAvailable}
                    size="lg"
                    ariaLabel="Available for work"
                    onClick={() => {
                      markTouched("isAvailable");
                      setIsAvailable((prev) => !prev);
                    }}
                  />
                  <span className="settings-status-text available">
                    {isAvailable ? "Available for Work" : "Currently Unavailable"}
                  </span>
                </div>
              </div>
              <div className="settings-label">
                <div>Hours per Week</div>
                <p className="settings-caption">How many hours you can commit</p>
              </div>
              <div>
                <TextInput
                  id="hours"
                  value={hoursPerWeek}
                  onChange={(e) => {
                    markTouched("hoursPerWeek");
                    setHoursPerWeek(e.target.value);
                  }}
                  placeholder="Hours per Week"
                />
              </div>
            </div>
          </Cards>
        </div>
      </div>
    </DashboardLayout>
  );
}
