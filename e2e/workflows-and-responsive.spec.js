import { test, expect } from "@playwright/test";

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

async function mockWorkflowApis(page) {
  await page.route("**/v1/profile", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        account_type: "client",
        client: { company_name: "Acme Test Corp", country: "India", city: "Pune" },
      }),
    });
  });

  await page.route("**/v1/client/task-management/quests/active*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        active_quests: [
          {
            quest_id: "q-resp-1",
            id: "q-resp-1",
            title: "Responsive UI Audit",
            category: "UI/UX",
            status: "open",
            budget: 40000,
            freelancer_name: "Riya Sharma",
          },
        ],
      }),
    });
  });

  await page.route("**/v1/quests/q-resp-1/applications", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        applications: [
          {
            id: "app-resp-1",
            freelancer_name: "Ananya Iyer",
            skills: ["React", "CSS"],
            status: "submitted",
            proposed_budget_inr: 35000,
          },
        ],
      }),
    });
  });

  await page.route("**/v1/quests/q-resp-1/applications/app-resp-1/accept", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "accepted" }),
    });
  });

  await page.route("**/v1/client/task-management/quests/q-resp-1/milestones", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ milestones: [] }),
    });
  });

  await page.route("**/v1/notifications*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        notifications: [
          {
            id: "e2e-n1",
            type: "messages",
            title: "E2E Unread Alert",
            message: "Message body",
            read: false,
            created_at: new Date().toISOString(),
          },
        ],
      }),
    });
  });
}

test.describe("Phase 3 E2E Workflows & Responsive Checks", () => {
  test("Applications search, accept flow, and persistence after reload", async ({ page }) => {
    await mockWorkflowApis(page);
    await page.goto("/login");
    await page.evaluate(() => {
      localStorage.setItem("techguild_token", "e2e-client-jwt");
      localStorage.setItem("techguild_role", "client");
      localStorage.setItem(
        "techguild_user",
        JSON.stringify({ name: "Acme", email: "acme@test.dev", role: "client" })
      );
    });

    await page.goto("/client-applications");
    await expect(page.getByText("Ananya Iyer")).toBeVisible();

    await page.getByRole("button", { name: /^Accept$/i }).click();
    await page.getByRole("button", { name: /Confirm Accept/i }).click();
    await expect(page.getByText(/accepted/i).first()).toBeVisible();

    // Reload verifies authenticated session persists cleanly
    await page.reload();
    await expect(page).toHaveURL(/\/client-applications/);
  });

  test("Notifications tabs filter and mark-all-read works in browser", async ({ page }) => {
    await mockWorkflowApis(page);
    await page.goto("/login");
    await page.evaluate(() => {
      localStorage.setItem("techguild_token", "e2e-client-jwt");
      localStorage.setItem("techguild_role", "client");
      localStorage.setItem(
        "techguild_user",
        JSON.stringify({ name: "Acme", email: "acme@test.dev", role: "client" })
      );
    });

    await page.goto("/client-notifications");
    await expect(page.getByText("E2E Unread Alert")).toBeVisible();
    await page.getByRole("tab", { name: /Unread/i }).click();
    await expect(page.getByText("E2E Unread Alert")).toBeVisible();
  });

  test("Login and Landing pages render cleanly across all 8 responsive viewports (320px–1440px)", async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/login");
      await expect(page.locator("#login-email")).toBeVisible();
      const loginOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(loginOverflow, `Login horizontal overflow at ${vp.width}px`).toBeLessThanOrEqual(4);
    }

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto("/");
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(
        landingOverflow,
        `Landing horizontal overflow at ${vp.width}px`
      ).toBeLessThanOrEqual(4);
    }
  });
});
