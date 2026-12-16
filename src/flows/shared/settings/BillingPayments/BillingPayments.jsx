// Modules/Individual/Screen/Pages/Settings/BillingPayments/BillingPayments.jsx
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  DashboardLayout,
  Cards,
  SecondaryButton,
  TextInput,
  Dropdown,
  Loader,
} from "@/Components";
import { ChevronDown, Trash } from "@/Components/icons";
import { useAuth } from "@/context/AuthContext";
import { paymentMethodApi, payoutMethodApi, settingsApi } from "@/services/api";
import { enforceSinglePrimary } from "@/services/api/modules/billingMethodShared";
import { showSnackbar } from "@/store";
import ChangePaymentMethodModal from "./ChangePaymentMethodModal";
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

function resolveMethodsList(settings) {
  if (Array.isArray(settings?.methods) && settings.methods.length > 0) {
    return enforceSinglePrimary(settings.methods, settings?.activeMethod?.id);
  }
  return settings?.activeMethod
    ? enforceSinglePrimary([settings.activeMethod], settings.activeMethod.id)
    : [];
}

function resolvePrimaryMethod(list = []) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return (
    list.find((m) => Boolean(m?.isPrimary ?? m?.is_primary ?? m?.primary)) ||
    list[0] ||
    null
  );
}

function formatMethodDisplayLabel(method) {
  if (!method) return "";
  const category = String(method.category || method.type || "").toLowerCase();
  const rawBankName = String(
    method.bankName || method.bank_name || method.raw?.bank_name || ""
  ).trim();
  const hasResolvedBankName =
    Boolean(rawBankName) && rawBankName.toLowerCase() !== "bank";

  if (category === "bank" && hasResolvedBankName) {
    const masked =
      method.raw?.masked_account ||
      (method.raw?.last4 ? `••••••${method.raw.last4}` : "") ||
      (typeof method.displayValue === "string" && method.displayValue.includes("—")
        ? method.displayValue.split("—").slice(1).join("—").trim()
        : "");
    return masked ? `${rawBankName} — ${masked}` : rawBankName;
  }

  return (
    method.displayValue ||
    (hasResolvedBankName ? rawBankName : "") ||
    method.title ||
    method.badge ||
    "Saved method"
  );
}

function getErrorMessage(err, fallback) {
  const data = err?.data ?? err?.response?.data;
  if (data && typeof data === "object") {
    if (typeof data.message === "string" && data.message.trim()) return data.message.trim();
    if (typeof data.error === "string" && data.error.trim()) return data.error.trim();
    if (typeof data.detail === "string" && data.detail.trim()) return data.detail.trim();
  }
  return err?.message || fallback;
}

