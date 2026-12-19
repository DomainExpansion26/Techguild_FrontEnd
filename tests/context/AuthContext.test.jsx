import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { authApi } from "@/services/api";

jest.mock("@/services/api", () => ({
  authApi: {
    logout: jest.fn(() => Promise.resolve({ ok: true })),
  },
}));

function AuthProbe() {
  const { user, role, token, isAuthenticated, login, logout, updateUser, switchRole } = useAuth();
  return (
    <div>
      <span data-testid="auth">{String(isAuthenticated)}</span>
      <span data-testid="role">{role || "none"}</span>
      <span data-testid="token">{token || "none"}</span>
      <span data-testid="name">{user?.name || "none"}</span>
      <button
        onClick={() =>
          login(
            { name: "Riya", email: "riya@example.com", role: "freelancer" },
            "real-jwt",
            "freelancer",
            "refresh-1",
            3600
          )
        }
      >
        Login
      </button>
      <button onClick={() => updateUser({ name: "Riya Sharma" })}>Update</button>
      <button onClick={() => switchRole("client")}>SwitchToClient</button>
      <button onClick={() => logout()}>Logout</button>
    </div>
  );
}

describe("AuthContext", () => {
  test("throws when useAuth is used outside AuthProvider", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AuthProbe />)).toThrow(/useAuth must be used within an AuthProvider/);
    spy.mockRestore();
  });

  test("purges legacy demo user and mock-jwt-token on boot", () => {
    localStorage.setItem(
      "techguild_user",
      JSON.stringify({ name: "Arjun Mehta", email: "arjun@example.com", role: "individual" })
    );
    localStorage.setItem("techguild_token", "mock-jwt-token");
    localStorage.setItem("techguild_role", "individual");

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(screen.getByTestId("token")).toHaveTextContent("none");
    expect(screen.getByTestId("name")).toHaveTextContent("none");
    expect(localStorage.getItem("techguild_token")).toBeNull();
    expect(localStorage.getItem("techguild_user")).toBeNull();
  });

  test("login, updateUser, switchRole, and logout manage session and localStorage", async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth")).toHaveTextContent("false");

    await user.click(screen.getByText("Login"));
    expect(screen.getByTestId("auth")).toHaveTextContent("true");
    expect(screen.getByTestId("role")).toHaveTextContent("individual");
    expect(screen.getByTestId("token")).toHaveTextContent("real-jwt");
    expect(localStorage.getItem("techguild_refresh_token")).toBe("refresh-1");
    expect(localStorage.getItem("techguild_expires_at")).toBeTruthy();

    await user.click(screen.getByText("Update"));
    expect(screen.getByTestId("name")).toHaveTextContent("Riya Sharma");

    await user.click(screen.getByText("SwitchToClient"));
    expect(screen.getByTestId("role")).toHaveTextContent("client");

    await user.click(screen.getByText("Logout"));
    await waitFor(() => {
      expect(authApi.logout).toHaveBeenCalledWith("refresh-1");
      expect(screen.getByTestId("auth")).toHaveTextContent("false");
    });
    expect(localStorage.getItem("techguild_token")).toBeNull();
    expect(localStorage.getItem("techguild_refresh_token")).toBeNull();
  });

  test("clears local session on techguild:auth_expired event", () => {
    localStorage.setItem("techguild_token", "valid-jwt");
    localStorage.setItem("techguild_role", "client");
    localStorage.setItem("techguild_user", JSON.stringify({ name: "Bob", role: "client" }));
    window.history.pushState({}, "", "/login");

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId("auth")).toHaveTextContent("true");
    act(() => {
      window.dispatchEvent(new CustomEvent("techguild:auth_expired"));
    });
    expect(screen.getByTestId("auth")).toHaveTextContent("false");
    expect(localStorage.getItem("techguild_token")).toBeNull();
  });
});
