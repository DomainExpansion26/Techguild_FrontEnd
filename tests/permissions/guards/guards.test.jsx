import React from "react";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import snackbarReducer from "@/store/slices/snackbarSlice";
import AuthGuard from "@/permissions/guards/AuthGuard";
import GuestGuard from "@/permissions/guards/GuestGuard";
import RoleGuard from "@/permissions/guards/RoleGuard";
import PermissionGuard from "@/permissions/guards/PermissionGuard";
import { PERMISSIONS } from "@/permissions/permissions";
import { useAuth } from "@/context/AuthContext";

jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

function wrap(ui, initialEntries = ["/"]) {
  const testStore = configureStore({ reducer: { snackbar: snackbarReducer } });
  return (
    <Provider store={testStore}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </Provider>
  );
}

describe("Route and permission guards", () => {
  test("AuthGuard redirects unauthenticated users to /login and renders loading/protected states", () => {
    useAuth.mockReturnValue({ isAuthenticated: false, isLoading: true });
    const { rerender } = render(
      wrap(
        <Routes>
          <Route element={<AuthGuard />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>,
        ["/dashboard"]
      )
    );
    expect(screen.getByText(/Verifying authentication/i)).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();

    useAuth.mockReturnValue({ isAuthenticated: false, isLoading: false });
    rerender(
      wrap(
        <Routes>
          <Route element={<AuthGuard />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>,
        ["/dashboard"]
      )
    );
    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  test("AuthGuard renders protected route when authenticated", () => {
    useAuth.mockReturnValue({ isAuthenticated: true, isLoading: false });
    render(
      wrap(
        <Routes>
          <Route element={<AuthGuard />}>
            <Route path="/dashboard" element={<div>Secret Dashboard</div>} />
          </Route>
        </Routes>,
        ["/dashboard"]
      )
    );
    expect(screen.getByText("Secret Dashboard")).toBeInTheDocument();
  });

  test("GuestGuard redirects authenticated users to their role dashboard", () => {
    useAuth.mockReturnValue({ isAuthenticated: true, role: "client", isLoading: false });
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route element={<GuestGuard />}>
            <Route path="/login" element={<div>Login Form</div>} />
          </Route>
          <Route path="/client-dashboard" element={<div>Client Home</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText("Client Home")).toBeInTheDocument();
  });

  test("GuestGuard renders children for unauthenticated guests and null when loading", () => {
    useAuth.mockReturnValue({ isAuthenticated: false, role: null, isLoading: true });
    const { container, rerender } = render(
      <MemoryRouter>
        <GuestGuard>
          <div>Guest Content</div>
        </GuestGuard>
      </MemoryRouter>
    );
    expect(container.innerHTML).toBe("");

    useAuth.mockReturnValue({ isAuthenticated: false, role: null, isLoading: false });
    rerender(
      <MemoryRouter>
        <GuestGuard>
          <div>Guest Content</div>
        </GuestGuard>
      </MemoryRouter>
    );
    expect(screen.getByText("Guest Content")).toBeInTheDocument();
  });

  test("RoleGuard allows matching/alias roles and blocks unauthorized roles", () => {
    useAuth.mockReturnValue({ role: "freelancer", isLoading: false });
    const { rerender } = render(
      wrap(
        <RoleGuard allowedRoles={["individual"]}>
          <div>Freelancer Zone</div>
        </RoleGuard>
      )
    );
    expect(screen.getByText("Freelancer Zone")).toBeInTheDocument();

    useAuth.mockReturnValue({ role: "client", isLoading: false });
    rerender(
      wrap(
        <RoleGuard allowedRoles={["admin"]}>
          <div>Admin Zone</div>
        </RoleGuard>
      )
    );
    expect(screen.queryByText("Admin Zone")).not.toBeInTheDocument();
    expect(screen.getByText(/Access restricted/i)).toBeInTheDocument();
  });

  test("PermissionGuard enforces single permission, array, and custom fallback", () => {
    useAuth.mockReturnValue({ role: "individual", user: {} });
    const { rerender } = render(
      wrap(
        <PermissionGuard permission={PERMISSIONS.QUEST_CREATE}>
          <div>Create Quest Button</div>
        </PermissionGuard>
      )
    );
    expect(screen.queryByText("Create Quest Button")).not.toBeInTheDocument();
    expect(screen.getByText(/do not have the required permissions/i)).toBeInTheDocument();

    rerender(
      wrap(
        <PermissionGuard permission={PERMISSIONS.QUEST_CREATE} fallback={<div>No Access</div>}>
          <div>Create Quest Button</div>
        </PermissionGuard>
      )
    );
    expect(screen.getByText("No Access")).toBeInTheDocument();

    rerender(
      wrap(
        <PermissionGuard requiredPermissions={[PERMISSIONS.QUEST_VIEW, PERMISSIONS.QUEST_APPLY]}>
          <div>Apply Now</div>
        </PermissionGuard>
      )
    );
    expect(screen.getByText("Apply Now")).toBeInTheDocument();
  });
});
