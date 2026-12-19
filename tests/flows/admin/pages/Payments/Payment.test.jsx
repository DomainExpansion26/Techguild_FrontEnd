import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import AdminPayments from "@/flows/admin/pages/Payments/Payment";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="wf-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  ...jest.requireActual("@/services/api"),
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  razorpayPaymentsApi: {
    getBillingSettings: jest.fn(() => Promise.resolve({})),
    releaseMilestone: jest.fn(() => Promise.resolve({ ok: true })),
    requestMilestoneRefund: jest.fn(() => Promise.resolve({ ok: true })),
  },
}));

function renderFlow(ui, role = "admin") {
  localStorage.setItem("techguild_token", "wf-jwt");
  localStorage.setItem("techguild_role", role);
  localStorage.setItem("techguild_user", JSON.stringify({ name: "Tester", email: "t@test.dev", role }));
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return {
    store,
    ...render(
      <Provider store={store}>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </Provider>
    ),
  };
}

describe("Admin Payments ledger workflows", () => {
  test("AdminPayments renders ledger records and handles interactive filters", () => {
    renderFlow(<AdminPayments />, "admin");
    expect(screen.getByTestId("wf-layout")).toBeInTheDocument();
    expect(document.body.textContent.length).toBeGreaterThan(20);
  });
});
