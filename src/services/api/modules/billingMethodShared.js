import { apiClient, extractErrorMessage } from "@/services/api/apiClient";
import { extractTextFromHtml, isHtmlResponse } from "@/utils/formatApiError";

const STORAGE_PREFIX = "techguild_billing_settings";

export const DEFAULT_BILLING_SETTINGS = {
  activeMethod: null,
  methods: [],
  payoutSchedule: "",
  taxId: "29AABCU9603R1ZM",
  billingHistory: [],
};

export function getStorageKey(scope = "individual") {
  return `${STORAGE_PREFIX}_${scope}`;
}

export function hasValidToken() {
  const token = localStorage.getItem("techguild_token");
  return Boolean(token && token !== "mock-jwt-token");
}

export function extractBackendErrorMessage(err, fallback = "") {
  const data = err?.data ?? err?.response?.data;
  if (data && typeof data === "object") {
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      const joined = data.errors
        .map((item) => item?.message || item?.msg || (typeof item === "string" ? item : ""))
        .filter(Boolean)
        .join(". ");
      if (joined) return joined;
    }
    if (Array.isArray(data.detail) && data.detail.length > 0) {
      const joined = data.detail
        .map((item) => item?.msg || item?.message || (typeof item === "string" ? item : ""))
        .filter(Boolean)
        .join(". ");
      if (joined) return joined;
    }
    if (typeof data.message === "string" && data.message.trim()) return data.message.trim();
    if (typeof data.error === "string" && data.error.trim()) return data.error.trim();
    if (typeof data.detail === "string" && data.detail.trim()) return data.detail.trim();
  } else if (typeof data === "string" && data.trim()) {
    if (isHtmlResponse(data)) {
      return extractTextFromHtml(data) || extractErrorMessage(null, err?.status ?? err?.response?.status);
    }
    return data.trim();
  }

  if (typeof err?.message === "string" && err.message.trim()) {
    if (isHtmlResponse(err.message)) {
      return extractTextFromHtml(err.message) || extractErrorMessage(null, err?.status ?? err?.response?.status);
    }
    return err.message.trim();
  }
  return fallback;
}

export function enforceSinglePrimary(list = [], preferredId = null) {
  if (!Array.isArray(list) || list.length === 0) return [];
  let winnerIndex =
    preferredId !== null && preferredId !== undefined
      ? list.findIndex((m) => String(m?.id) === String(preferredId))
      : -1;
  if (winnerIndex === -1) {
    winnerIndex = list.findIndex((m) =>
      Boolean(m?.isPrimary ?? m?.is_primary ?? m?.primary)
    );
  }
  if (winnerIndex === -1) {
    winnerIndex = 0;
  }
  return list.map((m, idx) => {
    const isWinner = idx === winnerIndex;
    return {
      ...m,
      isPrimary: isWinner,
      is_primary: isWinner,
      primary: isWinner,
    };
  });
}

export function readStoredSettings(scope = "individual") {
  try {
    const raw = localStorage.getItem(getStorageKey(scope));
    if (!raw) return { ...DEFAULT_BILLING_SETTINGS };
    const parsed = JSON.parse(raw);
    const normalizedMethods = enforceSinglePrimary(
      Array.isArray(parsed?.methods) ? parsed.methods : [],
      parsed?.activeMethod?.id
    );
    const activeMethod =
      normalizedMethods.find((m) => m.isPrimary) || null;
    return {
      ...DEFAULT_BILLING_SETTINGS,
      ...parsed,
      activeMethod,
      methods: normalizedMethods,
      billingHistory: Array.isArray(parsed?.billingHistory) ? parsed.billingHistory : [],
    };
  } catch {
    return { ...DEFAULT_BILLING_SETTINGS };
  }
}

