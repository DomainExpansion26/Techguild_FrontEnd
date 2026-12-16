import React, { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  Cards,
  DashboardLayout,
  Popup,
  PrimaryButton,
  SecondaryButton,
  Loader,
} from "@/Components";
import {
  KYC_STATUSES,
  PAYMENT_STATES,
  SETTLEMENT_STATES,
  razorpayPaymentsApi,
} from "@/services/api";
import { showSnackbar } from "@/store";
import "./Payment.css";

const INITIAL_LEDGER_RECORDS = [
  {
    id: "TG-TXN-2026-000123",
    projectId: "proj-1042",
    projectTitle: "AI Chatbot Prototype · M2",
    customer: "Futura AI (Client)",
    seller: "Arjun Mehta",
    linkedAccountId: "acc_RZP_88412",
    kycStatus: KYC_STATUSES.VERIFIED,
    providerPaymentId: "pay_RZP_1042_M2",
    providerTransferId: "trf_RZP_1042_M2",
    grossAmount: 14700,
    platformFee: 700,
    sellerAmount: 14000,
    paymentStatus: PAYMENT_STATES.PAYMENT_CAPTURED,
    settlementStatus: SETTLEMENT_STATES.SELLER_PAYMENT_ON_HOLD,
  },
  {
    id: "TG-TXN-2026-000122",
    projectId: "proj-1031",
    projectTitle: "SaaS Dashboard Design · M1",
    customer: "Acme Corp",
    seller: "PixelCraft Studio",
    linkedAccountId: "acc_RZP_77301",
    kycStatus: KYC_STATUSES.VERIFIED,
    providerPaymentId: "pay_RZP_1031_M1",
    providerTransferId: "trf_RZP_1031_M1",
    grossAmount: 6400,
    platformFee: 400,
    sellerAmount: 6000,
    paymentStatus: PAYMENT_STATES.PAYMENT_CAPTURED,
    settlementStatus: SETTLEMENT_STATES.SELLER_SETTLED,
  },
  {
    id: "TG-TXN-2026-000119",
    projectId: "proj-1018",
    projectTitle: "Mobile App Redesign · M2",
    customer: "Nova Labs",
    seller: "Riya Sharma",
    linkedAccountId: "acc_RZP_65210",
    kycStatus: KYC_STATUSES.PENDING,
    providerPaymentId: "pay_RZP_1018_M2",
    providerTransferId: "trf_RZP_1018_M2",
    grossAmount: 10500,
    platformFee: 500,
    sellerAmount: 10000,
    paymentStatus: PAYMENT_STATES.PAYMENT_CAPTURED,
    settlementStatus: SETTLEMENT_STATES.DISPUTE_OPEN,
    disputeReason: "Deliverable incomplete · Requested partial refund",
  },
];

const INITIAL_EXCEPTIONS = [
  {
    id: "EXC-01",
    type: "Seller KYC Pending Hold",
    techGuildTransactionId: "TG-TXN-2026-000119",
    providerRef: "trf_RZP_1018_M2",
    detail: "Seller linked account KYC is PENDING; settlement blocked per FR-03.",
    severity: "Warning",
  },
  {
    id: "EXC-02",
    type: "Webhook Retry Queue",
    techGuildTransactionId: "TG-TXN-2026-000123",
    providerRef: "evt_RZP_transfer_901",
    detail: "Awaiting Razorpay Route transfer.settled webhook confirmation.",
    severity: "Info",
  },
];

const inr = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;

