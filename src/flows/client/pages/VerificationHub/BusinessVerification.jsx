import React, { useState, useRef } from "react";
import {
  ArrowLeft, ArrowRight, Award, BarChart3, Check, CheckCircle2, Clock3, ExternalLink,
  FileText, Info, MessageSquareText, Pencil, ShieldCheck, Upload, X
} from "lucide-react";
import { Cards } from "@/Components";
import PrimaryButton from "@/Components/Button/Primarybutton";
import Stepper from "@/Components/Stepper/Stepper";
import { VerificationSubmittedPage } from "./IndividualVerificationFlow";

const cardProps = {
  variant: "base",
  width: "1079px",
  height: "772px",
  radius: "md",
  shadow: "none",
  border: "1.5px solid #E5E7EB",
  bg: "#FFFFFF",
  className: "verification-card",
};
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "application/pdf"];
const ACCEPT_ATTRIBUTE = ".png,.jpg,.jpeg,.pdf";
const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
/* Business flow */
const BUSINESS_STEPS = [
  "Business Information",
  "Upload Documents",
  "Bank Details",
  "Review",
];

const BUSINESS_INTRO_FEATURES = [
  { label: "Enterprise Badge", Icon: Award },
  { label: "Higher Visibility", Icon: BarChart3 },
  { label: "Compliance Ready", Icon: ShieldCheck },
];

const BUSINESS_DOCUMENT_TYPES = [
  { id: "gst", title: "GST Certificate", description: "Upload your GST certificate" },
  { id: "incorporation", title: "Incorporation Certificate", description: "Upload incorporation certificate" },
  { id: "pan", title: "PAN Card", description: "Upload your PAN card" },
  { id: "registration", title: "Business Registration", description: "Upload business registration" },
];

/* How many of the four documents must be uploaded before "Continue" unlocks.
   Set to BUSINESS_DOCUMENT_TYPES.length to make all four mandatory. */
const MIN_BUSINESS_DOCUMENTS = 1;

/* API: replace with the list your backend returns, if it has one. */
const COUNTRY_OPTIONS = [
  "India",
  "United States",
  "United Kingdom",
  "United Arab Emirates",
  "Singapore",
  "Australia",
  "Canada",
  "Germany",
  "Other",
];

/* API: replace with the list your backend returns, if it has one. */
const BANK_OPTIONS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Yes Bank",
  "IndusInd Bank",
  "Other",
];

const BUSINESS_REVIEW_STEPS = [
  "Our team will review your business information and documents",
  "We may contact you if additional information is needed",
  "You'll receive a notification once verified",
  "After verification, you'll get a verified business badge",
];

const BUSINESS_VERIFIED_STEPS = [
  "You can now access all client features",
  "Your verified business profile will be visible to freelancers",
  "You can start posting projects and hiring",
  "If you ever need to update your information, you can manage it in settings",
];

const INITIAL_BUSINESS_INFO = {
  companyName: "",
  gstNumber: "",
  panNumber: "",
  registrationNumber: "",
  website: "",
  country: "",
};

const INITIAL_BANK_DETAILS = {
  bankName: "",
  accountHolderName: "",
  accountNumber: "",
  ifscCode: "",
};

const BUSINESS_MAX_FILE_SIZE_MB = 5;
const BUSINESS_MAX_FILE_SIZE_BYTES = BUSINESS_MAX_FILE_SIZE_MB * 1024 * 1024;

/* Business flow step numbers */
const BUSINESS_INTRO_STEP = 0;
const BUSINESS_REVIEW_STEP = 4;
const BUSINESS_SUBMITTED_STEP = 5;
const BUSINESS_STATUS_STEP = 6;

/* Shared Cards props for the four business wizard steps */
const businessCardProps = {
  variant: "base",
  width: "100%",
  height: "auto",
  radius: "8px",
  padding: "45px",
  bg: "#F6F7FC",
  shadow: "none",
};

/* Validation patterns (Indian formats) */
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_NUMBER_REGEX = /^[0-9]{9,18}$/;
const WEBSITE_REGEX = /^https?:\/\/[^\s/$.?#][^\s]*\.[^\s]{2,}$/i;

/* Status values the backend may return (lower-cased before comparing) */
const VERIFIED_STATUSES = ["approved", "verified"];
const PENDING_STATUSES = ["pending", "under_review", "submitted"];

const formatFileSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/* Reads the status string from an API response ({status} or {data:{status}}) */
const getStatusValue = (response) =>
  String(response?.status ?? response?.data?.status ?? "").toLowerCase();

/* Business-flow file check (5 MB limit, same accepted types) */
const validateBusinessFile = (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Unsupported file type. Please upload a JPG, PNG or PDF.";
  }
  if (file.size > BUSINESS_MAX_FILE_SIZE_BYTES) {
    return `File is too large. Maximum size is ${BUSINESS_MAX_FILE_SIZE_MB} MB.`;
  }
  return "";
};

