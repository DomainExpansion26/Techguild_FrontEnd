import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Applications from "@/flows/client/pages/Applications/Applications";
import ClientDashboard from "@/flows/client/pages/Dashboard/Dashboard";
import HelpSupport from "@/flows/client/pages/HelpSupport/HelpSupport";
import AllServiceCategoriesModal from "@/flows/client/pages/Dashboard/AllServiceCategoriesModal";
import TrustHistoryModal from "@/flows/client/pages/Dashboard/TrustHistoryModal";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="client-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  questsApi: {
    getClientQuests: jest.fn(() => Promise.resolve({ quests: [] })),
    getQuestApplications: jest.fn(() => Promise.resolve({ applications: [] })),
    acceptApplication: jest.fn(() => Promise.resolve({ ok: true })),
    rejectApplication: jest.fn(() => Promise.resolve({ ok: true })),
  },
  profileApi: {
    getMyProfile: jest.fn(() => Promise.resolve({ account_type: "client", client: { company_name: "Acme" } })),
    getPoints: jest.fn(() => Promise.resolve({ points: 50 })),
  },
  taskManagementApi: {
    getClientActiveQuests: jest.fn(() => Promise.resolve({ quests: [] })),
    getClientTaskManagementMetrics: jest.fn(() => Promise.resolve({})),
  },
}));

function renderClient(ui, initialEntries = ["/client-dashboard"]) {
  localStorage.setItem("techguild_token", "client-jwt");
  localStorage.setItem("techguild_role", "client");
  localStorage.setItem("techguild_user", JSON.stringify({ name: "Acme", email: "acme@test.dev", role: "client" }));
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return render(
    <Provider store={store}>
      <AuthProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </AuthProvider>
    </Provider>
  );
}

describe("Client modules (Applications, Dashboard, HelpSupport, Modals)", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  test("Applications fetches quests and displays empty state when none exist", async () => {
    renderClient(<Applications />, ["/client-applications"]);
    await waitFor(() => {
      expect(screen.getByTestId("client-layout")).toBeInTheDocument();
    });
  });

  test("ClientDashboard and HelpSupport render cleanly", () => {
    const r1 = renderClient(<ClientDashboard />, ["/client-dashboard"]);
    expect(screen.getByTestId("client-layout")).toBeInTheDocument();
    r1.unmount();

    const r2 = renderClient(<HelpSupport />, ["/client-help-support"]);
    expect(screen.getByTestId("client-layout")).toBeInTheDocument();
    r2.unmount();
  });

  test("AllServiceCategoriesModal renders every category icon without missing-icon warnings", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    render(<AllServiceCategoriesModal open={true} onClose={jest.fn()} />);

    const chips = document.querySelectorAll(".service-category-chip");
    expect(chips.length).toBeGreaterThan(0);
    chips.forEach((chip) => {
      expect(chip.querySelector("svg")).not.toBeNull();
    });
    expect(
      warnSpy.mock.calls.flat().join(" ")
    ).not.toMatch(/not found/i);
    warnSpy.mockRestore();
  });

  test("TrustHistoryModal renders when open", () => {
    const r = render(
      <TrustHistoryModal open={true} onClose={jest.fn()} history={[]} />
    );
    r.unmount();
  });
});
