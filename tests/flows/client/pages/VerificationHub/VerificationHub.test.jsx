import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import VerificationHub from "@/flows/client/pages/VerificationHub/VerificationHub";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="pvm-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  verificationApi: {
    getStatus: jest.fn(() => Promise.resolve({ status: "not_started" })),
    getIdentityStatus: jest.fn(() => Promise.resolve({ status: "not_started" })),
  },
  profileApi: {
    getMyProfile: jest.fn(() => Promise.resolve({ account_type: "client", client: {} })),
  },
}));

function renderModule(ui, role = "client") {
  localStorage.setItem("techguild_token", "pvm-jwt");
  localStorage.setItem("techguild_role", role);
  localStorage.setItem("techguild_user", JSON.stringify({ id: "u1", name: "Tester", email: "t@test.dev", role }));
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return render(
    <Provider store={store}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </Provider>
  );
}

describe("Client VerificationHub module", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test("Client VerificationHub renders cleanly", async () => {
    renderModule(<VerificationHub />, "client");
    await waitFor(() => {
      expect(screen.getByTestId("pvm-layout")).toBeInTheDocument();
    });
  });
});
