import React, { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Check, IdCard, CreditCard, Contact, ArrowRight, FileUp, FileText, X, ShieldCheck, Clock3, CheckCircle2, ExternalLink, Info, MessageSquareText, UserRound, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Cards, DashboardLayout } from "@/Components";
import Stepper from "@/Components/Stepper/Stepper";
import PrimaryButton from "@/Components/Button/Primarybutton";
import { verificationApi } from "@/services/api";
import "./verification.css";
import { COLORS } from "@/constants";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */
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
const cardProps2 = {
  variant: "base",
  width: "100%",
  height: "auto",
  radius: "12px",
  padding: "45px",
  bg: "#FFFFFF",
  shadow: "none",
  className: "verification-document-card",
};
const VERIFICATION_STEPS = [
  "Verification Document",
  "Upload Documents",
  "Take Selfie",
  "Review Information",
];

const DOCUMENT_TYPES = [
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

const INTRO_BENEFITS = [
  "Verified profile badge",
  "Higher trust with clients",
  "Access to verified projects",
  "Secure marketplace for everyone",
];

const SELFIE_TIPS = [
  "Good lighting",
  "Face camera",
  "Remove glasses",
  "Neutral expression",
];

const IDENTITY_TRUST_POINTS = 40;
const SUBMITTED_STEP = 5;

const TRUST_MILESTONES = [
  { label: "Email Verified", points: 10, completed: true },
  { label: "Profile Completed", points: 20, completed: true },
  { label: "Identity Verified", points: IDENTITY_TRUST_POINTS, completed: true },
  { label: "First Project/ Proposal", points: 30, completed: false },
];

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "application/pdf"];
const ACCEPT_ATTRIBUTE = ".png,.jpg,.jpeg,.pdf";
const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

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

