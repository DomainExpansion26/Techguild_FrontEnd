import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Payments from "@/flows/client/pages/Payments/Payments";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="pvm-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  razorpayPaymentsApi: {
    getBillingSettings: jest.fn(() => Promise.resolve({})),
    listClientPaymentMethods: jest.fn(() => Promise.resolve({ methods: [] })),
    getWallet: jest.fn(() => Promise.resolve({ balance: 0 })),
    listWalletTransactions: jest.fn(() => Promise.resolve({ transactions: [] })),
  },
  paymentMethodApi: {
    getCachedSettings: jest.fn(() => null),
    getSettings: jest.fn(() => Promise.resolve({ activeMethod: null, methods: [], billingHistory: [] })),
    getBillingHistory: jest.fn(() => Promise.resolve([])),
  },
  taskManagementApi: {
    getClientActiveQuests: jest.fn(() => Promise.resolve({ quests: [] })),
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

describe("Client Payments module", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test("Client Payments renders cleanly", async () => {
    renderModule(<Payments />, "client");
    await waitFor(() => {
      expect(screen.getByTestId("pvm-layout")).toBeInTheDocument();
    });
  });
});