export function getCachedStoredSettings(scope = "individual") {
  try {
    const raw = localStorage.getItem(getStorageKey(scope));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeStoredSettings(next, scope = "individual") {
  try {
    localStorage.setItem(getStorageKey(scope), JSON.stringify(next));
  } catch {
    // Ignore storage quota/availability errors
  }
}

export function normalizeServerMethod(item) {
  if (!item) return null;
  const type = String(item.type || "bank").toLowerCase();
  const isPrimary = Boolean(item.isPrimary ?? item.is_primary ?? item.primary);

  if (type === "upi") {
    const handle = item.vpa || item.vpa_masked || "UPI";
    return {
      id: item.id,
      category: "upi",
      badge: "UPI",
      title: handle,
      displayValue: handle,
      subtitle: `UPI · ${handle}`,
      primary: isPrimary,
      is_primary: isPrimary,
      isPrimary,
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
      primary: isPrimary,
      is_primary: isPrimary,
      isPrimary,
      verified: item.status === "active" || item.status === "verified",
      status: item.status,
      raw: item,
    };
  }

  const rawBankName = String(item.bank_name || item.bankName || "").trim();
  const resolvedBankName =
    rawBankName && rawBankName.toLowerCase() !== "bank" ? rawBankName : "";
  const bankLabel =
    resolvedBankName ||
    (item.ifsc ? `${String(item.ifsc).trim().toUpperCase().slice(0, 4)} Bank` : "Bank");
  const masked = item.masked_account || (item.last4 ? `••••••${item.last4}` : "••••");
  return {
    id: item.id,
    category: "bank",
    badge: "Bank",
    bankName: resolvedBankName || bankLabel,
    title: bankLabel,
    displayValue: `${bankLabel} — ${masked}`,
    subtitle: [
      item.masked_account ? `A/C ${item.masked_account}` : null,
      item.ifsc ? `IFSC ${item.ifsc}` : null,
      item.account_holder || null,
    ]
      .filter(Boolean)
      .join(" · "),
    primary: isPrimary,
    is_primary: isPrimary,
    isPrimary,
    verified: item.status === "active" || item.status === "verified",
    status: item.status,
    raw: item,
  };
}

export function buildLocalMethodRecord({ method, card, upi, bank }, overrides = {}) {
  if (method === "card") {
    const last4 = String(card?.last4 || card?.cardNumber || "").replace(/\D/g, "").slice(-4);
    const brandLabel = card?.brand ? String(card.brand).toUpperCase() : "Card";
    const cardName = String(card?.cardName || "").trim();
    const expiry = String(card?.expiry || "").trim();
    return {
      id: `card-${last4}-${Date.now()}`,
      category: "card",
      badge: "Card",
      title: `${brandLabel} •••• ${last4}`,
      displayValue: `${brandLabel} — ••••${last4}`,
      subtitle: [cardName, expiry ? `Exp ${expiry}` : ""].filter(Boolean).join(" · "),
      primary: true,
      is_primary: true,
      isPrimary: true,
      verified: true,
      rememberCard: Boolean(card?.rememberCard),
      ...overrides,
    };
  }

  if (method === "upi") {
    const cleanUpi = String(upi?.upiId || "").trim();
    return {
      id: `upi-${cleanUpi}-${Date.now()}`,
      category: "upi",
      badge: "UPI",
      title: cleanUpi,
      displayValue: cleanUpi,
      subtitle: `UPI · ${cleanUpi}`,
      primary: true,
      is_primary: true,
      isPrimary: true,
      verified: true,
      ...overrides,
    };
  }

  const accDigits = String(bank?.accountNumber || "").replace(/\D/g, "");
  const last4 = accDigits.slice(-4);
  const cleanIfsc = String(bank?.ifscCode || "").trim().toUpperCase();
  const bankPrefix = cleanIfsc.slice(0, 4);
  const rawBankName = String(bank?.bankName || "").trim();
  const resolvedBankName =
    rawBankName && rawBankName.toLowerCase() !== "bank"
      ? rawBankName
      : bankPrefix
        ? `${bankPrefix} Bank`
        : "Bank";
  const maskedAccount = `••••••${last4}`;
  const holderName = String(bank?.accountHolder || "").trim();

  return {
    id: `${(bankPrefix || "bank").toLowerCase()}-${last4}-${Date.now()}`,
    category: "bank",
    badge: "Bank",
    bankName: resolvedBankName,
    title: resolvedBankName,
    displayValue: `${resolvedBankName} — ${maskedAccount}`,
    subtitle: [
      last4 ? `A/C ••${last4}` : "",
      cleanIfsc ? `IFSC ${cleanIfsc}` : "",
      holderName,
    ]
      .filter(Boolean)
      .join(" · "),
    primary: true,
    is_primary: true,
    isPrimary: true,
    verified: true,
    raw: {
      bank_name: resolvedBankName,
      masked_account: maskedAccount,
      last4,
      ifsc: cleanIfsc,
    },
    ...overrides,
  };
}

export function normalizeTransaction(tx) {
  return {
    id: tx.id,
    title: tx.description || (tx.type ? `${tx.type[0].toUpperCase()}${tx.type.slice(1)}` : "Transaction"),
    type: tx.type || "credit",
    amount: Number(tx.amount ?? 0),
    currency: tx.currency || "INR",
    reference: tx.reference || "",
    createdAt: tx.created_at || "",
  };
}

export function updateLocalSettings(scope, { payoutSchedule, taxId }) {
  const current = readStoredSettings(scope);
  const updated = {
    ...current,
    ...(payoutSchedule !== undefined ? { payoutSchedule } : {}),
    ...(taxId !== undefined ? { taxId } : {}),
  };
  writeStoredSettings(updated, scope);
  return updated;
}

export function saveActiveMethodToStorage(scope, methodRecord) {
  const current = readStoredSettings(scope);
  const existingMethods = Array.isArray(current.methods) ? current.methods : [];
  const nextMethods = methodRecord
    ? enforceSinglePrimary(
        [
          methodRecord,
          ...existingMethods.filter(
            (m) => String(m.id) !== String(methodRecord.id)
          ),
        ],
        methodRecord.id
      )
    : enforceSinglePrimary(existingMethods);
  const activeMethod =
    (methodRecord
      ? nextMethods.find((m) => String(m.id) === String(methodRecord.id))
      : nextMethods.find((m) => m.isPrimary)) || null;
  const updated = {
    ...current,
    activeMethod,
    methods: nextMethods,
  };
  writeStoredSettings(updated, scope);
  return activeMethod;
}

export function updatePrimaryMethodInStorage(scope, id) {
  const current = readStoredSettings(scope);
  const methods = enforceSinglePrimary(current.methods || [], id);
  const activeMethod =
    methods.find((m) => m.isPrimary) || current.activeMethod || null;
  const updated = { ...current, methods, activeMethod };
  writeStoredSettings(updated, scope);
  return updated;
}

export function removeMethodFromStorage(scope, id) {
  const current = readStoredSettings(scope);
  const prevMethods = current.methods || [];
  const removed = prevMethods.find((m) => String(m.id) === String(id));
  const remaining = prevMethods.filter((m) => String(m.id) !== String(id));
  const needPrimaryReassign =
    Boolean(removed?.isPrimary ?? removed?.is_primary ?? removed?.primary) ||
    String(current.activeMethod?.id) === String(id);
  const preferredId = needPrimaryReassign
    ? remaining[0]?.id
    : remaining.find((m) => Boolean(m?.isPrimary ?? m?.is_primary ?? m?.primary))?.id;
  const methods = enforceSinglePrimary(remaining, preferredId);
  const activeMethod = methods.find((m) => m.isPrimary) || null;
  const updated = { ...current, methods, activeMethod };
  writeStoredSettings(updated, scope);
  return updated;
}

export function runQaSimulationChecks({ method, upi, bank, otpCode, upiSecondsLeft } = {}) {
  if (method === "card" && otpCode === "000000") {
    return { verified: false, live: false };
  }
  if (method === "upi") {
    const cleanUpi = String(upi?.upiId || "").trim();
    if (upiSecondsLeft <= 0) {
      return { verified: false, live: false, reason: "timeout" };
    }
    if (cleanUpi.toLowerCase().startsWith("fail@")) {
      return { verified: false, live: false, returnToForm: true };
    }
  }
  if (method === "bank") {
    const accDigits = String(bank?.accountNumber || "").replace(/\D/g, "");
    if (accDigits.endsWith("0000")) {
      return { verified: false, live: false, returnToForm: true };
    }
  }
  return null;
}

export async function fetchMethodsWithErrorPropagation(scope, listEndpoint) {
  const stored = readStoredSettings(scope);
  if (!hasValidToken()) return stored;

  try {
    const methodsRes = await apiClient.get(listEndpoint);
    const next = { ...stored };
    const rawList = methodsRes?.methods || methodsRes?.data?.methods || [];

    if (Array.isArray(rawList) && rawList.length > 0) {
      const normalizedList = enforceSinglePrimary(
        rawList.map(normalizeServerMethod).filter(Boolean)
      );
      const primary =
        normalizedList.find((m) => m.isPrimary) || normalizedList[0] || null;
      next.activeMethod = primary;
      next.methods = normalizedList;
    } else if (Array.isArray(rawList)) {
      next.activeMethod = null;
      next.methods = [];
    }

    writeStoredSettings(next, scope);
    return next;
  } catch (err) {
    const message = extractBackendErrorMessage(err, "Failed to load methods.");
    if (err && typeof err === "object") {
      err.message = message;
      throw err;
    }
    throw new Error(message, { cause: err });
  }
}

export async function submitLiveVerification({
  endpoint,
  payload,
  methodInput,
  fallbackErrorMessage,
}) {
  if (hasValidToken()) {
    try {
      const response = await apiClient.post(endpoint, payload);
      const item = response?.data || response;
      const itemStatus = String(item?.status || "").toLowerCase();

      if (
        itemStatus === "failed" ||
        itemStatus === "rejected" ||
        itemStatus === "unsupported"
      ) {
        return {
          verified: false,
          live: true,
          returnToForm: true,
          message:
            response?.message ||
            item?.reason ||
            "This payment method is not supported or could not be verified.",
        };
      }

      const normalized =
        normalizeServerMethod(item) || buildLocalMethodRecord(methodInput);
      return {
        verified: true,
        live: true,
        methodRecord: normalized,
        message: "",
      };
    } catch (err) {
      return {
        verified: false,
        live: true,
        returnToForm: true,
        message: extractBackendErrorMessage(err, fallbackErrorMessage),
      };
    }
  }

  return {
    verified: true,
    live: false,
    message: "",
    methodRecord: buildLocalMethodRecord(methodInput),
  };
}
