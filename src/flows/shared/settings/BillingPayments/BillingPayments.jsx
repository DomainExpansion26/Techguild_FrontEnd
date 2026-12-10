// Modules/Individual/Screen/Pages/Settings/BillingPayments/BillingPayments.jsx
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  DashboardLayout,
  Cards,
  SecondaryButton,
  TextInput,
  Dropdown,
} from "@/Components";
import { useAuth } from "@/context/AuthContext";
import { payoutMethodApi, settingsApi } from "@/services/api";
import ChangePaymentMethodModal from "./ChangePaymentMethodModal";
import SettingsLoader from "../SettingsLoader";
import "../settings.css";
import "./BillingPayments.css";

const PAYOUT_SCHEDULE_OPTIONS = [
  { value: "project_completion", label: "After project completion" },
  { value: "weekly", label: "Weekly" },
  { value: "bi_weekly", label: "Bi-weekly" },
  { value: "monthly", label: "Monthly" },
];

// Standard 15-character Indian GSTIN format
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function BillingPayments() {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const isClient =
    String(role || "").toLowerCase() === "client" ||
    pathname.startsWith("/client");
  const scope = isClient ? "client" : "individual";

  const cachedBilling = payoutMethodApi.getCachedSettings?.(scope);

  const [activeMethod, setActiveMethod] = useState(
    () => cachedBilling?.activeMethod || null
  );
  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [payoutSchedule, setPayoutSchedule] = useState(
    () => cachedBilling?.payoutSchedule || ""
  );
  const [scheduleError, setScheduleError] = useState("");
  const [taxId, setTaxId] = useState(
    () => cachedBilling?.taxId || "29AABCU9603R1ZM"
  );
  const [taxIdError, setTaxIdError] = useState("");
  const [billingHistory, setBillingHistory] = useState(() =>
    Array.isArray(cachedBilling?.billingHistory)
      ? cachedBilling.billingHistory
      : []
  );
  const [loading, setLoading] = useState(
    () => settingsApi.hasValidToken() && !cachedBilling
  );

  useEffect(() => {
    let active = true;
    const hasToken = settingsApi.hasValidToken();
    const existingCache = payoutMethodApi.getCachedSettings?.(scope);

    if (!hasToken) {
      setLoading(false);
      return;
    }

    if (!existingCache) setLoading(true);

    Promise.all([
      payoutMethodApi.getSettings(scope),
      payoutMethodApi.getBillingHistory(scope),
    ])
      .then(([settings, history]) => {
        if (!active) return;
        if (settings) {
          setActiveMethod(settings.activeMethod || null);
          setPayoutSchedule(settings.payoutSchedule || "");
          setTaxId(settings.taxId || "29AABCU9603R1ZM");
        }
        setBillingHistory(Array.isArray(history) ? history : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope]);

  const handleScheduleChange = (e) => {
    const value = e.target.value;
    const isValid = PAYOUT_SCHEDULE_OPTIONS.some((opt) => opt.value === value);

    if (!value || !isValid) {
      setScheduleError("Invalid payout schedule. Please select a valid schedule option.");
      return;
    }

    setScheduleError("");
    setPayoutSchedule(value);
    payoutMethodApi.updateSettings({ payoutSchedule: value }, scope);
  };

  const handleTaxIdChange = (e) => {
    const value = e.target.value.toUpperCase().slice(0, 15);
    setTaxId(value);

    if (!value.trim()) {
      setTaxIdError("GST / Tax ID is required.");
    } else if (!/^[A-Z0-9]+$/.test(value)) {
      setTaxIdError("GST / Tax ID can only contain letters and numbers.");
    } else if (value.length < 15 || !GSTIN_REGEX.test(value)) {
      setTaxIdError("Enter a valid 15-character GSTIN (e.g., 29AABCU9603R1ZM).");
    } else {
      setTaxIdError("");
      payoutMethodApi.updateSettings({ taxId: value }, scope);
    }
  };

  const handleMethodVerified = (newRecord) => {
    setActiveMethod(newRecord);
    payoutMethodApi.saveActiveMethod(newRecord, scope);
  };

  if (loading) {
    return (
      <SettingsLoader
        isLoading={loading}
        withinLayout
        containerClass="billing-payments-layout"
      />
    );
  }

  return (
    <DashboardLayout
      containerClass="settings-layout-collapsed-nav billing-payments-layout"
    >
      <div className="settings-scroll-area">
        <div className="settings-container billing-settings-container">
          <div className="settings-header">
            <h1 className="settings-page-title">Billing & Payments</h1>
            <p className="settings-page-subtitle">
              Manage your payout method, tax details, and billing history.
            </p>
          </div>

          <Cards
            variant="base"
            className="settings-section billing-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Payout Settings</h2>
              <p className="settings-section-desc">
                Where TechGuild sends your earnings.
              </p>
            </div>

            <div className="settings-form-grid">
              <div className="settings-label">
                <div>Payout Method</div>
                <p className="settings-caption">
                  Payments are released after project completion
                </p>
              </div>

              <div>
                <div className="d-flex align-items-center gap-3 payout-method-row">
                  <TextInput
                    type="text"
                    readOnly
                    placeholder="No payout method added"
                    className="payout-method-container"
                    containerClassName="payout-method-wrap"
                    leftIcon={
                      activeMethod ? (
                        <span className="bank-badge-sbi">
                          {activeMethod.badge}
                        </span>
                      ) : null
                    }
                    rightIcon={
                      activeMethod?.primary ? (
                        <span className="text-success small fw-bold">
                          Primary
                        </span>
                      ) : null
                    }
                    value={activeMethod?.displayValue || ""}
                  />
                  <SecondaryButton
                    text="Change"
                    onClick={() => setChangeModalOpen(true)}
                  />
                </div>
              </div>

              <div className="settings-label">
                <div>Payout Schedule</div>
                <p className="settings-caption">
                  How often earnings are transferred
                </p>
              </div>
              <div className="settings-input-narrow">
                <Dropdown
                  placeholder="Select schedule"
                  options={PAYOUT_SCHEDULE_OPTIONS}
                  value={payoutSchedule}
                  error={scheduleError}
                  onChange={handleScheduleChange}
                  onBlur={() => {
                    if (!payoutSchedule) {
                      setScheduleError(
                        "Invalid payout schedule. Please select a valid schedule option."
                      );
                    }
                  }}
                  className="billing-schedule-dropdown"
                />
              </div>

              <div className="settings-label">
                <div>GST / Tax ID</div>
                <p className="settings-caption">
                  Required for invoicing above ₹5L
                </p>
              </div>
              <div className="settings-input-narrow">
                <TextInput
                  type="text"
                  className="settings-input"
                  maxLength={15}
                  value={taxId}
                  error={taxIdError}
                  onChange={handleTaxIdChange}
                />
              </div>
            </div>
          </Cards>

          <Cards
            variant="base"
            className="settings-section billing-settings-section"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">Billing History</h2>
              <p className="settings-section-desc">
                All your TechGuild subscription and fee invoices.
              </p>
            </div>

            {billingHistory.length === 0 ? (
              <div className="py-5 d-flex justify-content-center align-items-center">
                <p className="text-muted small mb-0">
                  No billing history available yet.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {billingHistory.map((item) => (
                  <div
                    key={item.id}
                    className="d-flex justify-content-between align-items-center py-2 border-bottom"
                  >
                    <div>
                      <div className="fw-medium small">{item.title}</div>
                      <div className="text-muted" style={{ fontSize: "12px" }}>
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString()
                          : item.reference || "Completed"}
                      </div>
                    </div>
                    <div className="fw-semibold small">
                      ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Cards>
        </div>
      </div>

      {/* 12-screen Card / UPI / Bank verification modal */}
      <ChangePaymentMethodModal
        open={changeModalOpen}
        onClose={() => setChangeModalOpen(false)}
        initialMethod={activeMethod?.category || "card"}
        scope={scope}
        onMethodVerified={handleMethodVerified}
      />
    </DashboardLayout>
  );
}