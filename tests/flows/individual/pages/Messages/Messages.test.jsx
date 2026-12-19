import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Messages from "@/flows/individual/pages/Messages/Messages";

jest.mock("centrifuge", () => ({
  Centrifuge: jest.fn().mockImplementation(() => ({
    on: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    newSubscription: jest.fn(() => ({
      on: jest.fn(),
      subscribe: jest.fn(),
      unsubscribe: jest.fn(),
    })),
    removeSubscription: jest.fn(),
  })),
}));

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="pvm-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  taskManagementApi: {
    getMyWork: jest.fn(() => Promise.resolve({ quests: [] })),
  },
  communicationApi: {
    getChannels: jest.fn(() => Promise.resolve({ channels: [] })),
    getCentrifugoToken: jest.fn(() => Promise.resolve({ token: "cent-tok" })),
    getChannelMessages: jest.fn(() => Promise.resolve({ messages: [] })),
  },
  profileApi: {
    getMyProfile: jest.fn(() => Promise.resolve({ account_type: "individual" })),
  },
}));

function renderModule(ui, role = "individual") {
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

describe("Individual Messages module", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test("Individual Messages renders cleanly with mocked Centrifuge client", async () => {
    renderModule(<Messages />, "individual");
    await waitFor(() => {
      expect(screen.getByTestId("pvm-layout")).toBeInTheDocument();
    });
  });
});
