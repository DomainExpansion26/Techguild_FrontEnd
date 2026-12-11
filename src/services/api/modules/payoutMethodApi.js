import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";
import {
  fetchMethodsWithErrorPropagation,
  getCachedStoredSettings,
  hasValidToken,
  normalizeTransaction,
  readStoredSettings,
  removeMethodFromStorage,
  runQaSimulationChecks,
  saveActiveMethodToStorage,
  submitLiveVerification,
  updateLocalSettings,
  updatePrimaryMethodInStorage,
  writeStoredSettings,
} from "./billingMethodShared";

const SCOPE = "individual";

function buildIndividualPayload({ method, card, upi, bank }) {
  const detectedBrand = String(card?.brand || "visa").toLowerCase();

  if (method === "card") {
    const last4 = (card?.last4 || card?.cardNumber?.replace(/\D/g, "") || "0000").slice(-4);
    return {
      provider: "razorpay",
      type: "card",
      purpose: "payout",
      set_primary: true,
      brand: detectedBrand,
      last4,
    };
  }

  if (method === "upi") {
    return {
      provider: "razorpay",
      type: "upi",
      purpose: "payout",
      set_primary: true,
      vpa: upi.upiId.trim(),
    };
  }

  const cleanIfsc = bank.ifscCode.trim().toUpperCase();
  const resolvedBankName =
    String(bank.bankName || "").trim() || `${cleanIfsc.slice(0, 4)} Bank`;
  return {
    provider: "razorpay",
    type: "bank",
    purpose: "payout",
    set_primary: true,
    account_holder: bank.accountHolder.trim(),
    account_number: bank.accountNumber.replace(/\D/g, ""),
    bank_name: resolvedBankName,
    ifsc: cleanIfsc,
  };
}

export const payoutMethodApi = {
  getCachedSettings: () => getCachedStoredSettings(SCOPE),

  getSettings: () =>
    fetchMethodsWithErrorPropagation(SCOPE, ENDPOINTS.BILLING.PAYOUT_METHODS),

  updateSettings: async ({ payoutSchedule, taxId }) =>
    updateLocalSettings(SCOPE, { payoutSchedule, taxId }),

  saveActiveMethod: async (methodRecord) =>
    saveActiveMethodToStorage(SCOPE, methodRecord),

  setPrimaryMethod: async (id) => {
    if (hasValidToken() && id) {
      await apiClient.patch(ENDPOINTS.BILLING.PAYOUT_METHOD_PRIMARY(id), {});
    }
    return updatePrimaryMethodInStorage(SCOPE, id);
  },

  deleteMethod: async (id) => {
    if (hasValidToken() && id) {
      await apiClient.delete(ENDPOINTS.BILLING.PAYOUT_METHOD_DETAIL(id));
    }
    return removeMethodFromStorage(SCOPE, id);
  },

  getBillingHistory: async () => {
    const stored = readStoredSettings(SCOPE);
    if (!hasValidToken()) {
      return stored.billingHistory;
    }

    const res = await apiClient.get(ENDPOINTS.WALLET.TRANSACTIONS, {
      params: { limit: 10, offset: 0 },
    });
    const list = res?.transactions || res?.data?.transactions || [];
    if (Array.isArray(list)) {
      const normalized = list.map(normalizeTransaction);
      writeStoredSettings({ ...stored, billingHistory: normalized }, SCOPE);
      return normalized;
    }
    return stored.billingHistory;
  },

  initiateVerification: async ({ method }) => ({ initiated: true, method }),

  verifyMethod: async ({ method, card, upi, bank, otpCode, upiSecondsLeft }) => {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const qaFailure = runQaSimulationChecks({
      method,
      upi,
      bank,
      otpCode,
      upiSecondsLeft,
    });
    if (qaFailure) return qaFailure;

    return submitLiveVerification({
      endpoint: ENDPOINTS.BILLING.PAYOUT_METHODS,
      payload: buildIndividualPayload({ method, card, upi, bank }),
      methodInput: { method, card, upi, bank },
      fallbackErrorMessage: "Could not save payout method.",
    });
  },
};

export default payoutMethodApi;
