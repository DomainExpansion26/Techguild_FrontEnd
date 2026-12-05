// Modules/Individual/Screen/Pages/Settings/BillingPayments/BillingPayments.jsx
import { useState } from "react";
import {
  DashboardLayout,
  Cards,
  SecondaryButton,
  PrimaryButton,
  TextInput,
  Dropdown,
  Popup,
} from "@/Components";
import "../settings.css";
import "./BillingPayments.css";

const PAYOUT_METHODS = [
  {
    id: "sbi-4821",
    category: "bank",
    badge: "Bank",
    title: "SBI Bank",
    displayValue: "SBI — ••••••4821",
    subtitle: "A/C ••4821 · IFSC SBIN0001234 · Arjun Mehta",
    primary: true,
    verified: true,
  },
  {
    id: "hdfc-4821",
    category: "bank",
    badge: "Bank",
    title: "HDFC Bank",
    displayValue: "HDFC — ••••••4821",
    subtitle: "A/C ••4821 · IFSC HDFC0001234 · Arjun Mehta",
    primary: false,
    verified: true,
  },
  {
    id: "icici-9034",
    category: "bank",
    badge: "Bank",
    title: "ICICI Bank",
    displayValue: "ICICI — ••••••9034",
    subtitle: "A/C ••9034 · IFSC ICIC0000789 · Arjun Mehta",
    primary: false,
    verified: false,
  },
  {
    id: "upi-arjun",
    category: "upi",
    badge: "UPI",
    title: "arjun@okhdfc",
    displayValue: "arjun@okhdfc",
    subtitle: "UPI · arjun@okhdfc",
    primary: false,
    verified: true,
  },
];

const PAYOUT_SCHEDULE_OPTIONS = [
  { value: "project_completion", label: "After project completion" },
  { value: "weekly", label: "Weekly" },
  { value: "bi_weekly", label: "Bi-weekly" },
  { value: "monthly", label: "Monthly" },
];

