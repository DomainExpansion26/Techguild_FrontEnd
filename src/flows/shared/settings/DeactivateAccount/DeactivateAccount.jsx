// Modules/Individual/Screen/Pages/Settings/DeactivateAccount/DeactivateAccount.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  DashboardLayout,
  Cards,
  Popup,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  Loader,
} from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { settingsApi } from "@/services/api";
import { showSnackbar } from "@/store";
import "../settings.css";
import "./DeactivateAccount.css";

export default function DeactivateAccount() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { logout } = useAuth();

  const [confirmMode, setConfirmMode] = useState(null); // "deactivate" | "delete" | null
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openConfirmModal = (mode) => {
    setConfirmMode(mode);
    setPassword("");
    setPasswordError("");
  };

  const closeConfirmModal = () => {
    if (submitting) return;
    setConfirmMode(null);
    setPassword("");
    setPasswordError("");
  };

  const handleConfirmAction = async (e) => {
    e?.preventDefault();
    if (!confirmMode || submitting) return;

    if (!password.trim()) {
      setPasswordError("Password is required to confirm.");
      return;
    }
    if (password.length > 72) {
      setPasswordError("Password must be at most 72 characters.");
      return;
    }

    setSubmitting(true);
    setPasswordError("");
    try {
      let res;
      if (confirmMode === "deactivate") {
        res = await settingsApi.deactivateAccount({
          password,
          confirmation: true,
        });
      } else {
        res = await settingsApi.deleteAccount({ password });
      }

      if (res?.status >= 400) {
        const errDetail = res?.errors?.[0]?.message || res?.detail || res?.message || "";
        if (res.status === 401 || res.status === 400 || res.status === 422) {
          setPasswordError("Invalid password.");
          dispatch(showSnackbar({ message: "Invalid password. Please try again.", type: "error" }));
          return;
        }
        const fallbackMsg =
          errDetail ||
          (confirmMode === "deactivate"
            ? "Failed to deactivate account."
            : "Failed to delete account.");
        setPasswordError(fallbackMsg);
        dispatch(showSnackbar({ message: fallbackMsg, type: "error" }));
        return;
      }

      const defaultMsg =
        confirmMode === "deactivate"
          ? "Your account has been deactivated."
          : "Your account has been permanently deleted.";

      dispatch(
        showSnackbar({
          message: res?.message || defaultMsg,
          type: "success",
        })
      );
      setConfirmMode(null);
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      const msg =
        err?.message ||
        (confirmMode === "deactivate"
          ? "Failed to deactivate account."
          : "Failed to delete account.");
      setPasswordError(msg);
      dispatch(showSnackbar({ message: msg, type: "error" }));
    } finally {
      setSubmitting(false);
    }
  };

  const isDelete = confirmMode === "delete";

  return (
    <DashboardLayout
      containerClass="settings-layout-collapsed-nav deactivate-account-layout"
    >
      <div className="settings-scroll-area">
        <div className="settings-container deactivate-settings-container">
          {/* Header */}
          <div className="settings-header">
            <h1 className="settings-page-title">Deactivate Your Account</h1>
            <p className="settings-page-subtitle">
              Irreversible actions — proceed with caution.
            </p>
          </div>

          {/* ===========================================================
              CARD 1: DEACTIVATE ACCOUNT
              Figma: #FEF2F2 @ 60%, border #FECACA
              =========================================================== */}
          <Cards
            variant="base"
            className="settings-section card-danger-custom deactivate-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Deactivate Account</h2>
              <p className="settings-section-desc">
                Temporarily suspend your account. You can reactivate at any
                time.
              </p>
            </div>
            <div className="deactivate-card-row">
              <p className="deactivate-note mb-0">
                Your profile will be hidden from clients and search results.
              </p>
              <SecondaryButton
                text="Deactivate Account"
                className="deactivate-outline-btn"
                onClick={() => openConfirmModal("deactivate")}
              />
            </div>
          </Cards>

          {/* ===========================================================
              CARD 2: DELETE ACCOUNT
              =========================================================== */}
          <Cards
            variant="base"
            className="settings-section card-danger-custom deactivate-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Delete Account</h2>
              <p className="settings-section-desc">
                Permanently delete your account and all associated data. This
                action cannot be undone.
              </p>
            </div>
            <div className="deactivate-card-row">
              <div className="deactivate-warning">
                <Icon
                  name="TriangleAlert"
                  size={16}
                  color="#DC2626"
                  strokeWidth={1.33}
                  className="deactivate-warning-icon"
                />
                <p className="deactivate-note mb-0">
                  All projects, earnings history, reviews, and data will be{" "}
                  <br className="d-none d-md-block" />
                  permanently erased. <br className="d-none d-md-block" /> This
                  cannot be recovered.
                </p>
              </div>
              <SecondaryButton
                text="Delete My Account"
                className="delete-account-btn"
                onClick={() => openConfirmModal("delete")}
              />
            </div>
          </Cards>
        </div>
      </div>

      <Popup
        open={Boolean(confirmMode)}
        onClose={closeConfirmModal}
        title={isDelete ? "Confirm Account Deletion" : "Confirm Account Deactivation"}
        subtitle={
          isDelete
            ? "Enter your password to permanently delete your account. This action cannot be undone."
            : "Enter your password to temporarily deactivate your account."
        }
        footer={
          <div className="d-flex justify-content-end gap-2 w-100">
            <SecondaryButton
              text="Cancel"
              onClick={closeConfirmModal}
              disabled={submitting}
            />
            <PrimaryButton
              icon={submitting ? <Loader size={18} /> : undefined}
              iconPosition="left"
              text={
                submitting
                  ? isDelete
                    ? "Deleting..."
                    : "Deactivating..."
                  : isDelete
                  ? "Delete My Account"
                  : "Deactivate Account"
              }
              onClick={handleConfirmAction}
              disabled={submitting}
              style={{ backgroundColor: "#DC2626", borderColor: "#DC2626" }}
            />
          </div>
        }
      >
        <form onSubmit={handleConfirmAction} className="d-flex flex-column gap-2">
          <label htmlFor="deactivate-confirm-password" className="small fw-medium text-dark">
            Password
          </label>
          <TextInput
            id="deactivate-confirm-password"
            type="password"
            placeholder="Enter your current password"
            maxLength={72}
            value={password}
            error={passwordError}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
          />
        </form>
      </Popup>
    </DashboardLayout>
  );
}
