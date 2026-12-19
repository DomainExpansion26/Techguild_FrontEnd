import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import { authApi, oauthApi, twoFaApi, profileApi } from "@/services/api";
import Login from "@/flows/auth/pages/Login/Login";
import SignUp from "@/flows/auth/pages/Register/SignUp";
import ForgetPass from "@/flows/auth/pages/ForgotPassword/Forgetpass";
import ResetPass from "@/flows/auth/pages/ResetPassword/Resetpass";
import TwoFactor from "@/flows/auth/pages/TwoFactor/TwoFactor";
import OAuthCallback from "@/flows/auth/pages/OAuthCallback/OAuthCallback";

jest.mock("@/services/api", () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    logout: jest.fn(() => Promise.resolve({})),
  },
  oauthApi: {
    redirectToGoogle: jest.fn(),
    redirectToGithub: jest.fn(),
    handleGoogleCallback: jest.fn(),
    handleGithubCallback: jest.fn(),
  },
  twoFaApi: {
    verifyLogin: jest.fn(),
    verifyRecoveryCode: jest.fn(),
  },
  profileApi: {
    getPoints: jest.fn(),
    getProfile: jest.fn(),
  },
}));

jest.mock("@/app/prefetch", () => ({
  prefetchOnPublicPage: jest.fn(),
  prefetchPostLogin: jest.fn(),
}));

function renderWithProviders(ui, { initialEntries = ["/"] } = {}) {
  const testStore = configureStore({ reducer: { snackbar: snackbarReducer } });
  return {
    store: testStore,
    ...render(
      <Provider store={testStore}>
        <AuthProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </AuthProvider>
      </Provider>
    ),
  };
}

