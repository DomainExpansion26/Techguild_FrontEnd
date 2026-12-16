import { useEffect, useRef, useState } from "react";
import {
  OtpInput,
  Popup,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  Loader,
} from "@/Components";
import {
  Building2,
  Check,
  CircleCheck,
  CreditCard,
  Smartphone,
  X,
} from "@/Components/icons";
import { paymentMethodApi, payoutMethodApi } from "@/services/api";
import "./ChangePaymentMethodModal.css";

const OTP_LENGTH = 6;
const NAME_REGEX = /^[A-Za-z ]+$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z]{2,}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/; // RBI format: 4 letters + 0 + 6 chars

const METHODS = [
  { id: "card", label: "Card", icon: CreditCard },
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "bank", label: "Bank", icon: Building2 },
];

const FIGMA_SUCCESS_MESSAGES = {
  card: "Your card has been verified successfully.",
  upi: "UPI ID verified successfully.",
  bank: "Bank account verified successfully.",
};

function detectCardBrand(rawNumber) {
  const digits = String(rawNumber || "").replace(/\D/g, "");
  if (!digits) return null;
  if (/^3[47]/.test(digits)) return "amex";
  if (/^(5[1-5]|2(22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720))/.test(digits)) {
    return "mastercard";
  }
  if (/^(6011|64[4-9]|622(12[6-9]|1[3-9]\d|[2-8]\d{2}|9([01]\d|2[0-5])))/.test(digits)) {
    return "discover";
  }
  if (/^(60|65|81|82|508)/.test(digits)) return "rupay";
  if (/^4/.test(digits)) return "visa";
  return null;
}

function CardBrandBadge({ brand }) {
  if (brand === "visa") {
    return (
      <span className="cpm-brand-badge cpm-brand-badge--visa" aria-label="Visa">
        <svg width="36" height="14" viewBox="0 0 36 14" fill="none" aria-hidden="true">
          <text
            x="18"
            y="11"
            textAnchor="middle"
            fill="#1A1F71"
            fontSize="11"
            fontWeight="800"
            fontStyle="italic"
            fontFamily="system-ui, sans-serif"
          >
            VISA
          </text>
        </svg>
      </span>
    );
  }

  if (brand === "mastercard") {
    return (
      <span className="cpm-brand-badge cpm-brand-badge--mastercard" aria-label="Mastercard">
        <svg width="28" height="18" viewBox="0 0 28 18" fill="none" aria-hidden="true">
          <circle cx="10" cy="9" r="7" fill="#EB001B" />
          <circle cx="18" cy="9" r="7" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>
    );
  }

  if (brand === "amex") {
    return (
      <span className="cpm-brand-badge cpm-brand-badge--amex" aria-label="American Express">
        <svg width="38" height="18" viewBox="0 0 38 18" fill="none" aria-hidden="true">
          <rect width="38" height="18" rx="3" fill="#006FCF" />
          <text
            x="19"
            y="12.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            AMEX
          </text>
        </svg>
      </span>
    );
  }

  if (brand === "rupay") {
    return (
      <span className="cpm-brand-badge cpm-brand-badge--rupay" aria-label="RuPay">
        <svg width="44" height="18" viewBox="0 0 44 18" fill="none" aria-hidden="true">
          <path d="M35 3L39 9L35 15H32.5L36.5 9L32.5 3H35Z" fill="#F26522" />
          <path d="M38.5 3L42.5 9L38.5 15H36L40 9L36 3H38.5Z" fill="#008C45" />
          <text
            x="17"
            y="12.5"
            textAnchor="middle"
            fill="#1A2E6C"
            fontSize="9.5"
            fontWeight="800"
            fontStyle="italic"
            fontFamily="system-ui, sans-serif"
          >
            RuPay
          </text>
        </svg>
      </span>
    );
  }

  if (brand === "discover") {
    return (
      <span className="cpm-brand-badge cpm-brand-badge--discover" aria-label="Discover">
        <svg width="48" height="18" viewBox="0 0 48 18" fill="none" aria-hidden="true">
          <rect x="0.5" y="0.5" width="47" height="17" rx="3" fill="#FFFFFF" stroke="#E5E7EB" />
          <circle cx="39" cy="9" r="4" fill="#F97316" />
          <text
            x="18"
            y="12"
            textAnchor="middle"
            fill="#111827"
            fontSize="7.5"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            DISCOVER
          </text>
        </svg>
      </span>
    );
  }

  return null;
}

