
import React, { useState, useEffect, useCallback } from "react";
import { DashboardLayout } from "@/Components";
import { verificationApi } from "@/services/api";
import "./VerificationHub.css";

export default function VerificationHub() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [businessName, setBusinessName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [regDocument, setRegDocument] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState({
    type: "",
    text: "",
  });

  // Fetch verification status
  const fetchVerificationStatus = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await verificationApi.getStatus();
      setStatus(res?.data || res);
    } catch (err) {
      console.error("Error fetching client verification status:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to fetch verification status."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVerificationStatus();
  }, [fetchVerificationStatus]);

  // Submit business verification
  const handleSubmitBusinessVerification = async (e) => {
    e.preventDefault();

    if (!businessName.trim()) {
      setFeedbackMsg({
        type: "error",
        text: "Please enter your company or entity name.",
      });
      return;
    }

    if (!regDocument && !taxId.trim()) {
      setFeedbackMsg({
        type: "error",
        text:
          "Please provide a Tax ID / Registration number or upload your incorporation certificate.",
      });
      return;
    }

    setSubmitting(true);
    setFeedbackMsg({ type: "", text: "" });

    try {
      const formData = new FormData();

      formData.append("business_name", businessName.trim());
      formData.append("tax_id", taxId.trim());

      if (regDocument) {
        formData.append("document", regDocument);
      }

      await verificationApi.submitBusiness(formData);

      setFeedbackMsg({
        type: "success",
        text: "Business documents submitted for compliance review!",
      });

      // Refresh verification status after successful submission
      await fetchVerificationStatus();
    } catch (err) {
      console.error("Business verification error:", err);

      setFeedbackMsg({
        type: "error",
        text:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to submit verification documents.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const verificationStatus = String(
    status?.business_status ?? status?.status ?? ""
  ).toLowerCase();

  const isApproved = verificationStatus === "approved";
  const isPending = verificationStatus === "pending";

  return (
    <DashboardLayout>
      <div
        style={{
          padding: "32px 40px",
          maxWidth: "900px",
          margin: "0 auto",
          width: "100%",
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
        }}
      >
        <header className="mb-4">
          <h1 className="fs-3 fw-bold mb-1">
            Business &amp; Company Verification
          </h1>

          <p className="text-secondary mb-0">
            Verify your enterprise or agency credentials to unlock verified
            employer badges and higher escrow limits.
          </p>
        </header>

        {error && (
          <div className="alert alert-danger mb-4" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="card p-5 text-center bg-white shadow-sm rounded-3">
            <div
              className="spinner-border text-primary mx-auto mb-3"
              role="status"
            >
              <span className="visually-hidden">Loading...</span>
            </div>

            <p className="text-secondary mb-0">
              Checking verification status...
            </p>
          </div>
        ) : isApproved ? (
          <div className="card p-5 border-success text-center bg-white shadow-sm rounded-3">
            <div className="fs-1 mb-2">🛡️</div>

            <h3 className="fs-4 fw-bold text-success mb-2">
              Your Business is Fully Verified!
            </h3>

            <p className="text-secondary mb-0">
              Your company has passed all compliance requirements. You have
              verified status across the marketplace.
            </p>
          </div>
        ) : isPending ? (
          <div className="card p-5 border-warning text-center bg-white shadow-sm rounded-3">
            <div className="fs-1 mb-2">⏳</div>

            <h3 className="fs-4 fw-bold text-warning-emphasis mb-2">
              Verification Under Review
            </h3>

            <p className="text-secondary mb-0">
              Our compliance officers are reviewing your business
              incorporation documents. We will notify you upon approval.
            </p>
          </div>
        ) : (
          <div className="card p-4 border rounded-3 shadow-sm bg-white">
            <h4 className="fs-5 fw-bold mb-3">
              Submit Company Documents
            </h4>

            {feedbackMsg.text && (
              <div
                className={`alert ${
                  feedbackMsg.type === "success"
                    ? "alert-success"
                    : "alert-danger"
                } py-2`}
                role="alert"
              >
                {feedbackMsg.text}
              </div>
            )}

            <form onSubmit={handleSubmitBusinessVerification}>
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Company / Entity Name
                </label>

                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Acme Technologies Inc."
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Tax ID / CIN / GST / Business Registration Number
                </label>

                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. GSTIN or registration number"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold">
                  Certificate of Incorporation / Business Proof (PDF or Image)
                </label>

                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="form-control"
                  onChange={(e) =>
                    setRegDocument(e.target.files?.[0] || null)
                  }
                />

                {regDocument && (
                  <small className="text-success mt-1 d-block">
                    Selected document: {regDocument.name}
                  </small>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary px-4 py-2"
                style={{
                  backgroundColor: "#103CA4",
                  borderColor: "#103CA4",
                }}
                disabled={submitting}
              >
                {submitting
                  ? "Submitting for Verification..."
                  : "Submit Documents"}
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
