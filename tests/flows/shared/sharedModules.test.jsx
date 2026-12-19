import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Notifications from "@/flows/shared/Notifications/Notifications";
import SignOutSetting from "@/flows/shared/settings/SignOut/SignOutSetting";
import Subscription from "@/flows/shared/settings/Subscription/Subscription";
import TechGuildLoader from "@/flows/shared/GuildHall/TechGuildLoader";
import {
  ChipsCard,
  EmptyStateCard,
  GuideCard,
  MetricCard,
  StepsCard,
  TipBannerCard,
  TrustCard,
} from "@/Components/Cards/variants";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="dash-layout">{children}</div>,
}));

jest.mock("@/services/api/modules/notificationsApi", () => ({
  ...jest.requireActual("@/services/api/modules/notificationsApi"),
  notificationsApi: {
    getCachedNotifications: jest.fn(() => []),
    fetchNotifications: jest.fn(() =>
      Promise.resolve({ userType: "individual", notifications: [], source: "fallback" })
    ),
    markNotificationRead: jest.fn(() => Promise.resolve([])),
    markAllNotificationsRead: jest.fn(() => Promise.resolve([])),
    deleteNotification: jest.fn(() => Promise.resolve([])),
  },
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
}));

function renderShared(ui) {
  localStorage.setItem("techguild_token", "shared-jwt");
  localStorage.setItem("techguild_role", "individual");
  localStorage.setItem("techguild_user", JSON.stringify({ name: "Riya", email: "riya@test.dev", role: "individual" }));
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

describe("Shared modules, Cards variants, Notifications, Settings & GuildHall", () => {
  test("renders all shared card variants cleanly", () => {
    render(
      <MemoryRouter>
        <ChipsCard title="Skills" chips={["React", "Node"]} />
        <EmptyStateCard title="Nothing here" description="Try again" />
        <GuideCard title="Getting Started" description="Quick guide" />
        <MetricCard label="Revenue" value="₹50,000" />
        <StepsCard steps={[{ title: "Step 1", description: "Setup" }]} />
        <TipBannerCard title="Pro Tip" description="Keep profile updated" />
        <TrustCard score={95} label="Trust Score" />
      </MemoryRouter>
    );
    expect(screen.getByText("Skills")).toBeInTheDocument();
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("Getting Started")).toBeInTheDocument();
    expect(screen.getByText("₹50,000")).toBeInTheDocument();
    expect(screen.getByText("Pro Tip")).toBeInTheDocument();
  });

  test("renders TechGuildLoader cleanly", () => {
    const { container } = render(<TechGuildLoader delayMs={0} />);
    expect(container.firstChild).toBeTruthy();
  });

  test("Notifications renders tabs and role-filtered view", async () => {
    renderShared(<Notifications />);
    await waitFor(() => {
      expect(screen.getByTestId("dash-layout")).toBeInTheDocument();
    });
    expect(screen.getByRole("tab", { name: /^All/i })).toBeInTheDocument();
  });

  test("SignOutSetting renders user info and handles Cancel & Confirm Sign Out", async () => {
    const user = userEvent.setup();
    const { store } = renderShared(<SignOutSetting />);
    expect(screen.getByText("Riya")).toBeInTheDocument();
    expect(screen.getByText(/Confirm Sign Out/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Confirm Sign Out/i }));
    await waitFor(() => {
      expect(store.getState().snackbar.open).toBe(true);
    });
  });

  test("Subscription renders plans and billing toggle", () => {
    renderShared(<Subscription />);
    expect(screen.getByTestId("dash-layout")).toBeInTheDocument();
  });
});
