import { apiClient } from "@/services/api/apiClient";
import {
  enforceSinglePrimary,
  extractBackendErrorMessage,
  normalizeServerMethod,
  buildLocalMethodRecord,
  normalizeTransaction,
  saveActiveMethodToStorage,
  updatePrimaryMethodInStorage,
  removeMethodFromStorage,
  runQaSimulationChecks,
  fetchMethodsWithErrorPropagation,
  submitLiveVerification,
} from "@/services/api/modules/billingMethodShared";
import {
  buildSection12DocumentText,
  RazorpayCheckoutError,
  openRazorpayCheckout,
} from "@/services/api/modules/razorpayPaymentsApi";
import {
  resolveNotificationUserType,
  getNotificationSettingsPath,
  getTypeFiltersForRole,
} from "@/services/api/modules/notificationsApi";

describe("billingMethodShared", () => {
  test("enforceSinglePrimary ensures exactly one primary method", () => {
    const list = enforceSinglePrimary(
      [
        { id: "m1", isPrimary: true },
        { id: "m2", isPrimary: true },
      ],
      "m2"
    );
    expect(list[0].isPrimary).toBe(false);
    expect(list[1].isPrimary).toBe(true);
    expect(enforceSinglePrimary([])).toEqual([]);
  });

  test("normalizeServerMethod normalizes upi, card, and bank records", () => {
    const upi = normalizeServerMethod({ id: "u1", type: "upi", vpa: "a@okicici", status: "verified", is_primary: true });
    expect(upi.category).toBe("upi");
    expect(upi.verified).toBe(true);
    expect(upi.isPrimary).toBe(true);

    const card = normalizeServerMethod({ id: "c1", type: "card", brand: "visa", last4: "4242", exp_month: 4, exp_year: 2029 });
    expect(card.title).toBe("VISA •••• 4242");
    expect(card.subtitle).toBe("Exp 04/29");

    const bank = normalizeServerMethod({ id: "b1", type: "bank", ifsc: "HDFC0001234", last4: "7890" });
    expect(bank.title).toBe("HDFC Bank");
    expect(bank.displayValue).toContain("7890");
    expect(normalizeServerMethod(null)).toBeNull();
  });

  test("storage lifecycle: save, switch primary, remove primary reassigns next", () => {
    const m1 = buildLocalMethodRecord({ method: "upi", upi: { upiId: "one@upi" } }, { id: "m1" });
    const m2 = buildLocalMethodRecord({ method: "upi", upi: { upiId: "two@upi" } }, { id: "m2" });

    saveActiveMethodToStorage("client", m1);
    saveActiveMethodToStorage("client", m2);
    expect(updatePrimaryMethodInStorage("client", "m1").activeMethod.id).toBe("m1");

    const afterRemove = removeMethodFromStorage("client", "m1");
    expect(afterRemove.methods).toHaveLength(1);
    expect(afterRemove.activeMethod.id).toBe("m2");
  });

  test("normalizeTransaction formats credit description fallback", () => {
    expect(normalizeTransaction({ id: "t1", type: "payout", amount: "1500" })).toMatchObject({
      id: "t1",
      title: "Payout",
      amount: 1500,
      currency: "INR",
    });
  });

  test("runQaSimulationChecks catches simulated failure cases", () => {
    expect(runQaSimulationChecks({ method: "card", otpCode: "000000" })).toEqual({
      verified: false,
      live: false,
    });
    expect(runQaSimulationChecks({ method: "upi", upi: { upiId: "ok@upi" }, upiSecondsLeft: 0 })).toMatchObject({
      reason: "timeout",
    });
    expect(runQaSimulationChecks({ method: "upi", upi: { upiId: "fail@upi" }, upiSecondsLeft: 10 })).toMatchObject({
      returnToForm: true,
    });
    expect(runQaSimulationChecks({ method: "bank", bank: { accountNumber: "12340000" } })).toMatchObject({
      returnToForm: true,
    });
    expect(runQaSimulationChecks({ method: "upi", upi: { upiId: "good@upi" }, upiSecondsLeft: 30 })).toBeNull();
    expect(runQaSimulationChecks({ method: "upi" })).toBeNull();
    expect(runQaSimulationChecks({ method: "bank" })).toBeNull();
    expect(runQaSimulationChecks()).toBeNull();
  });

  test("buildLocalMethodRecord handles null/missing nested fields safely", () => {
    expect(buildLocalMethodRecord({ method: "card", card: {} }).title).toBe("Card •••• ");
    expect(buildLocalMethodRecord({ method: "upi", upi: {} }).title).toBe("");
    expect(buildLocalMethodRecord({ method: "bank", bank: {} }).bankName).toBe("Bank");
  });

  test("fetchMethodsWithErrorPropagation and submitLiveVerification work with token", async () => {
    localStorage.setItem("techguild_token", "valid-tok");
    jest.spyOn(apiClient, "get").mockResolvedValueOnce({
      methods: [{ id: "u1", type: "upi", vpa: "me@upi", status: "active", is_primary: true }],
    });

    const fetched = await fetchMethodsWithErrorPropagation("individual", "/v1/payout-methods");
    expect(fetched.activeMethod.id).toBe("u1");

    jest.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: { id: "u2", type: "upi", status: "rejected", reason: "Unsupported VPA" },
    });
    const rejected = await submitLiveVerification({
      endpoint: "/v1/payout-methods",
      payload: {},
      methodInput: { method: "upi", upi: { upiId: "bad@upi" } },
      fallbackErrorMessage: "Failed",
    });
    expect(rejected.verified).toBe(false);
    expect(rejected.message).toBe("Unsupported VPA");
    expect(
      extractBackendErrorMessage({
        status: 503,
        data: "<!DOCTYPE html><html><head><title>Service Suspended</title></head><body>Suspended</body></html>",
      })
    ).toBe("Suspended");
  });
});