const validateBusinessInfo = (values) => {
  const errors = {};
  if (!values.companyName.trim()) errors.companyName = "Company name is required.";

  if (!values.gstNumber.trim()) errors.gstNumber = "GST number is required.";
  else if (!GST_REGEX.test(values.gstNumber.trim())) errors.gstNumber = "Enter a valid 15-character GST number.";

  if (!values.panNumber.trim()) errors.panNumber = "PAN number is required.";
  else if (!PAN_REGEX.test(values.panNumber.trim())) errors.panNumber = "Enter a valid PAN (e.g. ABCDE1234F).";

  if (!values.registrationNumber.trim()) errors.registrationNumber = "Registration number is required.";

  // Website is optional, but must look like a URL when it is filled in.
  if (values.website.trim() && !WEBSITE_REGEX.test(values.website.trim())) {
    errors.website = "Enter a valid URL (e.g. https://example.com).";
  }

  if (!values.country) errors.country = "Please select your country.";
  return errors;
};

const validateBankDetails = (values, chequeFile) => {
  const errors = {};
  if (!values.bankName) errors.bankName = "Please select your bank.";
  if (!values.accountHolderName.trim()) errors.accountHolderName = "Account holder name is required.";

  if (!values.accountNumber.trim()) errors.accountNumber = "Account number is required.";
  else if (!ACCOUNT_NUMBER_REGEX.test(values.accountNumber.trim())) errors.accountNumber = "Enter a valid account number (9-18 digits).";

  if (!values.ifscCode.trim()) errors.ifscCode = "IFSC code is required.";
  else if (!IFSC_REGEX.test(values.ifscCode.trim())) errors.ifscCode = "Enter a valid 11-character IFSC code.";

  if (!chequeFile) errors.chequeFile = "Please upload a cancelled cheque.";
  return errors;
};

const getBusinessDocumentTitle = (id) =>
  BUSINESS_DOCUMENT_TYPES.find((doc) => doc.id === id)?.title || id;

/* "Aug 12, 2024 · 10:24 AM" */
const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} · ${time}`;
};

/* API: builds the body sent to verificationApi.submitBusiness().
   Change field names to match your backend contract. */
const buildBusinessPayload = ({ info, bank, documents, chequeFile }) => {
  const formData = new FormData();

  Object.entries(info).forEach(([key, value]) => formData.append(key, value));
  Object.entries(bank).forEach(([key, value]) => formData.append(key, value));

  Object.entries(documents).forEach(([documentId, file]) => {
    if (file) formData.append(`document_${documentId}`, file);
  });
  if (chequeFile) formData.append("cancelledCheque", chequeFile);

  return formData;
};

/* Merges the server record (if any) with what the user typed this session
   so the status page always has something to show.
   API: adjust the field names below to your backend's response shape. */
const resolveBusinessSnapshot = (apiStatus, local) => {
  const api = apiStatus?.data ?? apiStatus ?? {};
  const business = api.business ?? api.businessInfo ?? {};

  const localDocuments = Object.entries(local.documents || {})
    .filter(([, file]) => Boolean(file))
    .map(([id]) => ({ id, title: getBusinessDocumentTitle(id), uploadedAt: local.submittedAt }));

  const apiDocuments = Array.isArray(api.documents)
    ? api.documents.map((doc) => {
        const id = doc.id ?? doc.type;
        return {
          id,
          title: doc.title ?? getBusinessDocumentTitle(id),
          uploadedAt: doc.uploadedAt ?? doc.createdAt ?? api.submittedAt,
        };
      })
    : null;

  return {
    companyName: business.companyName ?? local.info.companyName,
    registrationNumber: business.registrationNumber ?? local.info.registrationNumber,
    gstNumber: business.gstNumber ?? local.info.gstNumber,
    website: business.website ?? local.info.website,
    panNumber: business.panNumber ?? local.info.panNumber,
    country: business.country ?? local.info.country,
    documents: apiDocuments ?? localDocuments,
  };
};


const BusinessField = ({ id, label, error, children }) => (
  <div className="bv-field">
    <label className="bv-label" htmlFor={id}>
      {label}
    </label>
    {children}
    {error && (
      <p className="bv-error" role="alert">
        {error}
      </p>
    )}
  </div>
);

/* Text input. Extra props (maxLength, inputMode, autoComplete...) pass through. */
const BusinessInput = ({ id, label, value, onChange, placeholder, error, ...inputProps }) => (
  <BusinessField id={id} label={label} error={error}>
    <input
      id={id}
      className={`bv-input ${error ? "has-error" : ""}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={Boolean(error)}
      {...inputProps}
    />
  </BusinessField>
);

