import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import {
  OtpInput,
  Popup,
  PrimaryButton,
  SecondaryButton,
  TextInput,
} from "@/Components";
import {
  Building2,
  Check,
  CircleCheck,
  CreditCard,
  Smartphone,
  X,
} from "@/Components/icons";
import { payoutMethodApi } from "@/services/api";
import { showSnackbar } from "@/store";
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
  if (/^3[47]/.test(digits)) return "amex";
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return "mastercard";
  if (/^(60|6521|6522|81|82|508)/.test(digits)) return "rupay";
  if (/^4/.test(digits)) return "visa";
  return "visa";
}

function formatCardNumber(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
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
  const dispatch = useDispatch();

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

  // Reset modal whenever reopened
  useEffect(() => {
    if (!open) return;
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
  }, [open, initialMethod]);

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

  const validateForm = () => {
    const nextErrors = {};

    if (method === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (!cardName.trim()) {
        nextErrors.cardName = "Card name is required.";
      } else if (!NAME_REGEX.test(cardName.trim())) {
        nextErrors.cardName = "Card name can only contain letters and spaces.";
      }
      if (digits.length !== 16 || /^0+$/.test(digits)) {
        nextErrors.cardNumber = "Enter a valid 16-digit card number.";
      }
      if (!/^\d{3,4}$/.test(cvc)) {
        nextErrors.cvc = "Enter a valid 3 or 4 digit CVC.";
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
        brand: detectCardBrand(cardDigits),
        expiry,
        rememberCard,
      },
      upi: { upiId: upiId.trim() },
      bank: {
        accountHolder: accountHolder.trim(),
        accountNumber: accountNumber.replace(/\D/g, ""),
        ifscCode: ifscCode.trim().toUpperCase(),
      },
    };
  };

  // Step 1 -> Step 2: validate inputs and initiate verification via payoutMethodApi
  const handleSaveAndVerify = async (e) => {
    e?.preventDefault();
    if (!validateForm()) return;

    setBusy(true);
    setStatusNote("");
    setRetryToForm(false);
    try {
      await payoutMethodApi.initiateVerification(buildVerificationPayload());

      if (method === "card") {
        setOtp(Array(OTP_LENGTH).fill(""));
        setOtpError(false);
      }
      if (method === "upi") {
        setUpiSecondsLeft(90);
      }
      setStep("verify");
    } catch (err) {
      setStatusNote(err?.message || "");
      setRetryToForm(true);
      setStep("error");
    } finally {
      setBusy(false);
    }
  };

  // Step 2 -> Success/Error: confirm OTP / UPI / Bank via payoutMethodApi
  const handleVerify = async () => {
    if (method === "card" && otp.join("").length < OTP_LENGTH) {
      setOtpError(true);
      return;
    }

    setBusy(true);
    setStatusNote("");
    try {
      const result = await payoutMethodApi.verifyMethod({
        ...buildVerificationPayload(),
        otpCode: otp.join(""),
        upiSecondsLeft,
        scope,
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
      dispatch(
        showSnackbar({
          message: displaySuccessMsg,
          type: "success",
        })
      );
      setStep("success");
    } catch (err) {
      setStatusNote(err?.message || "");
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
      await payoutMethodApi.initiateVerification(buildVerificationPayload());
      if (method === "card") {
        setOtp(Array(OTP_LENGTH).fill(""));
        setOtpError(false);
      } else if (method === "upi") {
        setUpiSecondsLeft(90);
      }
      setStep("verify");
    } catch (err) {
      setStatusNote(err?.message || "");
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
                placeholder="XYZ"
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
                placeholder="2345 - 4567 - 8754 - 2345"
                value={cardNumber}
                error={errors.cardNumber}
                required
                inputMode="numeric"
                rightIcon={
                  <span className="cpm-card-brands" aria-hidden="true">
                    <span className="cpm-brand-pill">
                      <span className="cpm-dot-red" />
                      <span className="cpm-dot-amber" />
                    </span>
                    <span className="cpm-brand-pill">
                      <span className="cpm-dot-red" />
                      <span className="cpm-dot-amber" />
                    </span>
                  </span>
                }
                onChange={(e) => {
                  setCardNumber(formatCardNumber(e.target.value));
                  setErrors((p) => ({ ...p, cardNumber: "" }));
                }}
              />
              <div className="cpm-two-col">
                <TextInput
                  label="CVC"
                  placeholder="1234"
                  value={cvc}
                  error={errors.cvc}
                  required
                  inputMode="numeric"
                  maxLength={4}
                  onChange={(e) => {
                    setCvc(e.target.value.replace(/\D/g, "").slice(0, 4));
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
                placeholder="e.g., kajal@upi"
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
                placeholder="e.g., Arjun Mehta"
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
                placeholder="e.g., 123456789012"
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
                placeholder="SBIN0001234"
                value={ifscCode}
                error={errors.ifscCode}
                required
                maxLength={11}
                onChange={(e) => {
                  setIfscCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11)
                  );
                  setErrors((p) => ({ ...p, ifscCode: "" }));
                }}
              />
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