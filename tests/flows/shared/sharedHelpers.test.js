import {
  PARTY_STATUS,
  getPartyStatus,
  setPartyStatus,
} from "@/flows/shared/party/partyStatus";
import {
  requestPlanUpgrade,
  requestAddonToggle,
} from "@/flows/shared/settings/Subscription/subscriptionService";

describe("partyStatus", () => {
  test("defaults to none and persists updates", () => {
    expect(getPartyStatus()).toBe(PARTY_STATUS.NONE);
    setPartyStatus(PARTY_STATUS.APPLIED);
    expect(getPartyStatus()).toBe(PARTY_STATUS.APPLIED);
    setPartyStatus(PARTY_STATUS.MEMBER);
    expect(getPartyStatus()).toBe(PARTY_STATUS.MEMBER);
  });

  test("handles localStorage failures gracefully", () => {
    const getSpy = jest
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    const setSpy = jest
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("quota");
      });

    expect(getPartyStatus()).toBe(PARTY_STATUS.NONE);
    expect(() => setPartyStatus(PARTY_STATUS.MEMBER)).not.toThrow();

    getSpy.mockRestore();
    setSpy.mockRestore();
  });
});

describe("subscriptionService", () => {
  test("requestPlanUpgrade returns preview payload marked not integrated", async () => {
    const res = await requestPlanUpgrade({
      planId: "pro",
      billingCycle: "monthly",
      selectedAddonIds: ["addon-1"],
    });
    expect(res.integrated).toBe(false);
    expect(res.planId).toBe("pro");
    expect(res.billingCycle).toBe("monthly");
    expect(res.selectedAddonIds).toEqual(["addon-1"]);
    expect(res.message).toMatch(/not yet connected/i);
  });

  test("requestAddonToggle returns selection payload marked not integrated", async () => {
    const res = await requestAddonToggle({
      addonId: "priority-support",
      added: true,
      billingCycle: "annual",
    });
    expect(res).toEqual({
      integrated: false,
      addonId: "priority-support",
      added: true,
      billingCycle: "annual",
    });
  });
});
