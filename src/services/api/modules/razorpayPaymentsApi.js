import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

export const IS_RAZORPAY_API_ENABLED = import.meta.env.VITE_ENABLE_RAZORPAY_API !== "false";

export const PAYMENT_STATES = {
  PAYMENT_CREATED: "PAYMENT_CREATED",
  PAYMENT_PENDING: "PAYMENT_PENDING",
  PAYMENT_CAPTURED: "PAYMENT_CAPTURED",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  REFUND_PENDING: "REFUND_PENDING",
  PARTIAL_REFUND: "PARTIAL_REFUND",
  REFUNDED: "REFUNDED",
};

export const SETTLEMENT_STATES = {
  SELLER_AMOUNT_ALLOCATED: "SELLER_AMOUNT_ALLOCATED",
  SELLER_PAYMENT_ON_HOLD: "SELLER_PAYMENT_ON_HOLD",
  DISPUTE_OPEN: "DISPUTE_OPEN",
  RELEASE_AUTHORIZED: "RELEASE_AUTHORIZED",
  SELLER_SETTLED: "SELLER_SETTLED",
  TRANSFER_FAILED: "TRANSFER_FAILED",
  REVERSED: "REVERSED",
};

export const KYC_STATUSES = {
  NOT_STARTED: "NOT_STARTED",
  PENDING: "PENDING",
  UNDER_REVIEW: "UNDER_REVIEW",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
};

let razorpayScriptPromise = null;

export function loadRazorpayCheckout() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout requires a browser environment."));
  }
  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        razorpayScriptPromise = null;
        reject(new Error("Razorpay SDK loaded but window.Razorpay is unavailable."));
      }
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error("Failed to load Razorpay Checkout SDK."));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export class RazorpayCheckoutError extends Error {
  constructor(errorObj = {}) {
    super(errorObj.description || "Payment failed in Razorpay Checkout.");
    this.name = "RazorpayCheckoutError";
    this.code = errorObj.code || "BAD_REQUEST_ERROR";
    this.reason = errorObj.reason || "payment_failed";
    this.source = errorObj.source || "gateway";
    this.step = errorObj.step || "payment_authorization";
    this.metadata = errorObj.metadata || {};
  }
}

/**
 * Opens Razorpay Standard Checkout (https://checkout.razorpay.com/v1/checkout.js).
 * Matches live OpenAPI FundMilestoneResponse fields:
 * - key: client_key_id (or VITE_RAZORPAY_KEY_ID)
 * - order_id: provider_order_id
 * - amount: client_charged_minor (paise)
 */
export async function openRazorpayCheckout({
  keyId,
  orderId,
  amountPaise,
  currency = "INR",
  description = "TechGuild Milestone Escrow Payment",
  image = "/techguild-icon.png",
  prefill = {},
  notes = {},
}) {
  const publicKey = keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;
  if (!publicKey || !orderId) {
    throw new Error("Missing Razorpay public key ID or server-generated order ID.");
  }

  const RazorpayConstructor = await loadRazorpayCheckout();

  return new Promise((resolve, reject) => {
    const rzp = new RazorpayConstructor({
      key: publicKey,
      amount: String(amountPaise),
      currency,
      name: "TechGuild",
      description,
      image,
      order_id: orderId,
      prefill,
      notes,
      theme: { color: "#103CA4" },
      handler: (response) => {
        resolve({
          checkoutCompleted: true,
          paymentStatus: PAYMENT_STATES.PAYMENT_PENDING,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_signature: response.razorpay_signature,
        });
      },
      modal: {
        ondismiss: () => {
          reject(new Error("Razorpay checkout dismissed before payment completion."));
        },
      },
    });

    rzp.on("payment.failed", (response) => {
      reject(new RazorpayCheckoutError(response?.error));
    });

    rzp.open();
  });
}

export function buildSection12DocumentText(record, kind = "customer") {
  const istTime = record.dateTimeIst || `${record.date || ""} ${record.time || ""} IST`.trim();
  if (kind === "seller") {
    return [
      "TECHGUILD Seller Transaction Statement",
      `Transaction ID: ${record.techGuildTransactionId || record.id}`,
      `Project: ${record.project || record.quest || "-"}`,
      `Customer Payment: ${record.grossAmountFormatted || record.total || "-"}`,
      `TechGuild Platform Fee: ${record.platformFeeFormatted || record.fee || "-"}`,
      `Seller Amount: ${record.sellerAmountFormatted || record.receive || record.amount || "-"}`,
      `Settlement Status: ${record.settlementStatus || record.status || "SELLER_PAYMENT_ON_HOLD"}`,
      `Reason: ${record.holdReason || "Awaiting client acceptance"}`,
      `Provider Transfer ID: ${record.providerTransferId || "-"}`,
      `Date/Time (IST): ${istTime}`,
    ].join("\n");
  }

  return [
    "TECHGUILD Payment Receipt",
    `TechGuild Transaction ID: ${record.techGuildTransactionId || record.id}`,
    `Project: ${record.project || record.quest || "-"}`,
    `Amount Paid: ${record.grossAmountFormatted || record.total || "-"}`,
    `TechGuild Platform Fee: ${record.platformFeeFormatted || record.fee || "-"}`,
    `Seller Service Amount: ${record.sellerAmountFormatted || record.amount || "-"}`,
    `Payment Status: ${record.paymentStatus || record.status || "PAYMENT_CAPTURED"}`,
    `Seller Settlement: ${record.settlementStatus || "SELLER_PAYMENT_ON_HOLD"}`,
    `Date/Time (IST): ${istTime}`,
    `Provider Payment ID: ${record.providerPaymentId || "-"}`,
  ].join("\n");
}