export default function Payment() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("payments"); // "payments" | "disputes" | "reconciliation" | "audit"
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState(INITIAL_LEDGER_RECORDS);
  const [auditLog, setAuditLog] = useState([
    {
      id: "AUD-101",
      timestamp: "2026-12-07 15:10 IST",
      actor: "system-webhook",
      action: "PAYMENT_CAPTURED",
      target: "TG-TXN-2026-000123",
      detail: "Razorpay payment pay_RZP_1042_M2 captured; seller ₹14,000 placed ON HOLD.",
    },
  ]);

  const [modalAction, setModalAction] = useState(null); // { type: "release"|"refund"|"resolve", record }
  const [actionReason, setActionReason] = useState("");
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const appendAudit = (action, target, detail) => {
    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}`,
        timestamp: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST",
        actor: "admin-finance",
        action,
        target,
        detail,
      },
      ...prev,
    ]);
  };

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      activeTab === "disputes"
        ? records.filter((r) => r.settlementStatus === SETTLEMENT_STATES.DISPUTE_OPEN)
        : records;

    if (!q) return base;
    return base.filter((r) =>
      [r.id, r.projectId, r.projectTitle, r.customer, r.seller, r.providerPaymentId]
        .filter(Boolean)
        .some((val) => val.toLowerCase().includes(q))
    );
  }, [records, activeTab, query]);

  const openActionModal = (type, record) => {
    setModalAction({ type, record });
    setActionReason("");
    setActionConfirmed(false);
  };

  const handleConfirmAdminAction = async () => {
    if (!modalAction || !actionConfirmed || !actionReason.trim()) return;
    const { type, record } = modalAction;

    if (type === "release" && record.kycStatus !== KYC_STATUSES.VERIFIED) {
      dispatch(
        showSnackbar({
          message: "Cannot release funds: seller Razorpay Route KYC is not VERIFIED.",
          type: "error",
        })
      );
      return;
    }

    setBusy(true);
    try {
      if (type === "release" || type === "resolve") {
        try {
          await razorpayPaymentsApi.releaseMilestone(record.projectId, record.milestoneId || record.id, {
            note: actionReason.trim(),
          });
        } catch {
          // Offline preview fallback
        }
        setRecords((prev) =>
          prev.map((r) =>
            r.id === record.id
              ? { ...r, settlementStatus: SETTLEMENT_STATES.RELEASE_AUTHORIZED }
              : r
          )
        );
        appendAudit(
          type === "release" ? "TRANSFER_RELEASE_REQUESTED" : "DISPUTE_RESOLVED_RELEASE",
          record.id,
          `${actionReason.trim()} (Provider ref: ${record.providerTransferId})`
        );
        dispatch(
          showSnackbar({
            message: `Release authorized for ${record.id}. Final state updates via Razorpay webhook.`,
            type: "success",
          })
        );
      } else if (type === "refund") {
        try {
          await razorpayPaymentsApi.requestMilestoneRefund(record.projectId, record.milestoneId || record.id, {
            reason: actionReason.trim(),
          });
        } catch {
          // Offline preview fallback
        }
        setRecords((prev) =>
          prev.map((r) =>
            r.id === record.id
              ? { ...r, paymentStatus: PAYMENT_STATES.REFUND_PENDING }
              : r
          )
        );
        appendAudit(
          "REFUND_REQUESTED",
          record.id,
          `${actionReason.trim()} (Provider ref: ${record.providerPaymentId})`
        );
        dispatch(
          showSnackbar({
            message: `Refund initiated for ${record.id}.`,
            type: "info",
          })
        );
      }
      setModalAction(null);
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "TechGuildTransactionId",
      "ProjectId",
      "Customer",
      "Seller",
      "ProviderPaymentId",
      "GrossAmountINR",
      "PlatformFeeINR",
      "SellerAmountINR",
      "PaymentStatus",
      "SettlementStatus",
      "KycStatus",
    ].join(",");

    const rows = filteredRecords.map((r) =>
      [
        r.id,
        r.projectId,
        `"${r.customer}"`,
        `"${r.seller}"`,
        r.providerPaymentId,
        r.grossAmount,
        r.platformFee,
        r.sellerAmount,
        r.paymentStatus,
        r.settlementStatus,
        r.kycStatus,
      ].join(",")
    );

    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "techguild-finance-reconciliation.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    appendAudit("EXPORT_FINANCE_REPORT", "ALL", `Exported ${filteredRecords.length} ledger rows`);
    dispatch(showSnackbar({ message: "Finance reconciliation report exported.", type: "success" }));
  };

  return (
    <DashboardLayout searchPlaceholder="Search transactions, projects, sellers...">
      <div className="admin-pay-page">
        <div className="admin-pay-head">
          <div>
            <h1 className="admin-pay-title">Payments, Escrow &amp; Reconciliation</h1>
            <p className="admin-pay-sub">
              Razorpay Route split ledger, KYC eligibility checks, dispute queue, and webhook reconciliation.
            </p>
          </div>
          <SecondaryButton text="Export Finance CSV" onClick={handleExportCsv} />
        </div>

        <div className="admin-pay-stats">
          <Cards variant="base" padding="16px">
            <div className="admin-pay-stat-label">Gross Captured</div>
            <div className="admin-pay-stat-val">
              {inr(records.reduce((s, r) => s + r.grossAmount, 0))}
            </div>
          </Cards>
          <Cards variant="base" padding="16px">
            <div className="admin-pay-stat-label">TechGuild Platform Fees</div>
            <div className="admin-pay-stat-val">
              {inr(records.reduce((s, r) => s + r.platformFee, 0))}
            </div>
          </Cards>
          <Cards variant="base" padding="16px">
            <div className="admin-pay-stat-label">Seller Held / Disputed</div>
            <div className="admin-pay-stat-val">
              {inr(
                records
                  .filter((r) => r.settlementStatus !== SETTLEMENT_STATES.SELLER_SETTLED)
                  .reduce((s, r) => s + r.sellerAmount, 0)
              )}
            </div>
          </Cards>
          <Cards variant="base" padding="16px">
            <div className="admin-pay-stat-label">Reconciliation Exceptions</div>
            <div className="admin-pay-stat-val">{INITIAL_EXCEPTIONS.length}</div>
          </Cards>
        </div>

        <div className="admin-pay-tabs">
          {[
            { id: "payments", label: "All Payments" },
            { id: "disputes", label: "Dispute Queue" },
            { id: "reconciliation", label: "Reconciliation & Webhooks" },
            { id: "audit", label: "Audit Log" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`admin-pay-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {(activeTab === "payments" || activeTab === "disputes") && (
          <Cards variant="base" padding="20px">
            <div className="admin-pay-search-bar" style={{ marginBottom: 14 }}>
              <input
                type="text"
                className="admin-pay-search-input"
                placeholder="Search by TechGuild Transaction ID, Project ID, Customer, Seller, or Razorpay Payment ID..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="admin-pay-table-wrap">
              <table className="admin-pay-table">
                <thead>
                  <tr>
                    <th>TechGuild TXN / Provider ID</th>
                    <th>Project</th>
                    <th>Customer / Seller</th>
                    <th>Gross / Fee / Seller</th>
                    <th>KYC Status</th>
                    <th>Payment &amp; Settlement</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div><strong>{r.id}</strong></div>
                        <div className="admin-pay-mono">{r.providerPaymentId}</div>
                      </td>
                      <td>
                        <div>{r.projectTitle}</div>
                        <div className="admin-pay-mono">{r.projectId}</div>
                      </td>
                      <td>
                        <div>{r.customer}</div>
                        <div style={{ color: "#64748b" }}>
                          {r.seller} ({r.linkedAccountId})
                        </div>
                      </td>
                      <td>
                        <div><strong>{inr(r.grossAmount)}</strong></div>
                        <div style={{ color: "#64748b" }}>
                          Fee {inr(r.platformFee)} · Seller {inr(r.sellerAmount)}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`admin-pay-pill ${
                            r.kycStatus === KYC_STATUSES.VERIFIED
                              ? "admin-pay-pill--ok"
                              : "admin-pay-pill--hold"
                          }`}
                        >
                          {r.kycStatus}
                        </span>
                      </td>
                      <td>
                        <div>{r.paymentStatus}</div>
                        <span
                          className={`admin-pay-pill ${
                            r.settlementStatus === SETTLEMENT_STATES.SELLER_SETTLED
                              ? "admin-pay-pill--ok"
                              : r.settlementStatus === SETTLEMENT_STATES.DISPUTE_OPEN
                                ? "admin-pay-pill--danger"
                                : "admin-pay-pill--hold"
                          }`}
                        >
                          {r.settlementStatus}
                        </span>
                      </td>
                      <td>
                        <div className="admin-pay-actions">
                          {r.settlementStatus === SETTLEMENT_STATES.SELLER_PAYMENT_ON_HOLD && (
                            <button
                              type="button"
                              className="admin-pay-btn admin-pay-btn--primary"
                              onClick={() => openActionModal("release", r)}
                            >
                              Release
                            </button>
                          )}
                          {r.settlementStatus === SETTLEMENT_STATES.DISPUTE_OPEN && (
                            <button
                              type="button"
                              className="admin-pay-btn admin-pay-btn--primary"
                              onClick={() => openActionModal("resolve", r)}
                            >
                              Resolve
                            </button>
                          )}
                          {r.paymentStatus === PAYMENT_STATES.PAYMENT_CAPTURED && (
                            <button
                              type="button"
                              className="admin-pay-btn admin-pay-btn--warn"
                              onClick={() => openActionModal("refund", r)}
                            >
                              Refund
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Cards>
        )}

        {activeTab === "reconciliation" && (
          <Cards variant="base" padding="20px">
            <div className="admin-pay-table-wrap">
              <table className="admin-pay-table">
                <thead>
                  <tr>
                    <th>Exception ID</th>
                    <th>Type</th>
                    <th>Transaction</th>
                    <th>Provider Reference</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {INITIAL_EXCEPTIONS.map((ex) => (
                    <tr key={ex.id}>
                      <td className="admin-pay-mono">{ex.id}</td>
                      <td><strong>{ex.type}</strong></td>
                      <td className="admin-pay-mono">{ex.techGuildTransactionId}</td>
                      <td className="admin-pay-mono">{ex.providerRef}</td>
                      <td>{ex.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Cards>
        )}

        {activeTab === "audit" && (
          <Cards variant="base" padding="20px">
            <div className="admin-pay-table-wrap">
              <table className="admin-pay-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="admin-pay-mono">{entry.timestamp}</td>
                      <td>{entry.actor}</td>
                      <td><strong>{entry.action}</strong></td>
                      <td className="admin-pay-mono">{entry.target}</td>
                      <td>{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Cards>
        )}
      </div>

      <Popup
        open={Boolean(modalAction)}
        onClose={() => { if (!busy) setModalAction(null); }}
        title={
          modalAction?.type === "refund"
            ? "Confirm Razorpay Refund"
            : modalAction?.type === "resolve"
              ? "Resolve Dispute & Release"
              : "Authorize Hold Release"
        }
        subtitle={
          modalAction
            ? `${modalAction.record.id} · ${modalAction.record.projectTitle}`
            : undefined
        }
        footer={
          modalAction ? (
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", width: "100%" }}>
              <SecondaryButton
                text="Cancel"
                onClick={() => setModalAction(null)}
                disabled={busy}
              />
              <PrimaryButton
                icon={busy ? <Loader size={18} /> : undefined}
                iconPosition="left"
                text={busy ? "Submitting..." : "Confirm Action"}
                onClick={handleConfirmAdminAction}
                disabled={busy || !actionConfirmed || !actionReason.trim()}
              />
            </div>
          ) : null
        }
      >
        {modalAction && (
          <div className="admin-pay-modal-form">
            <textarea
              className="admin-pay-textarea"
              placeholder="Mandatory audit reason (logged with actor, timestamp, and provider reference)..."
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
            />
            <label className="admin-pay-confirm-row">
              <input
                type="checkbox"
                checked={actionConfirmed}
                onChange={(e) => setActionConfirmed(e.target.checked)}
              />
              <span>
                I confirm I have verified eligibility, KYC status ({modalAction.record.kycStatus}),
                and authorization for this financial action.
              </span>
            </label>
          </div>
        )}
      </Popup>
    </DashboardLayout>
  );
}