describe("Auth flow pages", () => {
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  test("Login validates email/password, toggles password visibility, and navigates by role", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/client-dashboard" element={<div>Client Dashboard View</div>} />
      </Routes>,
      { initialEntries: ["/login"] }
    );

    const emailInput = screen.getByLabelText(/Email/i);
    const passwordInput = screen.getByLabelText(/^Password/i);
    const submitBtn = document.querySelector('form button[type="submit"]');

    // Invalid email
    await user.type(emailInput, "not-an-email");
    await user.type(passwordInput, "Secret123!");
    await user.click(submitBtn);
    expect(await screen.findByRole("alert")).toHaveTextContent(/valid email/i);
    expect(authApi.login).not.toHaveBeenCalled();

    // Password toggle
    await user.click(screen.getByRole("button", { name: /Show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    // Valid login -> client dashboard
    await user.clear(emailInput);
    await user.type(emailInput, "client@acme.com");
    authApi.login.mockResolvedValueOnce({
      access_token: "jwt-client-1",
      refresh_token: "ref-1",
      user: { email: "client@acme.com", account_type: "client" },
    });

    await user.click(submitBtn);
    expect(await screen.findByText("Client Dashboard View")).toBeInTheDocument();
  });

  test("Login handles 2FA challenge redirect and invalid credentials error", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/verify-2fa" element={<div>TwoFA Screen</div>} />
      </Routes>,
      { initialEntries: ["/login"] }
    );

    await user.type(screen.getByLabelText(/Email/i), "sec@acme.com");
    await user.type(screen.getByLabelText(/^Password/i), "wrongpass");
    const submitBtn = document.querySelector('form button[type="submit"]');

    authApi.login.mockRejectedValueOnce({ status: 401, message: "Bad creds" });
    await user.click(submitBtn);
    expect(await screen.findByRole("alert")).toHaveTextContent("Bad creds");

    authApi.login.mockResolvedValueOnce({ requires_2fa: true, temporary_token: "tmp-2fa" });
    await user.click(submitBtn);
    expect(await screen.findByText("TwoFA Screen")).toBeInTheDocument();
    expect(sessionStorage.getItem("techguild_2fa_challenge")).toContain("tmp-2fa");
  });

  test("Login strips raw HTML tags and displays the backend error text when server returns HTML", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>,
      { initialEntries: ["/login"] }
    );

    await user.type(screen.getByLabelText(/Email/i), "client@gmail.com");
    await user.type(screen.getByLabelText(/^Password/i), "Secret123!");
    authApi.login.mockRejectedValueOnce({
      status: 503,
      message:
        '<!DOCTYPE html> <html lang="en"> <head> <meta charset="UTF-8"> <title>Service Suspended</title> </head> <body> This service has been suspended by its owner. </body> </html>',
    });

    await user.click(document.querySelector('form button[type="submit"]'));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This service has been suspended by its owner.");
    expect(alert.textContent).not.toMatch(/DOCTYPE|<html>|<body>/i);
    expect(alert.textContent).not.toMatch(/Signed up with Google/i);
  });

  test("SignUp validates required fields, password length, and terms before calling register API", async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/signup" element={<SignUp />} />
      </Routes>,
      { initialEntries: ["/signup"] }
    );

    const submitBtn = document.querySelector('form button[type="submit"]');
    await user.click(submitBtn);
    expect(store.getState().snackbar.type).toBe("error");
    expect(authApi.register).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText(/First/i), "Asha");
    await user.type(screen.getByPlaceholderText(/Last/i), "Rao");
    await user.type(screen.getByPlaceholderText(/email/i), "asha@example.com");
    await user.type(screen.getByPlaceholderText(/password/i), "short");
    await user.click(submitBtn);
    expect(store.getState().snackbar.type).toBe("warning");
    expect(authApi.register).not.toHaveBeenCalled();

    await user.clear(screen.getByPlaceholderText(/password/i));
    await user.type(screen.getByPlaceholderText(/password/i), "ValidPass123!");
    await user.click(submitBtn);
    expect(store.getState().snackbar.type).toBe("warning");
    expect(authApi.register).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox"));
    authApi.register.mockResolvedValueOnce({ message: "Account created" });
    await user.click(submitBtn);
    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        first_name: "Asha",
        last_name: "Rao",
        email: "asha@example.com",
        password: "ValidPass123!",
      });
    });
    expect(sessionStorage.getItem("techguild_pending_password")).toBeNull();
  });

  test("ForgetPass validates email and transitions to success state on submit", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ForgetPass />, { initialEntries: ["/forgot-password"] });

    await user.click(screen.getByRole("button", { name: /Send|Reset|Submit/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Email/i), "user@example.com");
    authApi.forgotPassword.mockResolvedValueOnce({ ok: true });
    await user.click(screen.getByRole("button", { name: /Send|Reset|Submit/i }));

    expect(await screen.findByText("user@example.com")).toBeInTheDocument();
  });

  test("ResetPass shows error without token and validates password match with token", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(
      <Routes>
        <Route path="/reset-password" element={<ResetPass />} />
      </Routes>,
      { initialEntries: ["/reset-password"] }
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Reset Password/i })).toBeDisabled();
    unmount();

    renderWithProviders(
      <Routes>
        <Route path="/reset-password/:token" element={<ResetPass />} />
      </Routes>,
      { initialEntries: ["/reset-password/valid-tok"] }
    );

    const newPw = document.getElementById("new-password");
    const confirmPw = document.getElementById("confirm-password");
    const submitBtn = screen.getByRole("button", { name: /Reset Password/i });

    await user.type(newPw, "12345678");
    await user.type(confirmPw, "87654321");
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/match/i);

    await user.clear(confirmPw);
    await user.type(confirmPw, "12345678");
    authApi.resetPassword.mockResolvedValueOnce({ ok: true });
    await user.click(submitBtn);
    await waitFor(() => {
      expect(authApi.resetPassword).toHaveBeenCalledWith({
        token: "valid-tok",
        new_password: "12345678",
      });
    });
  });

  test("TwoFactor redirects without challenge and verifies authenticator OTP with challenge", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(
      <Routes>
        <Route path="/verify-2fa" element={<TwoFactor />} />
        <Route path="/login" element={<div>Redirected Login</div>} />
      </Routes>,
      { initialEntries: ["/verify-2fa"] }
    );
    expect(await screen.findByText("Redirected Login")).toBeInTheDocument();
    unmount();

    sessionStorage.setItem(
      "techguild_2fa_challenge",
      JSON.stringify({ temporaryToken: "tmp-123", email: "me@example.com" })
    );
    twoFaApi.verifyLogin.mockResolvedValueOnce({
      access_token: "jwt-after-2fa",
      user: { email: "me@example.com", account_type: "freelancer" },
    });

    renderWithProviders(
      <Routes>
        <Route path="/verify-2fa" element={<TwoFactor />} />
        <Route path="/dashboard" element={<div>Freelancer Dashboard</div>} />
      </Routes>,
      { initialEntries: ["/verify-2fa"] }
    );

    const inputs = screen.getAllByRole("textbox");
    for (let i = 0; i < 6; i += 1) {
      await user.type(inputs[i], String(i + 1));
    }
    await user.click(screen.getByRole("button", { name: /Verify/i }));
    expect(await screen.findByText("Freelancer Dashboard")).toBeInTheDocument();
    expect(twoFaApi.verifyLogin).toHaveBeenCalledWith({
      temporary_token: "tmp-123",
      code: "123456",
    });
  });

  test("TwoFactor keeps challenge and allows retry on invalid OTP code", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(
      "techguild_2fa_challenge",
      JSON.stringify({ temporaryToken: "tmp-retry", email: "me@example.com" })
    );
    twoFaApi.verifyLogin.mockRejectedValueOnce({ status: 401, message: "Invalid verification code" });

    renderWithProviders(
      <Routes>
        <Route path="/verify-2fa" element={<TwoFactor />} />
        <Route path="/login" element={<div>Redirected Login</div>} />
      </Routes>,
      { initialEntries: ["/verify-2fa"] }
    );

    const inputs = screen.getAllByRole("textbox");
    for (let i = 0; i < 6; i += 1) {
      await user.type(inputs[i], "1");
    }
    await user.click(screen.getByRole("button", { name: /Verify/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Invalid verification code/i);
    expect(screen.queryByText("Redirected Login")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("techguild_2fa_challenge")).toContain("tmp-retry");
  });

  test("TwoFactor clears challenge and redirects on expired challenge token", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(
      "techguild_2fa_challenge",
      JSON.stringify({ temporaryToken: "tmp-old", email: "me@example.com" })
    );
    twoFaApi.verifyLogin.mockRejectedValueOnce({ status: 401, message: "Temporary token expired" });

    renderWithProviders(
      <Routes>
        <Route path="/verify-2fa" element={<TwoFactor />} />
        <Route path="/login" element={<div>Redirected Login</div>} />
      </Routes>,
      { initialEntries: ["/verify-2fa"] }
    );

    const inputs = screen.getAllByRole("textbox");
    for (let i = 0; i < 6; i += 1) {
      await user.type(inputs[i], "2");
    }
    await user.click(screen.getByRole("button", { name: /Verify/i }));

    expect(await screen.findByText("Redirected Login")).toBeInTheDocument();
    expect(sessionStorage.getItem("techguild_2fa_challenge")).toBeNull();
  });

  test("OAuthCallback handles direct token errors without crashing or using fake fallback email", async () => {
    profileApi.getPoints.mockResolvedValueOnce({});
    profileApi.getProfile.mockResolvedValueOnce({});

    renderWithProviders(
      <Routes>
        <Route path="/oauth/google/callback" element={<OAuthCallback />} />
        <Route path="/account-type" element={<div>Account Type Selection</div>} />
      </Routes>,
      { initialEntries: ["/oauth/google/callback?token=bare-token"] }
    );

    expect(await screen.findByText("Account Type Selection")).toBeInTheDocument();
    const savedUser = JSON.parse(localStorage.getItem("techguild_user") || "{}");
    expect(savedUser.email).toBe("");
    expect(savedUser.email).not.toBe("oauth.user@example.com");
  });

  test("OAuthCallback exchanges code, resolves role, and navigates to dashboard", async () => {
    oauthApi.handleGoogleCallback.mockResolvedValueOnce({
      access_token: "oauth-jwt",
      user: { name: "Neha", email: "neha@example.com", account_type: "individual" },
    });
    profileApi.getPoints.mockResolvedValueOnce({});

    renderWithProviders(
      <Routes>
        <Route path="/oauth/google/callback" element={<OAuthCallback />} />
        <Route path="/dashboard" element={<div>OAuth Landed Dashboard</div>} />
      </Routes>,
      { initialEntries: ["/oauth/google/callback?code=abc&state=xyz"] }
    );

    expect(await screen.findByText("OAuth Landed Dashboard")).toBeInTheDocument();
    expect(oauthApi.handleGoogleCallback).toHaveBeenCalledWith("abc", "xyz");
  });
});