/* Native select with a placeholder option */
const BusinessSelect = ({ id, label, value, onChange, placeholder, options, error }) => (
  <BusinessField id={id} label={label} error={error}>
    <select
      id={id}
      className={`bv-select ${value ? "" : "is-placeholder"} ${error ? "has-error" : ""}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={Boolean(error)}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  </BusinessField>
);

/* Click-or-drop upload box (used for business documents and the cheque).
   Pass a different `key` to reset its internal error when the target changes. */
const BusinessUploadBox = ({
  file,
  onFileSelect,
  title = "Upload Document*",
  hint = `JPG, PNG or PDF (Max ${BUSINESS_MAX_FILE_SIZE_MB}MB)`,
  disabled = false,
  error = "",
}) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleFile = (selectedFile) => {
    if (!selectedFile || disabled) return;

    const validationError = validateBusinessFile(selectedFile);
    setLocalError(validationError);

    if (!validationError) onFileSelect(selectedFile);
  };

  const handleInputChange = (e) => {
    handleFile(e.target.files?.[0]);
    // Allow selecting the same file again after removing it
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleRemove = () => {
    onFileSelect(null);
    setLocalError("");
  };

  const shownError = localError || error;

  return (
    <div className="bv-upload-wrap">
      <div
        className={`bv-upload ${isDragging ? "dragging" : ""} ${shownError ? "has-error" : ""
          } ${file ? "has-file" : ""} ${disabled ? "is-disabled" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          className="bv-upload-input"
          onChange={handleInputChange}
          tabIndex={-1}
          disabled={disabled}
        />

        <button
          type="button"
          className="bv-upload-trigger"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          <span className="bv-upload-icon">
            {file ? <FileText size={16} strokeWidth={1.6} /> : <Upload size={16} strokeWidth={1.8} />}
          </span>

          <span className="bv-upload-copy">
            <span className="bv-upload-title">{file ? file.name : title}</span>
            <span className="bv-upload-hint">{file ? formatFileSize(file.size) : hint}</span>
          </span>
        </button>

        {file && (
          <button
            type="button"
            className="bv-upload-remove"
            onClick={handleRemove}
            aria-label="Remove file"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {shownError && (
        <p className="bv-error" role="alert">
          {shownError}
        </p>
      )}
    </div>
  );
};

// Dummy API point. Replace this implementation later when a backend is ready.
const mockSubmitBusiness = async (_payload) => ({ success: true });

/* ------------------------------------------------------------------ */
/* Business - Flow controller                                          */
/* ------------------------------------------------------------------ */

export default function BusinessVerificationFlow({ status = null, onExit = () => {} }) {
  const [currentStep, setCurrentStep] = useState(BUSINESS_INTRO_STEP);

  // Data collected across the steps (kept here so Back / Edit never loses it)
  const [businessInfo, setBusinessInfo] = useState(INITIAL_BUSINESS_INFO);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [documents, setDocuments] = useState({}); // { gst: File, pan: File, ... }
  const [bankDetails, setBankDetails] = useState(INITIAL_BANK_DETAILS);
  const [chequeFile, setChequeFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submittedAt, setSubmittedAt] = useState(null);

  const handleInfoChange = (field, value) =>
    setBusinessInfo((prev) => ({ ...prev, [field]: value }));

  const handleBankChange = (field, value) =>
    setBankDetails((prev) => ({ ...prev, [field]: value }));

  const handleDocumentSelect = (documentId, file) =>
    setDocuments((prev) => ({ ...prev, [documentId]: file }));

  // API: submit the whole business verification.
  const handleSubmitBusiness = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const payload = buildBusinessPayload({
        info: businessInfo,
        bank: bankDetails,
        documents,
        chequeFile,
      });

      // Dummy API: resolves locally so the flow never depends on a backend.
      await mockSubmitBusiness(payload);

      setSubmittedAt(new Date().toISOString());
      setCurrentStep(BUSINESS_SUBMITTED_STEP);
    } catch (err) {
      // Keep the UI flow moving even if a future API implementation fails.
      console.warn("Dummy business submission failed; continuing locally.", err);
      setSubmittedAt(new Date().toISOString());
      setCurrentStep(BUSINESS_SUBMITTED_STEP);
    } finally {
      setSubmitting(false);
    }
  };

  // "Go To Dashboard" on the submitted page opens the status page (step 6).
  // To leave this page instead, use navigate("/your-dashboard-route") here.
  const handleGoToStatus = () => setCurrentStep(BUSINESS_STATUS_STEP);

  // API: wire to your support route / modal.
  const handleContactSupport = () => {};

  const renderContent = () => {
    const verificationStatus = getStatusValue(status);

    // Server says verified -> verified page (conditional final page).
    if (VERIFIED_STATUSES.includes(verificationStatus)) {
      return (
        <BusinessStatusPage
          isVerified={true}
          snapshot={resolveBusinessSnapshot(status, { info: businessInfo, documents, submittedAt })}
          onContactSupport={handleContactSupport}
        />
      );
    }

    // Submitted confirmation right after submitting.
    if (currentStep === BUSINESS_SUBMITTED_STEP) {
      return (
        <VerificationSubmittedPage
          buttonText="Go To Dashboard"
          onContinue={handleGoToStatus}
        />
      );
    }

    // Under review (after clicking "Go To Dashboard", or server says pending).
    if (currentStep === BUSINESS_STATUS_STEP || PENDING_STATUSES.includes(verificationStatus)) {
      return (
        <BusinessStatusPage
          isVerified={true}
          snapshot={resolveBusinessSnapshot(status, { info: businessInfo, documents, submittedAt })}
          onContactSupport={handleContactSupport}
        />
      );
    }

    switch (currentStep) {
      case 1:
        return (
          <BusinessInfoStep
            values={businessInfo}
            onChange={handleInfoChange}
            onContinue={() => setCurrentStep(2)}
          />
        );

      case 2:
        return (
          <BusinessDocumentsStep
            selectedDocument={selectedDocument}
            onSelectDocument={setSelectedDocument}
            documents={documents}
            onFileSelect={handleDocumentSelect}
            onBack={() => setCurrentStep(1)}
            onContinue={() => setCurrentStep(3)}
          />
        );

      case 3:
        return (
          <BusinessBankStep
            values={bankDetails}
            onChange={handleBankChange}
            chequeFile={chequeFile}
            onChequeSelect={setChequeFile}
            onBack={() => setCurrentStep(2)}
            onContinue={() => setCurrentStep(BUSINESS_REVIEW_STEP)}
          />
        );

      case BUSINESS_REVIEW_STEP:
        return (
          <BusinessReviewStep
            isSubmitting={submitting}
            error={error}
            onEdit={setCurrentStep}
            onBack={() => setCurrentStep(3)}
            onContinue={handleSubmitBusiness}
          />
        );

      default:
        return (
          <BusinessIntroPage
            onGetStarted={() => setCurrentStep(1)}
            onSkip={onExit}
          />
        );
    }
  };

  return renderContent();
}

/* ------------------------------------------------------------------ */
/* Business - Step 0: Intro ("Verify Your Business")                   */
/* Reuses the individual intro card styles; only the benefits differ.  */
/* ------------------------------------------------------------------ */

const BusinessIntroPage = ({ onGetStarted, onSkip }) => (
  <Cards {...cardProps} className="verification-intro-card">
    <div className="verification-intro-content">
      <div className="verification-intro-div-1">
        <h1 className="verification-intro-title">Verify Your Business</h1>

        <p className="verification-intro-description">
          Business verification helps
          <br className="verification-desktop-break" />
          client trust your organization.
        </p>
      </div>

      <div className="verification-intro-div-2">
        <ul className="bv-intro-features">
          {BUSINESS_INTRO_FEATURES.map(({ label, Icon }) => (
            <li className="bv-intro-feature" key={label}>
              <span className="bv-intro-feature-icon">
                <Icon size={16} strokeWidth={1.6} />
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ul>

        <div className="verification-intro-actions">
          <PrimaryButton
            text="Let's Get Started"
            onClick={onGetStarted}
            className="verification-start-button"
          />

          {/* "Skip for now" goes back to the Business / Individual selector.
              Change onSkip in VerificationHub to send users elsewhere. */}
          <button
            type="button"
            className="verification-skip-button"
            onClick={onSkip}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  </Cards>
);

/* ------------------------------------------------------------------ */
/* Business - Step 1: Business information                             */
/* ------------------------------------------------------------------ */

const BusinessInfoStep = ({ values, onChange, onContinue }) => {
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateBusinessInfo(values) : {};

  const handleContinue = () => {
    if (Object.keys(validateBusinessInfo(values)).length > 0) {
      setShowErrors(true);
      return;
    }
    onContinue();
  };

  return (
    <div className="bv-page">
      <h1 className="bv-page-title">Verify Your Identity</h1>

      <Stepper
        steps={BUSINESS_STEPS}
        currentStep={1}
        allowClick={false}
        className="bv-stepper"
      />

      <Cards {...businessCardProps} className="bv-card">
        <div className="bv-content">
          <h2 className="bv-heading">Tell us about your business</h2>

          <p className="bv-description">
            Please provide accurate information about your organisation.
            <br className="bv-desktop-break" />
            This helps us verify your business faster.
          </p>

          <div className="bv-form">
            <BusinessInput
              id="bv-company-name"
              label="Company Name"
              placeholder="Enter your company name"
              value={values.companyName}
              onChange={(v) => onChange("companyName", v)}
              error={errors.companyName}
              autoComplete="organization"
            />

            <BusinessInput
              id="bv-gst-number"
              label="GST Number"
              placeholder="Enter GST number"
              value={values.gstNumber}
              onChange={(v) => onChange("gstNumber", v.toUpperCase())}
              error={errors.gstNumber}
              maxLength={15}
            />

            <BusinessInput
              id="bv-pan-number"
              label="PAN Number"
              placeholder="Enter PAN number"
              value={values.panNumber}
              onChange={(v) => onChange("panNumber", v.toUpperCase())}
              error={errors.panNumber}
              maxLength={10}
            />

            <div className="bv-form-row">
              <BusinessInput
                id="bv-registration-number"
                label="Registration Number"
                placeholder="Enter registration number"
                value={values.registrationNumber}
                onChange={(v) => onChange("registrationNumber", v.toUpperCase())}
                error={errors.registrationNumber}
              />

              <BusinessInput
                id="bv-website"
                label="Website"
                placeholder="Enter website (eg. https://.com)"
                value={values.website}
                onChange={(v) => onChange("website", v)}
                error={errors.website}
                inputMode="url"
                autoComplete="url"
              />
            </div>

            <BusinessSelect
              id="bv-country"
              label="Country"
              placeholder="Select your country"
              options={COUNTRY_OPTIONS}
              value={values.country}
              onChange={(v) => onChange("country", v)}
              error={errors.country}
            />
          </div>

          <div className="bv-actions">
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={handleContinue}
              className="bv-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Business - Step 2: Upload documents                                 */
/* ------------------------------------------------------------------ */

const BusinessDocumentsStep = ({
  selectedDocument,
  onSelectDocument,
  documents,
  onFileSelect,
  onBack,
  onContinue,
}) => {
  const uploadedCount = Object.values(documents).filter(Boolean).length;
  const canContinue = uploadedCount >= MIN_BUSINESS_DOCUMENTS;

  return (
    <div className="bv-page">
      <button type="button" className="bv-back" onClick={onBack} aria-label="Go back">
        <ArrowLeft size={20} />
      </button>

      <h1 className="bv-page-title">Verify Your Identity</h1>

      <Stepper
        steps={BUSINESS_STEPS}
        currentStep={2}
        allowClick={false}
        className="bv-stepper"
      />

      <Cards {...businessCardProps} className="bv-card">
        <div className="bv-content">
          <h2 className="bv-heading">Choose Verification Document</h2>

          <p className="bv-description">
            Select the type of government-issued ID you would like to
            <br className="bv-desktop-break" />
            use for verification.
          </p>

          <div className="bv-doc-grid">
            {BUSINESS_DOCUMENT_TYPES.map(({ id, title, description }) => {
              const isSelected = selectedDocument === id;
              const isUploaded = Boolean(documents[id]);

              return (
                <button
                  key={id}
                  type="button"
                  className={`bv-doc-option ${isSelected ? "selected" : ""}`}
                  onClick={() => onSelectDocument(id)}
                  aria-pressed={isSelected}
                >
                  <span className="bv-doc-option-title">
                    {title}
                    {isUploaded && (
                      <Check
                        size={13}
                        strokeWidth={3}
                        className="bv-doc-option-done"
                        aria-label="Uploaded"
                      />
                    )}
                  </span>
                  <span className="bv-doc-option-description">{description}</span>

                  <span
                    className={`bv-doc-radio ${isSelected ? "checked" : ""}`}
                    aria-hidden="true"
                  >
                    {isSelected && <span className="bv-doc-radio-dot" />}
                  </span>
                </button>
              );
            })}
          </div>

          <h3 className="bv-section-title">Upload Selected Document</h3>

          {/* key = selected document, so each document type gets a fresh box */}
          <BusinessUploadBox
            key={selectedDocument || "none"}
            file={documents[selectedDocument] || null}
            onFileSelect={(file) => onFileSelect(selectedDocument, file)}
            disabled={!selectedDocument}
            hint={
              selectedDocument
                ? `JPG, PNG or PDF (Max ${BUSINESS_MAX_FILE_SIZE_MB}MB)`
                : "Select a document type above first"
            }
          />

          <div className="bv-actions bv-actions-full">
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={onContinue}
              disabled={!canContinue}
              className="bv-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Business - Step 3: Bank details                                     */
/* ------------------------------------------------------------------ */

const BusinessBankStep = ({
  values,
  onChange,
  chequeFile,
  onChequeSelect,
  onBack,
  onContinue,
}) => {
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? validateBankDetails(values, chequeFile) : {};

  const handleContinue = () => {
    if (Object.keys(validateBankDetails(values, chequeFile)).length > 0) {
      setShowErrors(true);
      return;
    }
    onContinue();
  };

  return (
    <div className="bv-page">
      <button type="button" className="bv-back" onClick={onBack} aria-label="Go back">
        <ArrowLeft size={20} />
      </button>

      <h1 className="bv-page-title">Verify Your Identity</h1>

      <Stepper
        steps={BUSINESS_STEPS}
        currentStep={3}
        allowClick={false}
        className="bv-stepper"
      />

      <Cards {...businessCardProps} className="bv-card">
        <div className="bv-content">
          <h2 className="bv-heading">Add Your Bank Details</h2>

          <p className="bv-description">
            This information is used for payouts and billing.
          </p>

          <div className="bv-form">
            <BusinessSelect
              id="bv-bank-name"
              label="Bank Name"
              placeholder="Select your bank"
              options={BANK_OPTIONS}
              value={values.bankName}
              onChange={(v) => onChange("bankName", v)}
              error={errors.bankName}
            />

            <BusinessInput
              id="bv-account-holder"
              label="Account Holder Name"
              placeholder="Enter account holder name"
              value={values.accountHolderName}
              onChange={(v) => onChange("accountHolderName", v)}
              error={errors.accountHolderName}
              autoComplete="off"
            />

            <div className="bv-form-row">
              <BusinessInput
                id="bv-account-number"
                label="Account Number"
                placeholder="Enter account number"
                value={values.accountNumber}
                onChange={(v) => onChange("accountNumber", v.replace(/\D/g, ""))}
                error={errors.accountNumber}
                inputMode="numeric"
                maxLength={18}
                autoComplete="off"
              />

              <BusinessInput
                id="bv-ifsc"
                label="IFSC Code"
                placeholder="Enter IFSC code"
                value={values.ifscCode}
                onChange={(v) => onChange("ifscCode", v.toUpperCase())}
                error={errors.ifscCode}
                maxLength={11}
                autoComplete="off"
              />
            </div>

            <div className="bv-field">
              <span className="bv-label">Cancelled Cheque Upload</span>
              <BusinessUploadBox
                file={chequeFile}
                onFileSelect={onChequeSelect}
                title="Upload cancelled Cheque"
                error={errors.chequeFile}
              />
            </div>
          </div>

          <div className="bv-actions">
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={handleContinue}
              className="bv-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Business - Step 4: Review                                           */
/* ------------------------------------------------------------------ */

const BUSINESS_REVIEW_ITEMS = [
  { label: "Business Information", step: 1 },
  { label: "Upload Documents", step: 2 },
  { label: "Bank Details", step: 3 },
];

const BusinessReviewStep = ({ isSubmitting, error, onEdit, onBack, onContinue }) => (
  <div className="bv-page">
    <button type="button" className="bv-back" onClick={onBack} aria-label="Go back">
      <ArrowLeft size={20} />
    </button>

    <h1 className="bv-page-title">Verify Your Identity</h1>

    <Stepper
      steps={BUSINESS_STEPS}
      currentStep={4}
      allowClick={false}
      className="bv-stepper"
    />

    <Cards {...businessCardProps} className="bv-card">
      <div className="bv-content">
        <h2 className="bv-heading">Review Your Information</h2>

        <p className="bv-description">
          Please review the details below.
          <br className="bv-desktop-break" />
          Make sure everything is correct before you submit.
        </p>

        <ul className="bv-review-list">
          {BUSINESS_REVIEW_ITEMS.map(({ label, step }) => (
            <li className="bv-review-item" key={label}>
              <span className="bv-review-label">{label}</span>

              <button
                type="button"
                className="bv-review-edit"
                onClick={() => onEdit(step)}
              >
                <Pencil size={14} strokeWidth={1.8} />
                Edit
              </button>
            </li>
          ))}
        </ul>

        {/* Review time + security note */}
        <div className="bv-review-note">
          <div className="bv-review-note-col">
            <span className="bv-review-note-label">Estimated review time</span>
            <span className="bv-review-note-value">24-48 Hours</span>
          </div>

          <div className="bv-review-note-col">
            <span className="bv-review-note-label">Your data is secure</span>
            <span className="bv-review-note-value">
              We use bank-level encryption to protect your information.
            </span>
          </div>
        </div>

        {error && (
          <p className="bv-error bv-review-error" role="alert">
            {error}
          </p>
        )}

        <div className="bv-actions">
          <PrimaryButton
            text={isSubmitting ? "Submitting..." : "Submit"}
            icon={<ArrowRight size={19} />}
            iconPosition="right"
            onClick={onContinue}
            disabled={isSubmitting}
            className="bv-continue"
          />
        </div>
      </div>
    </Cards>
  </div>
);

/* ------------------------------------------------------------------ */
/* Business - Step 6: Status page                                      */
/* isVerified = false -> "Business Verification Under Review"          */
/* isVerified = true  -> "Business Verification Complete"              */
/* Shares the vs-* classes of the individual status page so layout,    */
/* colours and responsive behaviour are identical.                     */
/* ------------------------------------------------------------------ */

const BusinessStatusPage = ({ isVerified = false, snapshot, onContactSupport }) => {
  const nextSteps = isVerified ? BUSINESS_VERIFIED_STEPS : BUSINESS_REVIEW_STEPS;

  // Order = reading order in the 2-column grid (left, right, left, right...)
  const infoRows = [
    ["Company Name", snapshot.companyName],
    ["Registration Number", snapshot.registrationNumber],
    ["GST Number", snapshot.gstNumber],
    ["Website", snapshot.website],
    ["PAN Number", snapshot.panNumber],
    ["Country", snapshot.country],
  ];

  const statusLabel = isVerified ? "Verified" : "Submitted";

  return (
    <Cards
      variant="base"
      width="100%"
      height="auto"
      radius="10px"
      padding="30px 20px 48px"
      bg="#F5F7FB"
      shadow="none"
      className={`verification-status-page ${
        isVerified ? "is-verified" : "is-under-review"
      }`}
    >
      {/* Page heading */}
      <header className="vs-page-header">
        <div className="vs-heading-row">
          <h1>
            {isVerified
              ? "Business Verification Complete"
              : "Business Verification Under Review"}
          </h1>

          {isVerified && (
            <span className="vs-heading-check">
              <Check size={33} strokeWidth={2.8} />
            </span>
          )}
        </div>

        <p>
          {isVerified
            ? "Your business has been successfully verified. You now have access to all features on TechGuild."
            : "Your business details and documents have been submitted successfully and are currently being reviewed by our team."}
        </p>
      </header>

      {/* Overview cards */}
      <section className="vs-overview-grid">
        <div
          variant="base"
          width="100%"
          height="auto"
          padding={isVerified ? "20px" : "24px"}
          radius="12px"
          shadow="none"
          bg={isVerified ? "#E8F8EF" : "#FFFFFF"}
          className={`vs-status-card ${
            isVerified ? "vs-status-card-success" : ""
          }`}
        >
          {isVerified ? (
            <>
              <div className="vs-success-overview">
                <div className="vs-success-icon">
                  <Check size={30} strokeWidth={2.8} />
                </div>

                <div className="vs-success-copy">
                  <span className="vs-success-eyebrow">
                    Verified Successfully
                  </span>
                  <h2>Your business is
                    <br />
                    verified</h2>
                </div>

                <span className="vs-status-pill">
                  <ShieldCheck size={13} />
                  Verified Business
                </span>
              </div>

              <div className="vs-status-divider" />

              <p className="vs-status-description">
                You now have a verified business badge and can securely post
                projects, hire freelancers, and grow your business on
                TechGuild.
              </p>
            </>
          ) : (
            <>
              <div className="vs-review-time">
                <div className="vs-clock-icon">
                  <Clock3 size={44} strokeWidth={1.6} />
                </div>

                <div>
                  <p className="vs-time-label">
                    Estimated Verification Time
                  </p>
                  <h2>24 – 48 hours</h2>
                </div>
              </div>

              <div className="vs-status-divider" />

              <p className="vs-status-description">
                We'll notify you as soon as your verification is complete.
                You can continue using TechGuild while we review your
                documents.
              </p>
            </>
          )}
        </div>

        {/* What happens next */}
        <div
          variant="base"
          width="100%"
          height="auto"
          padding="30px 22px"
          radius="12px"
          shadow="none"
          bg="#E1EBFF"
          className="vs-next-card"
        >
          <h2 className="vs-section-heading">
            <Info size={17} />
            {isVerified ? "What's next?" : "What happens next?"}
          </h2>

          <ol className="vs-next-list">
            {nextSteps.map((step, index) => (
              <li key={step} className="vs-next-item">
                <span className="vs-step-number">{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Business information */}
      <Cards
        variant="base"
        width="100%"
        height="auto"
        padding="22px 24px"
        radius="12px"
        shadow="none"
        bg="#FFFFFF"
        className="vs-documents-card"
      >
        <div className="vs-documents-header">
          <div>
            <h2>
              {isVerified
                ? "Verified Business Information"
                : "Submitted Business Information"}
            </h2>
            <p>Here is the information you provided for verification.</p>
          </div>

          <span className="vs-documents-badge bv-badge-success">
            <CheckCircle2 size={14} />
            {statusLabel}
          </span>
        </div>

        <div className="vs-documents-divider" />

        <dl className="bv-info-grid">
          {infoRows.map(([label, value]) => (
            <div className="bv-info-row" key={label}>
              <dt className="bv-info-label">{label}</dt>
              <dd className="bv-info-value">{value || "-"}</dd>
            </div>
          ))}
        </dl>
      </Cards>

      {/* Documents */}
      <div
        variant="base"
        width="100%"
        height="auto"
        padding="22px 24px"
        radius="12px"
        shadow="none"
        bg="#FFFFFF"
        className="vs-documents-card bv-status-section"
      >
        <div className="vs-documents-header">
          <div>
            <h2>{isVerified ? "Verified Documents" : "Submitted Documents"}</h2>
            <p>
              {isVerified
                ? "The following documents have been reviewed and verified."
                : "The following documents have been submitted and are under review."}
            </p>
          </div>
        </div>

        <div className="vs-documents-divider" />

        {snapshot.documents.length > 0 ? (
          <ul className="bv-doc-tiles">
            {snapshot.documents.map(({ id, title, uploadedAt }) => (
              <li className="bv-doc-tile" key={id}>
                <span className="bv-doc-tile-icon">
                  <FileText size={16} strokeWidth={1.6} />
                </span>

                <h3 className="bv-doc-tile-title">{title}</h3>

                <span className="bv-doc-tile-status">
                  <CheckCircle2 size={13} />
                  {statusLabel}
                </span>

                <span className="bv-doc-tile-date">{formatDateTime(uploadedAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bv-empty">No documents to show yet.</p>
        )}
      </div>

      {/* Support banner */}
      <div
        variant="base"
        width="100%"
        height="auto"
        padding="14px 20px"
        radius="10px"
        shadow="none"
        bg="#E1EBFF"
        className="vs-support-bar"
      >
        <div className="vs-support-inner">
          <span className="vs-support-icon">
            <MessageSquareText size={19} strokeWidth={1.8} />
          </span>

          <div className="vs-support-copy">
            <h2>Need help?</h2>
            <p>
              If you have any questions, feel free to contact our support team.
            </p>
          </div>

          <button
            type="button"
            className="vs-support-button"
            onClick={onContactSupport}
          >
            Contact Support
            <ExternalLink size={13} />
          </button>
        </div>
      </div>
    </Cards>
  );
};
