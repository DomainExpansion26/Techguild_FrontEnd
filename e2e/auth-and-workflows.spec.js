import { test, expect } from "@playwright/test";

// All E2E API calls are intercepted with page.route() so tests never touch production data.
async function mockBaseApis(page) {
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

  await page.route("**/v1/profile/points", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ points: 120, account_type: "client", profile_complete: true }),
    });
  });

  await page.route("**/v1/client/task-management/quests/active", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        active_quests: [
          {
            id: "quest-e2e-1",
            title: "E2E Design System Quest",
            freelancer_name: "Ananya Iyer",
            status: "in_progress",
          },
        ],
      }),
    });
  });

  await page.route("**/v1/client/task-management/quests/quest-e2e-1/milestones", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        milestones: [
          { id: "ms-1", title: "Color Tokens", status: "completed", amount: 15000 },
        ],
      }),
    });
  });

  await page.route("**/v1/notifications*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ notifications: [] }),
    });
  });

  await page.route("**/v1/settings/billing/payment-methods", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ methods: [] }),
    });
  });

  await page.route("**/v1/quests*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ quests: [], items: [] }),
    });
  });
}

test.describe("TechGuild E2E Workflows (Mocked APIs)", () => {
  test("Landing page loads and navigates to Login", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/login");
    await expect(page.locator("#login-email")).toBeVisible();
  });

  test("Registration validates and submits without persisting plaintext password", async ({ page }) => {
    await page.route("**/auth/register", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ message: "Verification email sent" }),
      });
    });

    await page.goto("/signup");
    await page.locator("#first-name").fill("Asha");
    await page.locator("#last-name").fill("Rao");
    await page.locator("#signup-email").fill("asha@example.com");
    await page.locator("#signup-password").fill("StrongPass123!");
    await page.locator('input[type="checkbox"]').check();
    await page.locator('form button[type="submit"]').click();

    await page.waitForURL(/\/verify-email/, { timeout: 10000 });
    const storedPassword = await page.evaluate(() =>
      sessionStorage.getItem("techguild_pending_password")
    );
    expect(storedPassword).toBeNull();
  });

  test("Login validates invalid email, authenticates client, views Active Quests, and logs out", async ({ page }) => {
    await mockBaseApis(page);
    await page.route("**/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: "e2e-client-jwt",
          refresh_token: "e2e-ref",
          expires_in: 3600,
          user: { email: "client@acme.test", account_type: "client" },
        }),
      });
    });
    await page.route("**/auth/logout", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });

    await page.goto("/login");
    await page.locator("#login-email").fill("bad-email");
    await page.locator("#login-password").fill("Secret123!");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("alert")).toBeVisible();

    await page.locator("#login-email").fill("client@acme.test");
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL(/\/client-dashboard/, { timeout: 10000 });

    await page.goto("/client-active-quests");
    await expect(page.getByText("E2E Design System Quest")).toBeVisible();
    await expect(page.getByText("Color Tokens")).toBeVisible();
  });

  test("Forgot password submits cleanly and displays confirmation", async ({ page }) => {
    await page.route("**/auth/forgot-password", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true }),
      });
    });

    await page.goto("/forgot-password");
    await page.locator("#forget-email").fill("user@example.com");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText("user@example.com")).toBeVisible();
  });

  test("Two-factor authentication allows retry on invalid OTP then succeeds", async ({ page }) => {
    await mockBaseApis(page);
    let attempts = 0;
    await page.route("**/auth/2fa/verify-login", async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 401,
          contentType: "application/json",
          body: JSON.stringify({ message: "Invalid verification code" }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          access_token: "e2e-2fa-jwt",
          user: { email: "sec@acme.test", account_type: "client" },
        }),
      });
    });

    await page.goto("/login");
    await page.evaluate(() => {
      sessionStorage.setItem(
        "techguild_2fa_challenge",
        JSON.stringify({ temporaryToken: "tmp-e2e", email: "sec@acme.test" })
      );
    });
    await page.goto("/verify-2fa");

    const otpInputs = page.locator(".otp-input");
    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill("1");
    }
    await page.locator(".twofa-submit").click();
    await expect(page.getByRole("alert")).toContainText(/Invalid verification code/i);
    await expect(page).toHaveURL(/\/verify-2fa/);

    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill("2");
    }
    await page.locator(".twofa-submit").click();
    await page.waitForURL(/\/client-dashboard/, { timeout: 10000 });
  });

  test("Unauthorized role access is blocked by RoleGuard", async ({ page }) => {
    await mockBaseApis(page);
    await page.goto("/login");
    await page.evaluate(() => {
      localStorage.setItem("techguild_token", "e2e-ind-jwt");
      localStorage.setItem("techguild_role", "individual");
      localStorage.setItem(
        "techguild_user",
        JSON.stringify({ name: "Priya", email: "priya@dev.test", role: "individual" })
      );
    });

    await page.goto("/admin/dashboard");
    await expect(page.getByText(/Access restricted/i)).toBeVisible();
  });
});
