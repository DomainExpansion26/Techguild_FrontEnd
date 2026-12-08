import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";

const STORAGE_PREFIX = "techguild_billing_settings";

const DEFAULT_SETTINGS = {
  activeMethod: null,
  payoutSchedule: "",
  taxId: "29AABCU9603R1ZM",
  billingHistory: [],
};

function getStorageKey(scope = "individual") {
  return `${STORAGE_PREFIX}_${scope}`;
}

function readStoredSettings(scope = "individual") {
  try {
    const raw = localStorage.getItem(getStorageKey(scope));
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      billingHistory: Array.isArray(parsed?.billingHistory) ? parsed.billingHistory : [],
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeStoredSettings(next, scope = "individual") {
  try {
    localStorage.setItem(getStorageKey(scope), JSON.stringify(next));
  } catch {
    // Ignore storage quota/availability errors
  }
}

function normalizeServerMethod(item) {
  if (!item) return null;
  const type = String(item.type || "bank").toLowerCase();

  if (type === "upi") {
    const handle = item.vpa || item.vpa_masked || "UPI";
    return {
      id: item.id,
      category: "upi",
      badge: "UPI",
      title: handle,
      displayValue: handle,
      subtitle: `UPI · ${handle}`,
      primary: Boolean(item.is_primary),
      verified: item.status === "active" || item.status === "verified",
      status: item.status,
      raw: item,
    };
  }

  if (type === "card") {
    const last4 = item.last4 || "0000";
    const brand = item.brand ? item.brand.toUpperCase() : "Card";
    const exp =
      item.exp_month && item.exp_year
        ? `Exp ${String(item.exp_month).padStart(2, "0")}/${String(item.exp_year).slice(-2)}`
        : "";
    return {
      id: item.id,
      category: "card",
      badge: "Card",
      title: `${brand} •••• ${last4}`,
      displayValue: `${brand} — ••••${last4}`,
      subtitle: exp || `${brand} · ••••${last4}`,
      primary: Boolean(item.is_primary),
      verified: item.status === "active" || item.status === "verified",
      status: item.status,
      raw: item,
    };
  }

  const bankLabel = item.bank_name || (item.ifsc ? item.ifsc.slice(0, 4) : "Bank");
  const masked = item.masked_account || (item.last4 ? `••••••${item.last4}` : "••••");
  return {
    id: item.id,
    category: "bank",
    badge: "Bank",
    title: bankLabel,
    displayValue: `${bankLabel} — ${masked}`,
    subtitle: [
      item.masked_account ? `A/C ${item.masked_account}` : null,
      item.ifsc ? `IFSC ${item.ifsc}` : null,
      item.account_holder || null,
    ]
      .filter(Boolean)
      .join(" · "),
    primary: Boolean(item.is_primary),
    verified: item.status === "active" || item.status === "verified",
    status: item.status,
    raw: item,
  };
}

function buildLocalMethodRecord({ method, card, upi, bank }, overrides = {}) {
  if (method === "card") {
    const last4 = (card?.last4 || card?.cardNumber?.replace(/\D/g, "") || "").slice(-4);
    return {
      id: `card-${last4}-${Date.now()}`,
      category: "card",
      badge: "Card",
      title: `Card •••• ${last4}`,
      displayValue: `Card — ••••${last4}`,
      subtitle: `${card.cardName.trim()} · Exp ${card.expiry}`,
      primary: true,
      verified: true,
      rememberCard: Boolean(card.rememberCard),
      ...overrides,
    };
  }

  if (method === "upi") {
    const cleanUpi = upi.upiId.trim();
    return {
      id: `upi-${cleanUpi}-${Date.now()}`,
      category: "upi",
      badge: "UPI",
      title: cleanUpi,
      displayValue: cleanUpi,
      subtitle: `UPI · ${cleanUpi}`,
      primary: true,
      verified: true,
      ...overrides,
    };
  }

  const accDigits = bank.accountNumber.replace(/\D/g, "");
  const last4 = accDigits.slice(-4);
  const cleanIfsc = bank.ifscCode.trim().toUpperCase();
  const bankPrefix = cleanIfsc.slice(0, 4);

  return {
    id: `${bankPrefix.toLowerCase()}-${last4}-${Date.now()}`,
    category: "bank",
    badge: "Bank",
    title: `${bankPrefix} Bank`,
    displayValue: `${bankPrefix} — ••••••${last4}`,
    subtitle: `A/C ••${last4} · IFSC ${cleanIfsc} · ${bank.accountHolder.trim()}`,
    primary: true,
    verified: true,
    ...overrides,
  };
}

function buildStrictApiPayload({ method, card, upi, bank, scope }) {
  if (scope === "client") {
    // OpenAPI: AddClientPaymentMethodRequest (additionalProperties: false)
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
        brand: "visa",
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

  // OpenAPI: AddPayoutMethodRequest (additionalProperties: false)
  if (method === "card") {
    const last4 = (card?.last4 || card?.cardNumber?.replace(/\D/g, "") || "0000").slice(-4);
    return {
      provider: "razorpay",
      type: "card",
      purpose: "payout",
      set_primary: true,
      brand: "visa",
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
  return {
    provider: "razorpay",
    type: "bank",
    purpose: "payout",
    set_primary: true,
    account_holder: bank.accountHolder.trim(),
    account_number: bank.accountNumber.replace(/\D/g, ""),
    bank_name: `${cleanIfsc.slice(0, 4)} Bank`,
    ifsc: cleanIfsc,
  };
}

export const payoutMethodApi = {
  // Hydrate activeMethod from live OpenAPI Payment/Payout Methods endpoint
  // (/v1/settings/billing/payment-methods or /v1/settings/billing/payout-methods),
  // falling back to localStorage if unauthenticated or offline.
  getSettings: async (scope = "individual") => {
    const stored = readStoredSettings(scope);
    const token = localStorage.getItem("techguild_token");
    if (!token || token === "mock-jwt-token") {
      return stored;
    }

    try {
      const listEndpoint =
        scope === "client"
          ? ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS
          : ENDPOINTS.BILLING.PAYOUT_METHODS;

      const methodsRes = await apiClient.get(listEndpoint);
      const next = { ...stored };
      const rawList = methodsRes?.methods || methodsRes?.data?.methods || [];

      if (Array.isArray(rawList) && rawList.length > 0) {
        const primary = rawList.find((m) => m.is_primary) || rawList[0];
        next.activeMethod = normalizeServerMethod(primary);
      }

      writeStoredSettings(next, scope);
      return next;
    } catch {
      return stored;
    }
  },

  // Persist payout schedule and GST / Tax ID
  updateSettings: async ({ payoutSchedule, taxId }, scope = "individual") => {
    const current = readStoredSettings(scope);
    const updated = {
      ...current,
      ...(payoutSchedule !== undefined ? { payoutSchedule } : {}),
      ...(taxId !== undefined ? { taxId } : {}),
    };
    writeStoredSettings(updated, scope);
    return updated;
  },

  // Persist active payout/payment method record
  saveActiveMethod: async (methodRecord, scope = "individual") => {
    const current = readStoredSettings(scope);
    const updated = {
      ...current,
      activeMethod: methodRecord,
    };
    writeStoredSettings(updated, scope);
    return methodRecord;
  },

  // Fetch billing & invoice history
  getBillingHistory: async (scope = "individual") => {
    return readStoredSettings(scope).billingHistory;
  },

  // Step 1 -> Step 2 (pre-check before OTP/UPI/Bank verification step)
  initiateVerification: async ({ method }) => {
    return { initiated: true, method };
  },

  // Step 2 -> Verify & persist to live backend OpenAPI:
  // - Client: POST /v1/settings/billing/payment-methods
  // - Freelancer: POST /v1/settings/billing/payout-methods
  // Simulation failure triggers preserved for modal testing: OTP "000000", "fail@...", acct ending "0000"
  verifyMethod: async ({ method, card, upi, bank, otpCode, upiSecondsLeft, scope = "individual" }) => {
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (method === "card" && otpCode === "000000") {
      return { verified: false, live: false };
    }
    if (method === "upi") {
      const cleanUpi = upi.upiId.trim();
      if (upiSecondsLeft <= 0 || cleanUpi.toLowerCase().startsWith("fail@")) {
        return { verified: false, live: false };
      }
    }
    if (method === "bank") {
      const accDigits = bank.accountNumber.replace(/\D/g, "");
      if (accDigits.endsWith("0000")) {
        return { verified: false, live: false };
      }
    }

    const token = localStorage.getItem("techguild_token");
    if (token && token !== "mock-jwt-token") {
      const endpoint =
        scope === "client"
          ? ENDPOINTS.BILLING.CLIENT_PAYMENT_METHODS
          : ENDPOINTS.BILLING.PAYOUT_METHODS;
      const body = buildStrictApiPayload({ method, card, upi, bank, scope });

      try {
        const response = await apiClient.post(endpoint, body);
        const item = response?.data || response;
        const normalized = normalizeServerMethod(item) || buildLocalMethodRecord({ method, card, upi, bank });
        const statusMsg =
          item?.status === "pending_verification"
            ? "Payment method added and pending verification."
            : response?.message || "Payment method verified and updated.";
        return {
          verified: true,
          live: true,
          methodRecord: normalized,
          message: statusMsg,
        };
      } catch (err) {
        // Real validation/business error from live backend -> show exact error message
        if (err?.status && err.status !== 404 && err.status !== 401 && err.status !== 0) {
          return {
            verified: false,
            live: true,
            message: err.message || "Could not save payment method.",
          };
        }
        // Offline / unauthenticated fallback continues below
      }
    }

    return {
      verified: true,
      live: false,
      message: "Payment method verified and updated.",
      methodRecord: buildLocalMethodRecord({ method, card, upi, bank }),
    };
  },
};

export default payoutMethodApi;
