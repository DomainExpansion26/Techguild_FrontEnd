// 9-11-2026
import React, { useState, useEffect, useCallback,useRef } from "react";
import { Cards, DashboardLayout } from "@/Components";
import Stepper from "@/Components/Stepper/Stepper";
import { verificationApi } from "@/services/api";
import PrimaryButton from "@/Components/Button/Primarybutton";
import './VerificationHub.css'; 
import {
  ArrowLeft,
  Check,
  IdCard,
  CreditCard,
  Contact,
  ArrowRight,
  FileUp,
  FileText,
  X,
  ShieldCheck,
} from "lucide-react";


export default function VerificationHub() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [selfieFile, setSelfieFile] = useState(null);
  const [selectedDocumentType, setSelectedDocumentType] = useState("");
const [idFile, setIdFile] = useState(null);

  // Form states
  const [regDocument, setRegDocument] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadDocument, setUploadDocument] = useState(null);


  const fetchVerificationStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await verificationApi.getStatus();
      setStatus(res?.data || res);
    } catch (err) {
      console.warn("Error fetching client verification status:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVerificationStatus();
  }, [fetchVerificationStatus]);

  const handleSubmitBusinessVerification = async (e) => {
    e.preventDefault();

    if (!regDocument) {
      setFeedbackMsg({ type: "error", text: "Please provide a Tax ID / Registration number or upload your incorporation certificate." });
      return;
    }

    setSubmitting(true);
    setFeedbackMsg({ type: "", text: "" });

    try {
      const formData = new FormData();

      if (regDocument) {
        formData.append("document", regDocument);
      }

      await verificationApi.submitBusiness(formData);
      setFeedbackMsg({ type: "success", text: "Business documents submitted for compliance review!" });
      fetchVerificationStatus();
    } catch (err) {
      console.error("Business verification error:", err);
      setFeedbackMsg({ type: "error", text: err?.message || "Failed to submit verification documents." });
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = status?.business_status === "approved" || status?.status === "approved";
  const isPending = status?.business_status === "pending" || status?.status === "pending";

  return (
     <DashboardLayout>
    {currentStep === 0 && (
      <VerificationHubPage
        onGetStarted={() => setCurrentStep(1)}
      />
    )}

    {currentStep === 1 && (
      <VerificationDocumentStep
        onContinue={(documentType) => {
          setCurrentStep(2);}}  
      />
    )}
    
     {currentStep === 2 && (
  <VerificationUploadStep
    file={idFile}
    onFileSelect={setIdFile}
    onBack={() => setCurrentStep(1)}
    onContinue={() => setCurrentStep(3)}
  />
)}
{currentStep === 3 && (
  <VerificationSelfieStep
    selfie={selfieFile}
    onSelfieChange={setSelfieFile}
    onContinue={() => setCurrentStep(4)}
    
  />
)}

{currentStep === 4 && (
  <VerificationReviewStep
    documentType={selectedDocumentType}
    idFile={idFile}
    selfie={selfieFile}
    onEdit={setCurrentStep}
    onBack={() => setCurrentStep(3)}
   
  />
)}

  </DashboardLayout>
  );
}




const VerificationHubPage = ({ onGetStarted, onSkip }) => {
  const benefits = [
    "Verified profile badge",
    "Higher trust with clients",
    "Access to verified projects",
    "Secure marketplace for everyone",
  ];
  const handleSubmitVerification = async () => {
  setSubmitting(true);
  setError(null);

  try {
    const formData = new FormData();
    formData.append("document_type", selectedDocumentType);
    formData.append("document", idFile);
    formData.append("selfie", selfieFile);

    await verificationApi.submitIdentity(formData); // use your real API method
    await fetchVerificationStatus();
  } catch (err) {
    setError(err?.message || "Failed to submit verification. Please try again.");
  } finally {
    setSubmitting(false);
  }
};
  return (
    <Cards
      variant="base"
      className="verification-intro-card"
    >
      <div className="verification-intro-content">
        <h1 className="verification-intro-title">
          Verify Your Identity
        </h1>

        <p className="verification-intro-description">
          To build a trusted marketplace, every member
          <br className="verification-desktop-break" />
          complete a quick identity verification, Your
          <br className="verification-desktop-break" />
          information is securely encrypted and used only
          <br className="verification-desktop-break" />
          to verify your account.
        </p>

        <div className="verification-benefits">
          {benefits.map((benefit) => (
            <div className="verification-benefit" key={benefit}>
              <Check
                size={14}
                strokeWidth={1.8}
                className="verification-benefit-check"
              />
              <span>{benefit}</span>
            </div>
          ))}
        </div>

        <div className="verification-intro-actions">
          <PrimaryButton
            text="Let's Get Started"
            onClick={onGetStarted}
            className="verification-start-button"
          />

          <button
            type="button"
            className="verification-skip-button"
            onClick={onSkip}
          >
            Skip for now
          </button>
        </div>
      </div>
    </Cards>
  );
};

const VerificationDocumentStep = ({ initialDocument = "", onContinue, onSkip }) => {
  const [selectedDocument, setSelectedDocument] = useState(initialDocument);
  const steps = [
    "Verification Document",
    "Upload Documents",
    "Take Selfie",
    "Review Information",
  ];

  const documents = [
    {
      id: "aadhaar",
      title: "Aadhaar Card",
      description: "Unique 12-digit identification number issued by UIDAI.",
      Icon: IdCard,
    },
    {
      id: "pan",
      title: "PAN Card",
      description: "Permanent Account Number issued by Income Tax Department.",
      Icon: Contact,
    },
    {
      id: "passport",
      title: "Passport",
      description: "International travel document issued by government.",
      Icon: Contact,
    },
    {
      id: "driving_license",
      title: "Driving License",
      description: "Government-issued driving license.",
      Icon: CreditCard,
    },
  ];

  const handleContinue = () => {
    if (!selectedDocument) return;
    onContinue?.(selectedDocument);
  };

  return (
    <div className="verification-document-page">
      <h1 className="verification-document-page-title">
        Verify Your Identity
      </h1>

      <Stepper
        steps={steps}
        currentStep={1}
        allowClick={false}
        className="verification-document-stepper"
      />

      <Cards
        variant="base"
        className="verification-document-card"
      >
        <div className="verification-document-content">
          <h2 className="verification-document-heading">
            Choose Verification Document
          </h2>

          <p className="verification-document-description">
            Select the type of government-issued ID you would like to
            <br className="verification-document-desktop-break" />
            use for verification.
          </p>

          <div className="verification-document-grid">
            {documents.map(({ id, title, description, Icon }) => {
              const isSelected = selectedDocument === id;

              return (
                <button
                  key={id}
                  type="button"
                  className={`verification-document-option ${isSelected ? "selected" : ""
                    }`}
                  onClick={() => setSelectedDocument(id)}
                  aria-pressed={isSelected}
                >
                  <span className="verification-document-icon">
                    <Icon size={25} strokeWidth={1.6} />
                  </span>

                  <span
                    className={`verification-document-radio ${isSelected ? "checked" : ""
                      }`}
                    aria-hidden="true"
                  >
                    {isSelected && (
                      <span className="verification-document-radio-dot" />
                    )}
                  </span>

                  <span className="verification-document-option-title">
                    {title}
                  </span>

                  <span className="verification-document-option-description">
                    {description}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="verification-document-actions">
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={handleContinue}
              disabled={!selectedDocument}
              className="verification-document-continue"
            />

            {onSkip && (
              <button
                type="button"
                className="verification-document-skip"
                onClick={onSkip}
              >
                Skip for now
              </button>
            )}
          </div>
        </div>
      </Cards>
    </div>
  );
}



 function VerificationUploadStep({
  file,
  onFileSelect,
  onBack,
  onContinue,
}) {


  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

  
const STEPS = [
  "Verification Document",
  "Upload Documents",
  "Take a Selfie",
  "Review Information",
];

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "application/pdf"];
const ACCEPT_ATTRIBUTE = ".png,.jpg,.jpeg,.pdf";
const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const validateFile = (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Unsupported file type. Please upload a PNG, JPEG or PDF.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`;
  }
  return "";
};

const formatFileSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    const validationError = validateFile(selectedFile);
    setError(validationError);

    if (!validationError) {
      onFileSelect(selectedFile);
    }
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
    setIsDragging(true);
  };

  const handleRemove = () => {
    onFileSelect(null);
    setError("");
  };

  const openFilePicker = () => inputRef.current?.click();

  return (
    <div className="verification-upload-page">
      <h1 className="verification-upload-page-title">Verify Your Identity</h1>

      <Stepper
        steps={STEPS}
        currentStep={2}
        allowClick={false}
        className="verification-upload-stepper"
      />

      <Cards variant="base" className="verification-upload-card">
        <div className="verification-upload-content">
          <h2 className="verification-upload-heading">Upload Government ID</h2>

          <p className="verification-upload-description">
            Upload a clear, valid government-issued ID.
            <br className="verification-upload-desktop-break" />
            All details must be clearly visible.
          </p>

          <div
            className={`verification-upload-dropzone ${
              isDragging ? "dragging" : ""
            } ${error ? "has-error" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTRIBUTE}
              className="verification-upload-input"
              onChange={handleInputChange}
              tabIndex={-1}
            />

            <span className="verification-upload-icon">
              <FileUp size={22} strokeWidth={1.6} />
            </span>

            {file ? (
              <div className="verification-upload-file">
                <FileText size={18} strokeWidth={1.6} />
                <span className="verification-upload-file-name">{file.name}</span>
                <span className="verification-upload-file-size">
                  {formatFileSize(file.size)}
                </span>
                <button
                  type="button"
                  className="verification-upload-file-remove"
                  onClick={handleRemove}
                  aria-label="Remove file"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <p className="verification-upload-drop-title">
                  Drag &amp; Drop your file here
                </p>
                <span className="verification-upload-or">or</span>
              </>
            )}

            <PrimaryButton
              text={file ? "Replace File" : "Browse Files"}
              onClick={openFilePicker}
              className="verification-upload-browse"
            />

            <p className="verification-upload-hint">
              PNG, JPEG, PDF | Max {MAX_FILE_SIZE_MB} MB
            </p>

            {error && (
              <p className="verification-upload-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="verification-upload-secure">
            <ShieldCheck size={34} strokeWidth={1.4} />
            <div>
              <h3 className="verification-upload-secure-title">
                Your information is secure
              </h3>
              <p className="verification-upload-secure-text">
                Your documents are encrypted and used only for verification
                purposes.
              </p>
            </div>
          </div>

          <div className="verification-upload-actions">
            <PrimaryButton
              text="Back"
              onClick={onBack}
              className="verification-upload-back"
            />
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={onContinue}
              disabled={!file}
              className="verification-upload-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
}


const VerificationSelfieStep = ({ selfie, onSelfieChange, onContinue }) => {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const VERIFICATION_STEPS = [
  "Verification Document",
  "Upload Documents",
  "Take Selfie",
  "Review Information",
];


const SELFIE_TIPS = [
  "Good lighting",
  "Face camera",
  "Remove glasses",
  "Neutral expression",
];


  useEffect(() => {
    if (!selfie) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(selfie);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selfie]);

  const handleCapture = (e) => {
    const file = e.target.files?.[0];
    if (file) onSelfieChange(file);
    e.target.value = "";
  };

  return (
    <div className="verification-selfie-page">
      <h1 className="verification-selfie-page-title">Verify Your Identity</h1>

      <Stepper
        steps={VERIFICATION_STEPS}
        currentStep={3}
        allowClick={false}
        className="verification-selfie-stepper"
      />

      <Cards variant="base" className="verification-selfie-card">
        <div className="verification-selfie-content">
          <h2 className="verification-selfie-heading">Take A Selfie</h2>

          <p className="verification-selfie-description">
            We’ll compare your photo with your ID document.
          </p>

          <ul className="verification-selfie-tips">
            {SELFIE_TIPS.map((tip) => (
              <li className="verification-selfie-tip" key={tip}>
                <Check size={16} strokeWidth={1.8} />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Your selfie preview"
              className="verification-selfie-preview"
            />
          )}

          <div className="verification-selfie-actions">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              capture="user"
              hidden
              onChange={handleCapture}
            />

            <PrimaryButton
              text={selfie ? "Retake Photo" : "Open Camera"}
              onClick={() => inputRef.current?.click()}
              className="verification-selfie-camera"
            />

            <PrimaryButton
              text="Continue"
              onClick={onContinue}
              disabled={!selfie}
              className="verification-selfie-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};



// ------------------------------------------------------------------
// 1) Add the new step component in VerificationHub.jsx
//    (uses ArrowRight, Cards, Stepper, PrimaryButton and
//     VERIFICATION_STEPS that you already have)
// ------------------------------------------------------------------
const DOCUMENT_TYPE_LABELS = {
  aadhaar: "Aadhaar Card",
  pan: "PAN Card",
  passport: "Passport",
  driving_license: "Driving License",
};

const VerificationReviewStep = ({
  documentType,
  idFile,
  selfie,
  onEdit,
  onBack,
  onContinue,
}) => {
  const reviewItems = [
    {
      label: "Verification Document",
      value: DOCUMENT_TYPE_LABELS[documentType],
      step: 1,
    },
    {
      label: "Upload Document",
      value: idFile?.name,
      step: 2,
    },
    {
      label: "Selfie",
      value: selfie ? "Photo captured" : "",
      step: 3,
    },
  ];
  const VERIFICATION_STEPS = [
  "Verification Document",
  "Upload Documents",
  "Take Selfie",
  "Review Information",
];

  const isComplete = reviewItems.every((item) => item.value);

  return (
    <div className="verification-review-page">
      <h1 className="verification-review-page-title">Verify Your Identity</h1>

      <Stepper
        steps={VERIFICATION_STEPS}
        currentStep={4}
        allowClick={false}
        className="verification-review-stepper"
      />

      <Cards variant="base" className="verification-review-card">
        <div className="verification-review-content">
          <h2 className="verification-review-heading">Review Your Information</h2>

          <p className="verification-review-description">
            Please review the details below.
            <br className="verification-review-desktop-break" />
            Make sure everything is correct before you submit.
          </p>

          <ul className="verification-review-list">
            {reviewItems.map(({ label, value, step }) => (
              <li className="verification-review-item" key={label}>
                <div className="verification-review-info">
                  <span className="verification-review-label">{label}</span>
                  <span className="verification-review-value">
                    {value || "Not provided"}
                  </span>
                </div>

                <button
                  type="button"
                  className="verification-review-edit"
                  onClick={() => onEdit(step)}
                >
                  Edit
                </button>
              </li>
            ))}
          </ul>

          <div className="verification-review-actions">
            <PrimaryButton
              text="Back"
              onClick={onBack}
              className="verification-review-back"
            />
            <PrimaryButton
              text="Continue"
              icon={<ArrowRight size={19} />}
              iconPosition="right"
              onClick={onContinue}
              disabled={!isComplete}
              className="verification-review-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};

// ------------------------------------------------------------------
// 2) In VerificationHub: make sure the document type is stored
// ------------------------------------------------------------------
// const [selectedDocumentType, setSelectedDocumentType] = useState("");
// const [idFile, setIdFile] = useState(null);
// const [selfieFile, setSelfieFile] = useState(null);
//
// ------------------------------------------------------------------
// 3) Render the step (step 3 now continues to step 4)
// ------------------------------------------------------------------