export default function BillingPayments() {
  const [methods, setMethods] = useState(PAYOUT_METHODS);
  const [activeMethodId, setActiveMethodId] = useState("sbi-4821");
  const [selectedMethodId, setSelectedMethodId] = useState("sbi-4821");
  const [changeMethodOpen, setChangeMethodOpen] = useState(false);
  const [payoutSchedule, setPayoutSchedule] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [taxId, setTaxId] = useState("29AABCU9603R1ZM");

  const activeMethod = methods.find((item) => item.id === activeMethodId) || methods[0];
  const selectedMethod = methods.find((item) => item.id === selectedMethodId);
  const bankAccounts = methods.filter((item) => item.category === "bank");
  const upiIds = methods.filter((item) => item.category === "upi");

  const handleVerifyMethod = (e, id) => {
    e.stopPropagation();
    setMethods((prev) =>
      prev.map((item) => (item.id === id ? { ...item, verified: true } : item))
    );
    setSelectedMethodId(id);
  };

  const handleConfirmPayoutMethod = () => {
    if (!selectedMethod || !selectedMethod.verified) return;
    setMethods((prev) =>
      prev.map((item) => ({ ...item, primary: item.id === selectedMethod.id }))
    );
    setActiveMethodId(selectedMethod.id);
    setChangeMethodOpen(false);
  };

  const handleScheduleChange = (e) => {
    const value = e.target.value;
    const isValid = PAYOUT_SCHEDULE_OPTIONS.some((opt) => opt.value === value);

    if (!value || !isValid) {
      setScheduleError(
        "Invalid payout schedule. Please select a valid schedule option."
      );
      return;
    }

    setScheduleError("");
    setPayoutSchedule(value);
  };

  return (
    <DashboardLayout
      containerClass="settings-layout-collapsed-nav billing-payments-layout"
    >
      <div className="settings-scroll-area">
        <div className="settings-container billing-settings-container">
          {/* Header */}
          <div className="settings-header">
            <h1 className="settings-page-title">Billing & Payments</h1>
            <p className="settings-page-subtitle">
              Manage your payout method, tax details, and billing history.
            </p>
          </div>

          {/* ===========================================================
              SECTION 1: PAYOUT SETTINGS
              =========================================================== */}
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
              {/* Payout Method */}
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
                    className="payout-method-container"
                    containerClassName="payout-method-wrap"
                    leftIcon={
                      <span className="bank-badge-sbi">
                        {activeMethod.badge}
                      </span>
                    }
                    rightIcon={
                      activeMethod.primary ? (
                        <span className="text-success small fw-bold">
                          Primary
                        </span>
                      ) : null
                    }
                    value={activeMethod.displayValue}
                  />
                  <SecondaryButton
                    text="Change"
                    onClick={() => {
                      setSelectedMethodId(activeMethodId);
                      setChangeMethodOpen(true);
                    }}
                  />
                </div>
              </div>

              {/* Payout Schedule */}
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
              
              {/* GST / Tax ID */}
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
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                />
              </div>
            </div>
          </Cards>

          {/* ===========================================================
              SECTION 2: BILLING HISTORY
              =========================================================== */}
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

            {/* Empty state to match the screenshot card area */}
            <div className="py-5 d-flex justify-content-center align-items-center">
              <p className="text-muted small mb-0">
                No billing history available yet.
              </p>
            </div>
          </Cards>
        </div>
      </div>
      <Popup
        open={changeMethodOpen}
        onClose={() => setChangeMethodOpen(false)}
        title="Change Payment Method :"
        headerClassName="payout-popup-header"
        titleClassName="payout-popup-title"
        cardClassName="payout-popup-card"
        footerClassName="payout-popup-footer"
        footer={
          <PrimaryButton
            text="Continue"
            className="payout-popup-continue"
            disabled={!selectedMethod || !selectedMethod.verified}
            onClick={handleConfirmPayoutMethod}
          />
        }
      >
        <div className="payout-popup-sections">
          {[
            { heading: "Bank Accounts", items: bankAccounts },
            { heading: "UPI IDs", items: upiIds },
          ].map(({ heading, items }) => (
            <div key={heading} className="payout-popup-group">
              <h3 className="payout-popup-group-title">{heading}</h3>
              <div className="payout-popup-list">
                {items.map((method) => {
                  const isSelected = selectedMethodId === method.id;
                  return (
                    <div
                      key={method.id}
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={0}
                      className={`payout-option-card ${isSelected ? "is-selected" : ""} ${!method.verified ? "is-unverified" : ""}`.trim()}
                      onClick={() =>
                        method.verified && setSelectedMethodId(method.id)
                      }
                      onKeyDown={(e) => {
                        if (
                          (e.key === "Enter" || e.key === " ") &&
                          method.verified
                        ) {
                          e.preventDefault();
                          setSelectedMethodId(method.id);
                        }
                      }}
                    >
                      <div className="payout-option-left">
                        <span
                          className={`payout-option-radio ${isSelected ? "is-checked" : ""}`.trim()}
                        />
                        <span
                          className={`payout-option-icon ${method.category === "upi" ? "is-upi" : ""}`.trim()}
                        >
                          {method.badge}
                        </span>
                        <div>
                          <div className="payout-option-title">
                            {method.title}
                          </div>
                          <div className="payout-option-subtitle">
                            {method.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="payout-option-badges">
                        {method.primary && (
                          <span className="payout-badge payout-badge--primary">
                            Primary
                          </span>
                        )}
                        {method.verified ? (
                          <span className="payout-badge payout-badge--verified">
                            Verified
                          </span>
                        ) : (
                          <>
                            <span className="payout-badge payout-badge--unverified">
                              Unverified
                            </span>
                            <button
                              type="button"
                              className="payout-verify-btn"
                              onClick={(e) => handleVerifyMethod(e, method.id)}
                            >
                              Verify
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Popup>
    </DashboardLayout>
  );
}