describe("razorpayPaymentsApi helpers", () => {
  test("RazorpayCheckoutError assigns default fields", () => {
    const err = new RazorpayCheckoutError({ description: "Card declined", code: "CARD_ERR" });
    expect(err.name).toBe("RazorpayCheckoutError");
    expect(err.message).toBe("Card declined");
    expect(err.code).toBe("CARD_ERR");
  });

  test("openRazorpayCheckout rejects when key or orderId is missing", async () => {
    await expect(openRazorpayCheckout({ keyId: "", orderId: "" })).rejects.toThrow(/Missing Razorpay/i);
  });

  test("buildSection12DocumentText renders customer and seller formats", () => {
    const customer = buildSection12DocumentText({ id: "TX-1", project: "App", total: "₹1,000" }, "customer");
    expect(customer).toContain("TECHGUILD Payment Receipt");
    expect(customer).toContain("TX-1");

    const seller = buildSection12DocumentText({ id: "TX-2", project: "API", receive: "₹900" }, "seller");
    expect(seller).toContain("TECHGUILD Seller Transaction Statement");
    expect(seller).toContain("TX-2");
  });
});

describe("notificationsApi helpers", () => {
  test("resolveNotificationUserType resolves roles including sub-roles and pathname fallback", () => {
    expect(resolveNotificationUserType({ role: "admin" })).toBe("admin");
    expect(resolveNotificationUserType({ role: "agency" })).toBe("agency");
    expect(resolveNotificationUserType({ role: "agency_admin" })).toBe("agency");
    expect(resolveNotificationUserType({ role: "client" })).toBe("client");
    expect(resolveNotificationUserType({ role: "client_admin" })).toBe("client");
    expect(resolveNotificationUserType({ role: "client_member" })).toBe("client");
    expect(resolveNotificationUserType({ role: "freelancer" })).toBe("individual");
    expect(resolveNotificationUserType({ pathname: "/client-dashboard" })).toBe("client");
    expect(resolveNotificationUserType({ pathname: "/admin/users" })).toBe("admin");
    expect(resolveNotificationUserType({ pathname: "/agency/team" })).toBe("agency");
    expect(resolveNotificationUserType({})).toBe("individual");
  });

  test("getNotificationSettingsPath and getTypeFiltersForRole return role-specific values", () => {
    expect(getNotificationSettingsPath("admin")).toBe("/admin/settings/notifications");
    expect(getNotificationSettingsPath("agency")).toBe("/agency/settings/notifications");
    expect(getNotificationSettingsPath("client")).toBe("/client-settings/notifications");
    expect(getNotificationSettingsPath("individual")).toBe("/settings/notifications");
    expect(getTypeFiltersForRole("admin").length).toBeGreaterThan(0);
  });
});
