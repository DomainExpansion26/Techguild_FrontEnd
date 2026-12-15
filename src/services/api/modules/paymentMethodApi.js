import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";
import {
  fetchMethodsWithErrorPropagation,
  getCachedStoredSettings,
  hasValidToken,
  readStoredSettings,
  removeMethodFromStorage,
  runQaSimulationChecks,
  saveActiveMethodToStorage,
  submitLiveVerification,
  updateLocalSettings,
  updatePrimaryMethodInStorage,
} from "./billingMethodShared";

const SCOPE = "client";

function buildClientPayload({ method, card, upi, bank }) {
  const detectedBrand = String(card?.brand || "visa").toLowerCase();

  if (method === "card") {
    const [mmStr, yyStr] = String(card?.expiry || "").split("/");
    const expMonth = parseInt(mmStr, 10) || 12;
    const expYear = yyStr ? 2000 + parseInt(yyStr, 10) : 2028;
    const last4 = (card?.last4 || card?.cardNumber?.replace(/\D/g, "") || "0000").slice(-4);
    return {
      provider: "razorpay",
      provider_method_id: `pm_rzp_card_${last4}_${Date.now()}`,
      type: "card",
      set_primary: true,
      brand: detectedBrand,
      exp_month: expMonth,
      exp_year: expYear,
      last4,
    };
  }

  if (method === "upi") {
    const cleanUpi = upi.upiId.trim();
    return {
      provider: "razorpay",
      provider_method_id: `pm_rzp_upi_${Date.now()}`,
      type: "upi",
      set_primary: true,
      vpa_masked: cleanUpi,
    };
  }

  const last4 = bank.accountNumber.replace(/\D/g, "").slice(-4);
  return {
    provider: "razorpay",
    provider_method_id: `pm_rzp_nb_${last4}_${Date.now()}`,
    type: "netbanking",
    set_primary: true,
    last4,
  };
}

export const paymentMethodApi = {
  getCachedSettings: () => getCachedStoredSettings(SCOPE),

  getSettings: () =>
    fetchMethodsWithErrorPropagation(SCOPE, ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS),

  updateSettings: async ({ payoutSchedule, taxId }) =>
    updateLocalSettings(SCOPE, { payoutSchedule, taxId }),

  saveActiveMethod: async (methodRecord) =>
    saveActiveMethodToStorage(SCOPE, methodRecord),

  setPrimaryMethod: async (id) => {
    if (hasValidToken() && id) {
      await apiClient.patch(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHOD_PRIMARY(id), {});
    }
    return updatePrimaryMethodInStorage(SCOPE, id);
  },

  deleteMethod: async (id) => {
    if (hasValidToken() && id) {
      await apiClient.delete(ENDPOINTS.BILLING.CLIENT_PAYMENT_METHOD_DETAIL(id));
    }
    return removeMethodFromStorage(SCOPE, id);
  },

  getBillingHistory: async () => readStoredSettings(SCOPE).billingHistory,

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
      endpoint: ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS,
      payload: buildClientPayload({ method, card, upi, bank }),
      methodInput: { method, card, upi, bank },
      fallbackErrorMessage: "Could not save payment method.",
    });
  },
};

export default paymentMethodApi;