export default function BillingPayments() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const { role, user } = useAuth();
  const accountType = String(user?.account_type || role || "").toLowerCase();
  const isClient = accountType === "client" || pathname.startsWith("/client");
  const scope = isClient ? "client" : "individual";
  const methodApi = isClient ? paymentMethodApi : payoutMethodApi;

  const cachedBilling = methodApi.getCachedSettings?.();
  const initialMethods = resolveMethodsList(cachedBilling);

  const [methods, setMethods] = useState(initialMethods);
  const [activeMethod, setActiveMethod] = useState(
    () => resolvePrimaryMethod(initialMethods)
  );
  const [loadError, setLoadError] = useState("");
  const [updatingPrimary, setUpdatingPrimary] = useState(false);
  const [methodMenuOpen, setMethodMenuOpen] = useState(false);
  const [deletingMethodId, setDeletingMethodId] = useState(null);
  const methodDropdownRef = useRef(null);
  const [changeModalOpen, setChangeModalOpen] = useState(false);
  const [payoutSchedule, setPayoutSchedule] = useState(
    () => cachedBilling?.payoutSchedule || ""
  );
  const [scheduleError, setScheduleError] = useState("");
  const [taxId, setTaxId] = useState(
    () => cachedBilling?.taxId ?? "29AABCU9603R1ZM"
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
    const existingCache = methodApi.getCachedSettings?.();

    if (!hasToken) {
      setLoadError("");
      if (existingCache) {
        const cachedMethods = resolveMethodsList(existingCache);
        setMethods(cachedMethods);
        setActiveMethod(resolvePrimaryMethod(cachedMethods));
        setPayoutSchedule(existingCache.payoutSchedule || "");
        setTaxId(existingCache.taxId ?? "29AABCU9603R1ZM");
        setBillingHistory(
          Array.isArray(existingCache.billingHistory)
            ? existingCache.billingHistory
            : []
        );
      }
      setLoading(false);
      return;
    }

    if (!existingCache) setLoading(true);
    setLoadError("");

    Promise.allSettled([
      methodApi.getSettings(),
      methodApi.getBillingHistory(),
    ])
      .then(([settingsResult, historyResult]) => {
        if (!active) return;

        if (settingsResult.status === "fulfilled") {
          const settings = settingsResult.value;
          setLoadError("");
          if (settings) {
            const nextMethods = resolveMethodsList(settings);
            setMethods(nextMethods);
            setActiveMethod(resolvePrimaryMethod(nextMethods));
            setPayoutSchedule(settings.payoutSchedule || "");
            setTaxId(settings.taxId ?? "29AABCU9603R1ZM");
          }
        } else {
          const errMsg = getErrorMessage(
            settingsResult.reason,
            isClient
              ? "Failed to load payment methods."
              : "Failed to load payout methods."
          );
          setMethods([]);
          setActiveMethod(null);
          setLoadError(errMsg);
          dispatch(showSnackbar({ message: errMsg, type: "error" }));
        }

        if (historyResult.status === "fulfilled") {
          setBillingHistory(
            Array.isArray(historyResult.value) ? historyResult.value : []
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [methodApi, isClient, dispatch]);

  const handleScheduleChange = async (e) => {
    const value = e.target.value;
    const isValid = PAYOUT_SCHEDULE_OPTIONS.some((opt) => opt.value === value);

    if (!value || !isValid) {
      setScheduleError("Invalid payout schedule. Please select a valid schedule option.");
      return;
    }

    const prevSchedule = payoutSchedule;
    setScheduleError("");
    setPayoutSchedule(value);
    try {
      await methodApi.updateSettings({ payoutSchedule: value });
      dispatch(showSnackbar({ message: "Payout schedule updated.", type: "success" }));
    } catch (err) {
      setPayoutSchedule(prevSchedule);
      const status = err?.status || err?.response?.status;
      const message =
        status === 404 || status === 405 || status === 501
          ? "Payout schedule is not integrated on the server yet."
          : err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || "Unable to update payout schedule. Please try again.";
      dispatch(showSnackbar({ message, type: "error" }));
    }
  };

  const handleTaxIdChange = (e) => {
    const value = e.target.value.toUpperCase().slice(0, 15);
    setTaxId(value);

    if (!value.trim()) {
      setTaxIdError("");
      methodApi.updateSettings({ taxId: "" });
    } else if (!/^[A-Z0-9]+$/.test(value)) {
      setTaxIdError("GST / Tax ID can only contain letters and numbers.");
    } else if (value.length < 15 || !GSTIN_REGEX.test(value)) {
      setTaxIdError("Enter a valid 15-character GSTIN (e.g., 29AABCU9603R1ZM).");
    } else {
      setTaxIdError("");
      methodApi.updateSettings({ taxId: value });
    }
  };

  useEffect(() => {
    if (!methodMenuOpen) return;

    const handleOutsideClick = (event) => {
      if (
        methodDropdownRef.current &&
        !methodDropdownRef.current.contains(event.target)
      ) {
        setMethodMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMethodMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [methodMenuOpen]);

  const handleToggleMethodMenu = () => {
    if (updatingPrimary || deletingMethodId || methods.length === 0) return;
    setMethodMenuOpen((prev) => !prev);
  };

  const handleMethodSelect = async (selectedId) => {
    if (!selectedId || updatingPrimary || deletingMethodId) return;
    setMethodMenuOpen(false);
    if (String(selectedId) === String(activeMethod?.id)) return;

    const prevMethods = methods;
    const prevActive = activeMethod;
    const nextMethods = enforceSinglePrimary(prevMethods, selectedId);
    const nextSelected =
      nextMethods.find((m) => String(m.id) === String(selectedId)) || null;
    if (!nextSelected) return;

    setMethods(nextMethods);
    setActiveMethod(nextSelected);
    setUpdatingPrimary(true);

    try {
      await methodApi.setPrimaryMethod(nextSelected.id);
      dispatch(
        showSnackbar({
          message: isClient
            ? "Primary payment method updated."
            : "Primary payout method updated.",
          type: "success",
        })
      );
    } catch (err) {
      setMethods(prevMethods);
      setActiveMethod(prevActive);
      dispatch(
        showSnackbar({
          message: getErrorMessage(
            err,
            isClient
              ? "Failed to update primary payment method."
              : "Failed to update primary payout method."
          ),
          type: "error",
        })
      );
    } finally {
      setUpdatingPrimary(false);
    }
  };

  const handleMethodDelete = async (targetId) => {
    if (!targetId || updatingPrimary || deletingMethodId) return;

    const prevMethods = methods;
    const prevActive = activeMethod;
    const removed = prevMethods.find((m) => String(m.id) === String(targetId));
    if (!removed) return;

    const wasSelectedOrPrimary =
      String(selectedMethod?.id) === String(targetId) ||
      Boolean(removed?.isPrimary ?? removed?.is_primary ?? removed?.primary);
    const remaining = prevMethods.filter(
      (m) => String(m.id) !== String(targetId)
    );
    const nextMethods = enforceSinglePrimary(
      remaining,
      wasSelectedOrPrimary
        ? remaining[0]?.id
        : remaining.find((m) =>
            Boolean(m?.isPrimary ?? m?.is_primary ?? m?.primary)
          )?.id
    );
    const nextActive =
      nextMethods.find((m) => Boolean(m?.isPrimary ?? m?.is_primary ?? m?.primary)) ||
      nextMethods[0] ||
      null;

    setMethods(nextMethods);
    setActiveMethod(nextActive);
    setDeletingMethodId(targetId);
    if (nextMethods.length === 0) {
      setMethodMenuOpen(false);
    }

    try {
      await methodApi.deleteMethod(targetId);
      if (wasSelectedOrPrimary && nextActive?.id && settingsApi.hasValidToken()) {
        await methodApi.setPrimaryMethod(nextActive.id).catch(() => {});
      }
      dispatch(
        showSnackbar({
          message: isClient
            ? "Payment method removed."
            : "Payout method removed.",
          type: "success",
        })
      );
    } catch (err) {
      setMethods(prevMethods);
      setActiveMethod(prevActive);
      dispatch(
        showSnackbar({
          message: getErrorMessage(
            err,
            isClient
              ? "Failed to remove payment method."
              : "Failed to remove payout method."
          ),
          type: "error",
        })
      );
    } finally {
      setDeletingMethodId(null);
    }
  };

  const handleMethodVerified = async (newRecord) => {
    const normalizedRecord = newRecord
      ? { ...newRecord, isPrimary: true, is_primary: true, primary: true }
      : null;
    setLoadError("");
    setActiveMethod(normalizedRecord);
    if (normalizedRecord) {
      setMethods((prev) =>
        enforceSinglePrimary(
          [
            normalizedRecord,
            ...prev.filter((m) => String(m.id) !== String(normalizedRecord.id)),
          ],
          normalizedRecord.id
        )
      );
    }
    await methodApi.saveActiveMethod(normalizedRecord);
    if (settingsApi.hasValidToken()) {
      methodApi
        .getSettings()
        .then((settings) => {
          if (!settings) return;
          const nextMethods = resolveMethodsList(settings);
          setMethods(nextMethods);
          setActiveMethod(resolvePrimaryMethod(nextMethods));
        })
        .catch(() => {});
    }
  };

  const selectedMethod = resolvePrimaryMethod(methods) || activeMethod;

  const billingCopy = isClient
    ? {
        pageSubtitle: "Manage your payment method, tax details, and billing history.",
        sectionTitle: "Payment Settings",
        sectionDesc: "Where TechGuild charges your project payments.",
        methodLabel: "Payment Method",
        methodCaption: "Used as your default payment method for project payments",
        methodPlaceholder: "No payment method added",
      }
    : {
        pageSubtitle: "Manage your payout method, tax details, and billing history.",
        sectionTitle: "Payout Settings",
        sectionDesc: "Where TechGuild sends your earnings.",
        methodLabel: "Payout Method",
        methodCaption: "Payments are released after project completion",
        methodPlaceholder: "No payout method added",
      };

  if (loading) {
    return (
      <DashboardLayout containerClass="settings-layout-collapsed-nav billing-payments-layout">
        <div className="settings-scroll-area" style={{ display: "flex", flexDirection: "column" }}>
          <div className="settings-container billing-settings-container" style={{ flex: 1, display: "flex", flexDirection: "column", width: "100%" }}>
            <Cards variant="base" className="settings-section billing-settings-section" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Loader />
            </Cards>
          </div>
        </div>
      </DashboardLayout>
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
              {billingCopy.pageSubtitle}
            </p>
          </div>

          <Cards
            variant="base"
            className="settings-section billing-settings-section billing-payment-card"
            padding="32px"
          >
            <div className="settings-section-header">
              <h2 className="settings-section-title">{billingCopy.sectionTitle}</h2>
              <p className="settings-section-desc">
                {billingCopy.sectionDesc}
              </p>
            </div>

            <div className="settings-form-grid">
              <div className="settings-label">
                <div>{billingCopy.methodLabel}</div>
                <p className="settings-caption">
                  {billingCopy.methodCaption}
                </p>
              </div>

              <div>
                <div className="d-flex align-items-center gap-3 payout-method-row">
                  <div className="payout-method-wrap" ref={methodDropdownRef}>
                    <button
                      type="button"
                      className={`payout-method-trigger${
                        methodMenuOpen ? " is-open" : ""
                      }${!selectedMethod ? " is-empty" : ""}`}
                      onClick={handleToggleMethodMenu}
                      disabled={
                        updatingPrimary ||
                        Boolean(deletingMethodId) ||
                        methods.length === 0
                      }
                      aria-haspopup="listbox"
                      aria-expanded={methodMenuOpen}
                      aria-label={billingCopy.methodLabel}
                    >
                      <span className="payout-method-trigger-left">
                        {selectedMethod?.badge ? (
                          <span className="bank-badge-sbi">
                            {selectedMethod.badge}
                          </span>
                        ) : null}
                        <span className="payout-method-trigger-label">
                          {selectedMethod
                            ? formatMethodDisplayLabel(selectedMethod)
                            : billingCopy.methodPlaceholder}
                        </span>
                      </span>
                      <span className="payout-method-trigger-right">
                        {(selectedMethod?.isPrimary ??
                        selectedMethod?.is_primary ??
                        selectedMethod?.primary) ? (
                          <span className="text-success small fw-bold payout-method-primary-tag">
                            Primary
                          </span>
                        ) : null}
                        <ChevronDown
                          className="payout-method-chevron"
                          width={16}
                          height={16}
                        />
                      </span>
                    </button>

                    {methodMenuOpen && methods.length > 0 && (
                      <div
                        className="payout-method-menu"
                        role="listbox"
                        aria-label={billingCopy.methodLabel}
                      >
                        {methods.map((method) => {
                          const isSelected =
                            String(method.id) === String(selectedMethod?.id);
                          const isPrimary = Boolean(
                            method?.isPrimary ?? method?.is_primary ?? method?.primary
                          );
                          const isDeleting =
                            String(deletingMethodId) === String(method.id);

                          return (
                            <div
                              key={method.id}
                              role="option"
                              aria-selected={isSelected}
                              tabIndex={0}
                              className={`payout-method-option${
                                isSelected ? " is-selected" : ""
                              }`}
                              onClick={() => handleMethodSelect(method.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleMethodSelect(method.id);
                                }
                              }}
                            >
                              <div className="payout-method-option-info">
                                {method.badge ? (
                                  <span className="bank-badge-sbi">
                                    {method.badge}
                                  </span>
                                ) : null}
                                <span className="payout-method-option-label">
                                  {formatMethodDisplayLabel(method)}
                                </span>
                                {isPrimary ? (
                                  <span className="text-success small fw-bold payout-method-primary-tag">
                                    Primary
                                  </span>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                className="payout-method-delete-btn"
                                style={{ position: "relative" }}
                                aria-label={`Delete ${
                                  method.displayValue ||
                                  method.title ||
                                  "method"
                                }`}
                                disabled={isDeleting || updatingPrimary}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMethodDelete(method.id);
                                }}
                              >
                                <span style={{ visibility: isDeleting ? "hidden" : "visible", display: "inline-flex" }}>
                                  <Trash width={15} height={15} />
                                </span>
                                {isDeleting && (
                                  <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                                    <Loader size={14} />
                                  </span>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <SecondaryButton
                    text="Change"
                    onClick={() => {
                      setMethodMenuOpen(false);
                      setChangeModalOpen(true);
                    }}
                  />
                </div>
                {loadError ? (
                  <p className="payout-method-error" role="alert">
                    {loadError}
                  </p>
                ) : null}
              </div>

              {!isClient && (
                <>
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
                </>
              )}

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