export function triggerReceiptDownload(record, kind = "customer") {
  const text = buildSection12DocumentText(record, kind);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${record.techGuildTransactionId || record.id || "techguild-receipt"}-${kind}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export const razorpayPaymentsApi = {
  // Billing Settings (GET /v1/settings/billing)
  getBillingSettings: () => apiClient.get(ENDPOINTS.BILLING.SETTINGS),

  // Client Saved Payment Methods (/v1/settings/billing/payment-methods)
  listClientPaymentMethods: () => apiClient.get(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS),

  addClientPaymentMethod: (body) =>
    apiClient.post(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS, body),

  deleteClientPaymentMethod: (id) =>
    apiClient.delete(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHOD_DETAIL(id)),

  setPrimaryClientPaymentMethod: (id) =>
    apiClient.patch(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHOD_PRIMARY(id), {}),

  // Freelancer Payout Methods (/v1/settings/billing/payout-methods)
  listPayoutMethods: () => apiClient.get(ENDPOINTS.BILLING.PAYOUT_METHODS),

  addPayoutMethod: (body) =>
    apiClient.post(ENDPOINTS.BILLING.PAYOUT_METHODS, body),

  deletePayoutMethod: (id) =>
    apiClient.delete(ENDPOINTS.BILLING.PAYOUT_METHOD_DETAIL(id)),

  setPrimaryPayoutMethod: (id) =>
    apiClient.patch(ENDPOINTS.BILLING.PAYOUT_METHOD_PRIMARY(id), {}),

  // Freelancer Wallet & Withdrawals (/v1/me/wallet*)
  getWallet: () => apiClient.get(ENDPOINTS.WALLET.BASE),

  listWalletTransactions: (params = {}) =>
    apiClient.get(ENDPOINTS.WALLET.TRANSACTIONS, { params }),

  requestWithdrawal: ({ amount, payout_method_id, idempotency_key }) =>
    apiClient.post(ENDPOINTS.WALLET.WITHDRAW, {
      amount,
      payout_method_id,
      idempotency_key: idempotency_key || `wd-${Date.now()}`,
    }),

  listWithdrawals: (params = {}) =>
    apiClient.get(ENDPOINTS.WALLET.WITHDRAWALS, { params }),

  getWithdrawal: (payoutId) =>
    apiClient.get(ENDPOINTS.WALLET.WITHDRAWAL_DETAIL(payoutId)),

  // Client Milestone Funding, Razorpay Confirm, Release & Refund (/v1/quests/{id}/milestones/{milestone_id}/*)
  fundMilestone: (questId, milestoneId, { idempotency_key, payment_method_id } = {}) =>
    apiClient.post(ENDPOINTS.QUESTS.FUND_MILESTONE(questId, milestoneId), {
      idempotency_key: idempotency_key || `fund-${milestoneId}-${Date.now()}`,
      ...(payment_method_id ? { payment_method_id } : {}),
    }),

  confirmMilestoneFunding: (questId, milestoneId, { razorpay_payment_id, razorpay_order_id, razorpay_signature }) =>
    apiClient.post(ENDPOINTS.QUESTS.CONFIRM_MILESTONE_FUNDING(questId, milestoneId), {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
    }),

  getMilestonePayment: (questId, milestoneId) =>
    apiClient.get(ENDPOINTS.QUESTS.MILESTONE_PAYMENT(questId, milestoneId)),

  releaseMilestone: (questId, milestoneId, { idempotency_key, note } = {}) =>
    apiClient.post(ENDPOINTS.QUESTS.RELEASE_MILESTONE(questId, milestoneId), {
      idempotency_key: idempotency_key || `release-${milestoneId}-${Date.now()}`,
      ...(note ? { note } : {}),
    }),

  requestMilestoneRefund: (questId, milestoneId, { reason, idempotency_key }) =>
    apiClient.post(ENDPOINTS.QUESTS.MILESTONE_REFUND(questId, milestoneId), {
      reason,
      idempotency_key: idempotency_key || `refund-${milestoneId}-${Date.now()}`,
    }),

  getMilestoneRefund: (questId, milestoneId) =>
    apiClient.get(ENDPOINTS.QUESTS.MILESTONE_REFUND(questId, milestoneId)),
};

export default razorpayPaymentsApi;