const getDocumentTitle = (id) =>
  DOCUMENT_TYPES.find((doc) => doc.id === id)?.title;

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function VerificationHub() {
  const navigate = useNavigate();
  // states used
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [isVerified,setIsverified] = useState(false)

  const [currentStep, setCurrentStep] = useState(0);
  const [selectedDocumentType, setSelectedDocumentType] = useState("");
  const [idFile, setIdFile] = useState(null);
  const [selfieFile, setSelfieFile] = useState(null);


  // check verification status 
  const fetchVerificationStatus = useCallback(async () => {
    setLoading(true);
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


 // submit document 
  const handleSubmitVerification = async () => {
    setError(null);
    setSubmitting(true);
    try {
      // await verificationApi.submit({ documentType: selectedDocumentType, idFile, selfieFile });
      setCurrentStep(SUBMITTED_STEP);
    } catch (err) {
      setError("Failed to submit verification. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // go to verfication after submiting
  const handleGoToVerificationStatus = () => {
    setCurrentStep(6);
    

  };


  // verified status 
  const handleVerificationResult = (response) => {
  console.log("[Verification] Handling result:", response);

  // TODO: Read the actual status from the API response.
  // TODO: If verified, show the verified page.
  // TODO: If pending, show the pending page.
  // TODO: If rejected, show the rejection/resubmission page.
};

 const renderContent = () => {
  const verificationStatus = String(
    status?.status ?? status?.data?.status ?? ""
  ).toLowerCase();

  // Show the verified page when the API confirms verification.
  if (
    verificationStatus === "approved" ||
    verificationStatus === "verified"
  ) {
    return <VerificationStatusPage isVerified={true} />;
  }

  // Show the submitted confirmation immediately after submission.
  if (currentStep === SUBMITTED_STEP) {
    return (
      <VerificationSubmittedPage
        onContinue={handleGoToVerificationStatus}
      />
    );
  }

  // Show the pending status page after clicking Next.
  if (
    currentStep === 6 ||
    verificationStatus === "pending"
  ) {
    return (
      <VerificationStatusPage
        isVerified={true}
        documentType={
          getDocumentTitle(selectedDocumentType) || "Aadhaar Card"
        }
      />

    );
  }

  switch (currentStep) {
    case 1:
      return (
        
        <VerificationDocumentStep
          initialDocument={selectedDocumentType}
          onContinue={(documentType) => {
            setSelectedDocumentType(documentType);
            setCurrentStep(2);
          }}
        />
      

      );

    case 2:
      return (
        <VerificationUploadStep
          file={idFile}
          onFileSelect={setIdFile}
          onBack={() => setCurrentStep(1)}
          onContinue={() => setCurrentStep(3)}
        />
      );

    case 3:
      return (
        <VerificationSelfieStep
          selfie={selfieFile}
          onSelfieChange={setSelfieFile}
          onContinue={() => setCurrentStep(4)}
        />
      );

    case 4:
      return (
        <VerificationReviewStep
          documentType={selectedDocumentType}
          idFile={idFile}
          selfie={selfieFile}
          isSubmitting={submitting}
          error={error}
          onEdit={setCurrentStep}
          onBack={() => setCurrentStep(3)}
          onContinue={handleSubmitVerification}
        />
      );

    default:
      return (
        <VerificationHubPage
          onGetStarted={() => setCurrentStep(1)}
        />
      );
  }
};
  return <DashboardLayout>{renderContent()}</DashboardLayout>;
}

/* ------------------------------------------------------------------ */
/* Step 0: Intro                                                       */
/* ------------------------------------------------------------------ */

const VerificationHubPage = ({ onGetStarted, onSkip }) => (
  <Cards {...cardProps} className="verification-intro-card">
    <div className="verification-intro-content">
      <div className="verification-intro-div-1">
        <h1 className="verification-intro-title">Verify Your Identity</h1>

        <p className="verification-intro-description">
          To build a trusted marketplace, every member
          <br className="verification-desktop-break" />
          complete a quick identity verification, Your
          <br className="verification-desktop-break" />
          information is securely encrypted and used only
          <br className="verification-desktop-break" />
          to verify your account.
        </p>

      </div>
      <div className="verification-intro-div-2">
        <div className="verification-benefits">
          {INTRO_BENEFITS.map((benefit) => (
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


          <div className="div-3">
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
    </div>
  </Cards>
);

/* ------------------------------------------------------------------ */
/* Step 1: Choose document                                             */
/* ------------------------------------------------------------------ */

const VerificationDocumentStep = ({
  initialDocument = "",
  onContinue,
  onSkip,
}) => {
  const [selectedDocument, setSelectedDocument] = useState(initialDocument);

  const handleContinue = () => {
    if (!selectedDocument) return;
    onContinue?.(selectedDocument);
  };

  return (
    <div className="verification-document-page">
      <h1 className="verification-document-page-title">Verify Your Identity</h1>

      <Stepper
        steps={VERIFICATION_STEPS}
        currentStep={1}
        allowClick={false}
        className="verification-document-stepper"
      />

      <Cards {...cardProps2} variant="base" className="verification-document-card">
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
            {DOCUMENT_TYPES.map(({ id, title, description, Icon }) => {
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
};

/* ------------------------------------------------------------------ */
/* Step 2: Upload document                                             */
/* ------------------------------------------------------------------ */

const VerificationUploadStep = ({ file, onFileSelect, onBack, onContinue }) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");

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

  return (
    <div className="verification-upload-page">
      <h1 className="verification-upload-page-title">Verify Your Identity</h1>

      <Stepper
        steps={VERIFICATION_STEPS}
        currentStep={2}
        allowClick={false}
        className="verification-upload-stepper"
      />

      <Cards {...cardProps2} variant="base" className="verification-upload-card">
        <div className="verification-upload-content">
          <h2 className="verification-upload-heading">Upload Government ID</h2>

          <p className="verification-upload-description">
            Upload a clear, valid government-issued ID.
            <br className="verification-upload-desktop-break" />
            All details must be clearly visible.
          </p>

          <div
            className={`verification-upload-dropzone ${isDragging ? "dragging" : ""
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
              onClick={() => inputRef.current?.click()}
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
};

/* ------------------------------------------------------------------ */
/* Step 3: Selfie                                                      */
/* ------------------------------------------------------------------ */


const VerificationSelfieStep = ({ selfie, onSelfieChange, onContinue }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  // Start and stop the camera when needed.
  useEffect(() => {
    if (!cameraOpen) return;

    let cancelled = false;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera access is unavailable. Please use HTTPS or localhost."
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 640 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err.name === "NotAllowedError"
              ? "Camera permission was denied. Please allow camera access in your browser settings."
              : err.message || "Unable to open your camera."
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraOpen]);

  // Show a preview of the captured photo.
  useEffect(() => {
    if (!selfie) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(selfie);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selfie]);

  const handleOpenCamera = () => {
    setCameraError("");
    setCameraOpen(true);
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera is not ready yet. Please try again.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    // Mirror the image so it looks natural for a front-facing selfie.
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Unable to capture photo. Please try again.");
          return;
        }

        const photo = new File([blob], "identity-selfie.jpg", {
          type: "image/jpeg",
        });

        onSelfieChange(photo);
        setCameraOpen(false);
        setCameraError("");
      },
      "image/jpeg",
      0.92
    );
  };

  const handleRetake = () => {
    onSelfieChange(null);
    setPreviewUrl("");
    setCameraError("");
    setCameraOpen(true);
  };

  return (
    <div className="verification-selfie-page">
      <h1 className="verification-selfie-page-title">
        Verify Your Identity
      </h1>

      <Stepper
        steps={VERIFICATION_STEPS}
        currentStep={3}
        allowClick={false}
        className="verification-selfie-stepper"
      />

      <Cards {...cardProps} variant="base" className="verification-selfie-card">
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

          {/* Round camera / photo preview */}
          {/* Show the camera or selfie only after Open Camera is clicked */}
          {(cameraOpen || selfie) && (
            <div className="verification-camera-circle">
              {cameraOpen ? (
                <video
                  ref={videoRef}
                  className="verification-camera-video"
                  autoPlay
                  playsInline
                  muted
                />
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Captured identity selfie"
                  className="verification-selfie-preview"
                />
              ) : null}
            </div>
          )}

          <canvas ref={canvasRef} hidden />

          {cameraError && (
            <p className="verification-camera-error" role="alert">
              {cameraError}
            </p>
          )}

          <div className="verification-selfie-actions">
            {cameraOpen ? (
              <PrimaryButton
                text="Capture Photo"
                onClick={handleCapture}
                className="verification-selfie-camera"
              />
            ) : selfie ? (
              <PrimaryButton
                text="Retake Photo"
                onClick={handleRetake}
                className="verification-selfie-camera"
              />
            ) : (
              <PrimaryButton
                text="Open Camera"
                onClick={handleOpenCamera}
                className="verification-selfie-camera"
              />
            )}

            <PrimaryButton
              text="Continue"
              onClick={onContinue}
              disabled={!selfie || cameraOpen}
              className="verification-selfie-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};


/* ------------------------------------------------------------------ */
/* Step 4: Review                                                      */
/* ------------------------------------------------------------------ */

const VerificationReviewStep = ({
  documentType,
  idFile,
  selfie,
  isSubmitting,
  error,
  onEdit,
  onBack,
  onContinue,
}) => {
  const reviewItems = [
    {
      label: "Verification Document",
      value: getDocumentTitle(documentType),
      step: 1,
    },
    { label: "Upload Document", value: idFile?.name, step: 2 },
    { label: "Selfie", value: selfie ? "Photo captured" : "", step: 3 },
  ];

  const cardProps3 = {
    variant: "base",
    width: "1127px",
    height: "523px",
    radius: "12px",
    bg: "#FFFFFF",
    shadow: "none",
    padding: "45px",
    className: "verification-document-card",
  };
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

      <Cards {...cardProps3} variant="base" className="verification-review-card">
        <div className="verification-review-content">
          <div className="verificatio-review-div-1">
            <h2 className="verification-review-heading">Review Your Information</h2>

            <p className="verification-review-description">
              Please review the details below.
              <br className="verification-review-desktop-break" />
              Make sure everything is correct before you submit.
            </p>
          </div>

          <ul className="verification-review-list">
            {reviewItems.map(({ label, value, step }) => (
              <li className="verification-review-item" key={label}>
                <div className="verification-review-info">
                  <span className="verification-review-label">{label}</span>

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

          {error && (
            <p className="verification-review-error" role="alert">
              {error}
            </p>
          )}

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
              className="verification-review-continue"
            />
          </div>
        </div>
      </Cards>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Step 5: Verification submitted                                      */
/* ------------------------------------------------------------------ */

const VerificationSubmittedPage = ({ onContinue }) => {

  const cardPropsSubmitted = {
    variant: "base",
    width: "1127px",
    height: "876px",
    radius: "12px",
    padding: "45px",
    bg: "#FFFFFF",
    shadow: "none",
    className: "verification-document-card",
  };
  return (

    <Cards {...cardPropsSubmitted} variant="base" className="verification-submitted-card">
      <div className="verification-submitted-content">
        <span className="verification-submitted-icon">
          <Check size={84} strokeWidth={4} />
        </span>

        <h1 className="verification-submitted-title">Verification Submitted</h1>

        <p className="verification-submitted-description">
          Your documents have been received
          <br />
          successfully.
        </p>

        <p className="verification-submitted-label">Estimated Review</p>
        <p className="verification-submitted-time">24-48 Hours</p>

        <PrimaryButton
          text="Next"
          icon={<ArrowRight size={19} />}
          iconPosition="right"
          onClick={onContinue}
          className="verification-submitted-button"
        />
      </div>
    </Cards>
  )
};


/* ------------------------------------------------------------------ */
/*  Final: Verification Success Page                                        */
/* -
----------------------------------------------------------------- */

const VerifiedShieldIllustration = () => (
  <svg
    className="verification-success-illustration"
    viewBox="0 0 100 112"
    aria-hidden="true"
  >
    <ellipse cx="50" cy="104" rx="36" ry="4" fill="#e3e8f5" />
    <path
      d="M50 6 84 18v34c0 22-14 40-34 48C30 92 16 74 16 52V18Z"
      fill="#eaf1ff"
      stroke="#c7d6f7"
      strokeWidth="1.5"
    />
    <rect x="27" y="34" width="46" height="32" rx="3" fill={COLORS.white} stroke="#c7d6f7" />
    <path d="M27 42v-5a3 3 0 0 1 3-3h40a3 3 0 0 1 3 3v5Z" fill="#1238a5" />
    <text x="50" y="40" fontSize="4" fontWeight="700" fill={COLORS.white} textAnchor="middle">
      IDENTITY
    </text>
    <circle cx="35" cy="53" r="4.5" fill="#cfdcf8" />
    <rect x="43" y="49" width="22" height="2.5" rx="1.2" fill="#dbe4f8" />
    <rect x="43" y="55" width="16" height="2.5" rx="1.2" fill="#dbe4f8" />
    <rect x="33" y="69" width="34" height="9" rx="4.5" fill="#dff7e6" stroke="#4cc972" />
    <text x="50" y="75.4" fontSize="4.6" fontWeight="700" fill="#1f9d4d" textAnchor="middle">
      SUBMITTED
    </text>
    <circle cx="82" cy="13" r="9" fill={COLORS.white} />
    <circle cx="82" cy="13" r="7.5" fill="#22c55e" />
    <path
      d="m78.5 13.2 2.6 2.6 4.6-5"
      fill="none"
      stroke={COLORS.white}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const VerificationSuccessPage = ({ onGoToDashboard }) => (
  <Cards {...cardProps} variant="base" className="verification-success-card">
    <div className="verification-success-content">
      <VerifiedShieldIllustration />

      <h1 className="verification-success-title">
        Identity Verified
        <br />
        Successfully !
      </h1>

      <div className="verification-success-banner">
        <h2 className="verification-success-banner-title">
          Verification Completed
        </h2>
        <p className="verification-success-banner-text">
          You have earned +{IDENTITY_TRUST_POINTS} trust points!
        </p>
      </div>

      <ol className="verification-success-tracker">
        {TRUST_MILESTONES.map(({ label, points, completed }, index) => (
          <li
            key={label}
            className={`verification-success-milestone ${completed ? "completed" : "locked"
              } ${TRUST_MILESTONES[index + 1]?.completed ? "linked" : ""}`}
          >
            <span className="verification-success-node">
              {completed ? (
                <span className="verification-success-node-dot" />
              ) : (
                <Lock size={13} strokeWidth={1.8} />
              )}
            </span>
            <span className="verification-success-milestone-label">{label}</span>
            <span className="verification-success-milestone-points">
              +{points} Trust Points
            </span>
          </li>
        ))}
      </ol>

      <PrimaryButton
        text="Go To Dashboard"
        icon={<ArrowRight size={19} />}
        iconPosition="right"
        onClick={onGoToDashboard}
        className="verification-success-button"
      />
    </div>
  </Cards>
);

/* ------------------------------------------------------------------ */
/* Fianl: Verification status dashboard                                          */
/* ------------------------------------------------------------------ */
const REVIEW_STEPS = [
  "Our team will review your submitted documents",
  "We may contact you if additional information is needed",
  "You'll receive a notification once verified",
  "After verification, you'll get a verified profile badge",
];

const VERIFIED_STEPS = [
  "You can now access all verified features",
  "Your verified profile will be visible to Clients",
  "You can start applying projects and earning",
  "If you ever need to update your information, you can manage it in settings",
];
const VerificationStatusPage = ({
  isVerified = true,
  documentType = "Aadhaar Card",
  onContactSupport,
}) => {
  const nextSteps = isVerified ? VERIFIED_STEPS : REVIEW_STEPS;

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
              ? "Verification Complete"
              : "Verification Under Review"}
          </h1>

          {isVerified && (
            <span className="vs-heading-check">
              <Check size={33} strokeWidth={2.8} />
            </span>
          )}
        </div>

        <p>
          {isVerified
            ? "Your identity has been successfully verified. You now have access to all features on TechGuild."
            : "Your documents have been submitted successfully and are currently being reviewed by our team."}
        </p>
      </header>

      {/* Overview cards */}
      <section className="vs-overview-grid">
        {/* Estimated verification time / verified success */}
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
                  <h2>Your identity is 
                    <br />
                    verified</h2>
                </div>

                <span className="vs-status-pill">
                  <CheckCircle2 size={13} />
                  Verified
                </span>
              </div>

              <div className="vs-status-divider" />

              <p className="vs-status-description">
                You now have a verified profile badge and can securely hire
                freelancers on TechGuild.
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
          width="534px"
          height="281px"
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

      {/* Submitted documents */}
      <Cards
        variant="base"
        width="1087px"
        height="299px"
        padding="22px 24px"
        radius="12px"
        shadow="none"
        bg="#FFFFFF"
        className="vs-documents-card"
      >
        <div className="vs-documents-header">
          <div>
            <h2>Submitted Documents</h2>
            <p>
              {isVerified
                ? "Your documents have been reviewed and verified."
                : "Here are the documents you've submitted for verification."}
            </p>
          </div>

          <span className="vs-documents-badge">
            {isVerified ? (
              <>
                <CheckCircle2 size={14} />
                All Documents Verified
              </>
            ) : (
              "Submitted"
            )}
          </span>
        </div>

        <div className="vs-documents-divider" />

        {[
          {
            label: "Government ID",
            description: documentType,
            Icon: IdCard,
          },
          {
            label: "Selfie",
            description: "Live photo for identity verification",
            Icon: UserRound,
          },
        ].map(({ label, description, Icon }) => (
          <div className="vs-document-row" key={label}>
            <div className="vs-document-main">
              <span className="vs-document-icon">
                <Icon size={20} strokeWidth={1.6} />
              </span>

              <div className="vs-document-copy">
                <h3>{label}</h3>
                <p>{description}</p>
              </div>
            </div>

            <div className="vs-document-status">
              <span className="vs-document-check">
                <Check size={8} strokeWidth={4} />
              </span>

              <div className="vs-document-status-copy">
                <span className="vs-document-status-label">
                  {isVerified ? "Verified" : "Submitted"}
                </span>

                <span className="vs-document-date">
                  {isVerified ? "Identity confirmed" : "Awaiting review"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </Cards>

      {/* Support banner */}
      <div
  variant="base"
  width="1087px"
  height="86px"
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