function formatCardNumber(raw) {
  const rawDigits = raw.replace(/\D/g, "");
  const maxLen = /^3[47]/.test(rawDigits) ? 15 : 16;
  const digits = rawDigits.slice(0, maxLen);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}

function formatExpiry(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

// Rejects invalid months and already-expired MM/YY dates
function isValidExpiry(value) {
  if (!/^\d{2}\/\d{2}$/.test(value)) return false;
  const [mm, yy] = value.split("/").map(Number);
  if (mm < 1 || mm > 12) return false;

  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  return yy > currentYear || (yy === currentYear && mm >= currentMonth);
}

export default function ChangePaymentMethodModal({
  open,
  onClose,
  initialMethod = "card",
  scope = "individual",
  onMethodVerified,
}) {
  const methodApi = scope === "client" ? paymentMethodApi : payoutMethodApi;

  const [method, setMethod] = useState(initialMethod);
  const [step, setStep] = useState("form"); // "form" | "verify" | "success" | "error"
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [retryToForm, setRetryToForm] = useState(false);

  // Card fields
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cvc, setCvc] = useState("");
  const [expiry, setExpiry] = useState("");
  const [rememberCard, setRememberCard] = useState(false);
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [otpError, setOtpError] = useState(false);

  // UPI fields
  const [upiId, setUpiId] = useState("");
  const [upiSecondsLeft, setUpiSecondsLeft] = useState(90);

  // Bank fields
  const [accountHolder, setAccountHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [ifscBankInfo, setIfscBankInfo] = useState(null);
  const [ifscLookupLoading, setIfscLookupLoading] = useState(false);
  const [ifscLookupError, setIfscLookupError] = useState("");
  const prevOpenRef = useRef(false);

  // Reset modal only when transitioning from closed to open
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;
    if (wasOpen || !open) return;

    setMethod(initialMethod);
    setStep("form");
    setErrors({});
    setBusy(false);
    setStatusNote("");
    setRetryToForm(false);
    setCardName("");
    setCardNumber("");
    setCvc("");
    setExpiry("");
    setRememberCard(false);
    setOtp(Array(OTP_LENGTH).fill(""));
    setOtpError(false);
    setUpiId("");
    setUpiSecondsLeft(90);
    setAccountHolder("");
    setAccountNumber("");
    setIfscCode("");
    setIfscBankInfo(null);
    setIfscLookupLoading(false);
    setIfscLookupError("");
  }, [open, initialMethod]);

  // Razorpay public IFSC lookup when IFSC reaches 11 valid characters
  useEffect(() => {
    if (!open || method !== "bank") return;
    const cleanIfsc = ifscCode.trim().toUpperCase();
    if (!IFSC_REGEX.test(cleanIfsc)) {
      setIfscBankInfo(null);
      setIfscLookupLoading(false);
      setIfscLookupError("");
      return;
    }

    const controller = new AbortController();
    let active = true;
    setIfscLookupLoading(true);
    setIfscLookupError("");

    fetch(`https://ifsc.razorpay.com/${cleanIfsc}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          const notFoundMsg = "Invalid IFSC code. Bank details not found.";
          setIfscBankInfo(null);
          setIfscLookupError(notFoundMsg);
          setErrors((p) => ({ ...p, ifscCode: notFoundMsg }));
          return;
        }
        if (!res.ok) {
          setIfscBankInfo(null);
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (data?.BANK) {
          setIfscBankInfo({
            bank: data.BANK,
            branch: data.BRANCH || "",
          });
          setIfscLookupError("");
          setErrors((p) => ({ ...p, ifscCode: "" }));
        }
      })
      .catch((err) => {
        if (!active || err?.name === "AbortError") return;
        setIfscBankInfo(null);
      })
      .finally(() => {
        if (active) setIfscLookupLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, method, ifscCode]);

  // 90-second approval window for UPI verification; timeout triggers error screen per QA spec
  useEffect(() => {
    if (!open || method !== "upi" || step !== "verify") {
      return;
    }
    if (upiSecondsLeft <= 0) {
      setRetryToForm(false);
      setStep("error");
      return;
    }
    const timer = setInterval(() => {
      setUpiSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [open, method, step, upiSecondsLeft]);

  const detectedCardBrand = detectCardBrand(cardNumber);
  const expectedCvcLength = detectedCardBrand === "amex" ? 4 : 3;

  const validateForm = () => {
    const nextErrors = {};

    if (method === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      const isAmex = detectCardBrand(digits) === "amex";
      const expectedLength = isAmex ? 15 : 16;
      const reqCvcLength = isAmex ? 4 : 3;
      if (!cardName.trim()) {
        nextErrors.cardName = "Card name is required.";
      } else if (!NAME_REGEX.test(cardName.trim())) {
        nextErrors.cardName = "Card name can only contain letters and spaces.";
      }
      if (digits.length !== expectedLength || /^0+$/.test(digits)) {
        nextErrors.cardNumber = isAmex
          ? "Enter a valid 15-digit American Express card number."
          : "Enter a valid 16-digit card number.";
      }
      if (!new RegExp(`^\\d{${reqCvcLength}}$`).test(cvc)) {
        nextErrors.cvc = `Enter a valid ${reqCvcLength}-digit CVC.`;
      }
      if (!isValidExpiry(expiry)) {
        nextErrors.expiry = "Enter a valid future expiry (MM/YY).";
      }
    }

    if (method === "upi") {
      if (!upiId.trim()) {
        nextErrors.upiId = "UPI ID is required.";
      } else if (!UPI_REGEX.test(upiId.trim())) {
        nextErrors.upiId = "Enter a valid UPI ID (e.g., name@bank).";
      }
    }

    if (method === "bank") {
      const accDigits = accountNumber.replace(/\D/g, "");
      if (!accountHolder.trim()) {
        nextErrors.accountHolder = "Account holder name is required.";
      } else if (!NAME_REGEX.test(accountHolder.trim())) {
        nextErrors.accountHolder = "Name can only contain letters and spaces.";
      }
      if (accDigits.length < 9 || accDigits.length > 18 || /^0+$/.test(accDigits)) {
        nextErrors.accountNumber = "Enter a valid account number (9-18 digits).";
      }
      if (!IFSC_REGEX.test(ifscCode.trim().toUpperCase())) {
        nextErrors.ifscCode = "Enter a valid 11-character IFSC code (e.g., SBIN0001234).";
      } else if (ifscLookupError) {
        nextErrors.ifscCode = ifscLookupError;
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildVerificationPayload = () => {
    const cardDigits = cardNumber.replace(/\D/g, "");
    return {
      method,
      card: {
        cardName: cardName.trim(),
        last4: cardDigits.slice(-4),
        brand: detectedCardBrand || "visa",
        expiry,
        rememberCard,
      },
      upi: { upiId: upiId.trim() },
      bank: {
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.replace(/\D/g, ""),
        ifscCode: ifscCode.trim().toUpperCase(),
        bankName: ifscBankInfo?.bank || "",
      },
    };
  };

  // Step 1 -> Step 2: validate inputs and initiate verification via role-specific API
  const handleSaveAndVerify = async (e) => {
    e?.preventDefault();
    if (!validateForm()) return;

    setBusy(true);
    setStatusNote("");
    setRetryToForm(false);
    try {
      await methodApi.initiateVerification(buildVerificationPayload());

      if (method === "card") {
        setOtp(Array(OTP_LENGTH).fill(""));
        setOtpError(false);
      }
      if (method === "upi") {
        setUpiSecondsLeft(90);
      }
      setStep("verify");
    } catch (err) {
      setStatusNote(err?.data?.message || err?.data?.error || err?.message || "");
      setRetryToForm(true);
      setStep("error");
    } finally {
      setBusy(false);
    }
  };

  // Step 2 -> Success/Error: confirm OTP / UPI / Bank via role-specific API
  const handleVerify = async () => {
    if (method === "card" && otp.join("").length < OTP_LENGTH) {
      setOtpError(true);
      return;
    }

    setBusy(true);
    setStatusNote("");
    try {
      const result = await methodApi.verifyMethod({
        ...buildVerificationPayload(),
        otpCode: otp.join(""),
        upiSecondsLeft,
      });

      if (!result.verified) {
        setStatusNote(result.message || "");
        setRetryToForm(
          result.reason !== "timeout" &&
            (Boolean(result.returnToForm) || method === "upi" || method === "bank")
        );
        setStep("error");
        return;
      }

      onMethodVerified?.(result.methodRecord);
      const figmaSuccessMsg =
        FIGMA_SUCCESS_MESSAGES[method] || "Payment method verified successfully.";
      const displaySuccessMsg = result.pendingVerification
        ? result.message || "Payment method added and pending verification."
        : figmaSuccessMsg;
      setStatusNote(result.pendingVerification ? displaySuccessMsg : "");
      setStep("success");
    } catch (err) {
      setStatusNote(err?.data?.message || err?.data?.error || err?.message || "");
      setRetryToForm(true);
      setStep("error");
    } finally {
      setBusy(false);
    }
  };

  // Return to form for bank details, invalid UPI ID, or backend rejection;
  // restart verification step for Card OTP retry or UPI 90s timeout retry.
  const handleRetry = async () => {
    if (method === "bank" || retryToForm) {
      setStatusNote("");
      setRetryToForm(false);
      setStep("form");
      return;
    }
    setBusy(true);
    setStatusNote("");
    setRetryToForm(false);
    try {
      await methodApi.initiateVerification(buildVerificationPayload());
      if (method === "card") {
        setOtp(Array(OTP_LENGTH).fill(""));
        setOtpError(false);
      } else if (method === "upi") {
        setUpiSecondsLeft(90);
      }
      setStep("verify");
    } catch (err) {
      setStatusNote(err?.data?.message || err?.data?.error || err?.message || "");
      setRetryToForm(true);
      setStep("error");
    } finally {
      setBusy(false);
    }
  };

  let title = "Change Payment Method";
  let subtitle;
  if (step === "verify") {
    if (method === "card") {
      title = "Verify card";
      subtitle = "Enter 6 Digit OTP";
    } else if (method === "upi") {
      title = "Verify UPI ID";
    } else {
      title = "Verify Bank Account";
    }
  } else if (step === "success") {
    title = "Payment Method Updated";
  } else if (step === "error") {
    if (method === "card") title = "Verification Failed";
    else if (method === "upi") title = "We couldn't verify your UPI ID";
    else title = "We couldn't verify your bank account.";
  }

  let footer = null;
  if (step === "form") {
    footer = (
      <div className="cpm-footer-actions">
        <SecondaryButton
          text="Cancel"
          className="cpm-btn-secondary"
          onClick={onClose}
          disabled={busy}
        />
        <PrimaryButton
          icon={busy ? <Loader size={18} /> : undefined}
          iconPosition="left"
          text={busy ? "Saving..." : "Save & Verify"}
          className="cpm-btn-primary"
          onClick={handleSaveAndVerify}
          disabled={busy}
        />
      </div>
    );
  } else if (step === "verify") {
    const verifyText =
      method === "upi"
        ? busy ? "Confirming..." : "Confirm Success"
        : busy ? "Verifying..." : "Verify";
    const verifyDisabled =
      busy || (method === "card" && otp.join("").length < OTP_LENGTH);

    footer = (
      <div className="cpm-footer-actions">
        <SecondaryButton
          text="Cancel"
          className="cpm-btn-secondary"
          onClick={onClose}
          disabled={busy}
        />
        <PrimaryButton
          icon={busy ? <Loader size={18} /> : undefined}
          iconPosition="left"
          text={verifyText}
          className="cpm-btn-primary"
          onClick={handleVerify}
          disabled={verifyDisabled}
        />
      </div>
    );
  } else if (step === "error") {
    footer = (
      <div className="cpm-footer-actions">
        <SecondaryButton
          text="Cancel"
          className="cpm-btn-secondary"
          onClick={onClose}
          disabled={busy}
        />
        <PrimaryButton
          icon={busy ? <Loader size={18} /> : undefined}
          iconPosition="left"
          text={busy ? "Retrying..." : "Retry Verification"}
          className="cpm-btn-primary"
          onClick={handleRetry}
          disabled={busy}
        />
      </div>
    );
  }

  const last4Bank = accountNumber.replace(/\D/g, "").slice(-4);
  const defaultStatusMessage =
    step === "success"
      ? FIGMA_SUCCESS_MESSAGES[method] || "Payment method verified successfully."
      : method === "card"
        ? "We couldn't verify your card. Please try again."
        : method === "upi"
          ? "Please check your UPI app and try again."
          : "We couldn't verify your account. Please check details and try again";
  const statusMessage = statusNote || defaultStatusMessage;

  return (
    <Popup
      open={open}
      onClose={() => {
        if (!busy) onClose();
      }}
      title={title}
      subtitle={subtitle}
      footer={footer}
      cardClassName={`cpm-popup ${step === "verify" && method === "card" ? "cpm-popup--otp" : ""}`}
      style={{ "--popup-width": step === "verify" && method === "card" ? "580px" : "480px" }}
    >
      {step === "form" && (
        <form className="cpm-form" onSubmit={handleSaveAndVerify} noValidate>
          <div className="cpm-method-tabs" role="tablist" aria-label="Payment method">
            {METHODS.map(({ id, label, icon: MethodIcon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={method === id}
                className={`cpm-method-tab ${method === id ? "active" : ""}`}
                onClick={() => {
                  setMethod(id);
                  setErrors({});
                }}
              >
                <MethodIcon width={18} height={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {method === "card" && (
            <div className="cpm-fields">
              <TextInput
                label="Card Name"
                placeholder=""
                value={cardName}
                error={errors.cardName}
                required
                maxLength={100}
                onChange={(e) => {
                    const val = e.target.value;
                    setCardName(val);
                    if (val && !NAME_REGEX.test(val)) {
                        setErrors((p) => ({
                            ...p,
                            cardName: "Card name can only contain letters and spaces.",
                        }));
                    } else {
                        setErrors((p) => ({ ...p, cardName: "" }));
                    }
                }}
/>
              <TextInput
                label="Card Number"
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                error={errors.cardNumber}
                required
                inputMode="numeric"
                rightIcon={
                  detectedCardBrand ? <CardBrandBadge brand={detectedCardBrand} /> : null
                }
                onChange={(e) => {
                  const formatted = formatCardNumber(e.target.value);
                  const nextMaxCvc = detectCardBrand(formatted) === "amex" ? 4 : 3;
                  setCardNumber(formatted);
                  setCvc((prev) => prev.slice(0, nextMaxCvc));
                  setErrors((p) => ({ ...p, cardNumber: "", cvc: "" }));
                }}
              />
              <div className="cpm-two-col">
                <TextInput
                  label="CVC"
                  placeholder={detectedCardBrand === "amex" ? "0000" : "000"}
                  value={cvc}
                  error={errors.cvc}
                  required
                  inputMode="numeric"
                  maxLength={expectedCvcLength}
                  onChange={(e) => {
                    setCvc(e.target.value.replace(/\D/g, "").slice(0, expectedCvcLength));
                    setErrors((p) => ({ ...p, cvc: "" }));
                  }}
                />
                <TextInput
                  label="Expiry Date"
                  placeholder="MM/YY"
                  value={expiry}
                  error={errors.expiry}
                  required
                  inputMode="numeric"
                  maxLength={5}
                  onChange={(e) => {
                    setExpiry(formatExpiry(e.target.value));
                    setErrors((p) => ({ ...p, expiry: "" }));
                  }}
                />
              </div>
              <label className="cpm-checkbox-row">
                <input
                  type="checkbox"
                  checked={rememberCard}
                  onChange={(e) => setRememberCard(e.target.checked)}
                />
                <span>Remember this card for future use</span>
              </label>
            </div>
          )}

          {method === "upi" && (
            <div className="cpm-fields">
              <TextInput
                label="Enter UPI ID"
                placeholder="username@bank"
                value={upiId}
                error={errors.upiId}
                required
                maxLength={100}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  setErrors((p) => ({ ...p, upiId: "" }));
                }}
              />
              <p className="cpm-helper-text">Ensure correct format (name@bank)</p>
            </div>
          )}

          {method === "bank" && (
            <div className="cpm-fields">
              <TextInput
                label="Account Holder Name"
                placeholder=""
                value={accountHolder}
                error={errors.accountHolder}
                required
                maxLength={100}
                onChange={(e) => {
                  const val = e.target.value;
                  setAccountHolder(val);
                  if (val && !NAME_REGEX.test(val)) {
                    setErrors((p) => ({
                      ...p,
                      accountHolder: "Name can only contain letters and spaces.",
                    }));
                  } else {
                    setErrors((p) => ({ ...p, accountHolder: "" }));
                  }
                }}
              />
              <TextInput
                label="Account Number"
                placeholder=""
                value={accountNumber}
                error={errors.accountNumber}
                required
                inputMode="numeric"
                maxLength={18}
                onChange={(e) => {
                  setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 18));
                  setErrors((p) => ({ ...p, accountNumber: "" }));
                }}
              />
              <TextInput
                label="IFSC Code"
                placeholder="ABCD0123456"
                value={ifscCode}
                error={errors.ifscCode}
                required
                maxLength={11}
                onChange={(e) => {
                  const nextIfsc = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 11);
                  setIfscCode(nextIfsc);
                  setIfscLookupError("");
                  if (!IFSC_REGEX.test(nextIfsc)) {
                    setIfscBankInfo(null);
                  }
                  setErrors((p) => ({ ...p, ifscCode: "" }));
                }}
              />
              {ifscLookupLoading && !errors.ifscCode && (
                <p className="cpm-helper-text">Verifying IFSC code...</p>
              )}
              {!ifscLookupLoading && ifscBankInfo?.bank && !errors.ifscCode && (
                <p className="cpm-helper-text cpm-ifsc-bank-info">
                  {ifscBankInfo.branch
                    ? `${ifscBankInfo.bank} · ${ifscBankInfo.branch}`
                    : ifscBankInfo.bank}
                </p>
              )}
            </div>
          )}
        </form>
      )}

      {step === "verify" && method === "card" && (
        <div className="cpm-otp-wrap">
          <OtpInput
            length={OTP_LENGTH}
            separator={true}
            values={otp}
            error={otpError}
            autoFocus={true}
            onChange={(vals) => {
              setOtp(vals);
              if (otpError) setOtpError(false);
            }}
            onEnter={handleVerify}
          />
          {otpError && (
            <p className="cpm-inline-error">Please enter the 6-digit OTP.</p>
          )}
        </div>
      )}

      {step === "verify" && method === "upi" && (
        <div className="cpm-verify-info-wrap">
          <div className="cpm-verify-status-line">
            <CircleCheck width={18} height={18} className="cpm-status-green-icon" />
            <span>
              We&apos;re initiating a ₹1 deduction request to your UPI ID{" "}
              <strong>({upiId.trim()})</strong>
            </span>
          </div>
          <div className="cpm-info-box">
            <p>
              &bull; Please open your UPI app within{" "}
              <strong>{upiSecondsLeft} seconds</strong> and approve the request.
            </p>
            <p>&bull; The ₹1 will be redeposited into your account within 24 hours.</p>
          </div>
        </div>
      )}

      {step === "verify" && method === "bank" && (
        <div className="cpm-verify-info-wrap">
          <div className="cpm-verify-status-line">
            <CircleCheck width={18} height={18} className="cpm-status-green-icon" />
            <span>
              We&apos;re validating your account ending <strong>****{last4Bank}</strong>{" "}
              with IFSC <strong>{ifscCode.trim().toUpperCase()}</strong>
            </span>
          </div>
          <div className="cpm-info-box">
            <p>&bull; This process is instant and secure.</p>
            <p>&bull; No money will be deducted.</p>
          </div>
        </div>
      )}

      {(step === "success" || step === "error") && (
        <div className="cpm-status-body">
          <div className={`cpm-status-circle ${step === "success" ? "success" : "error"}`}>
            {step === "success" ? (
              <Check width={34} height={34} strokeWidth={2.8} />
            ) : (
              <X width={34} height={34} strokeWidth={2.8} />
            )}
          </div>
          <p className="cpm-status-message">{statusMessage}</p>
        </div>
      )}
    </Popup>
  );
}