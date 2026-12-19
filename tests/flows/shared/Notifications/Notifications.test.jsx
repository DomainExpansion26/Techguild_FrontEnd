import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Notifications from "@/flows/shared/Notifications/Notifications";
import { notificationsApi } from "@/services/api/modules/notificationsApi";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="wf-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  ...jest.requireActual("@/services/api"),
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
}));

jest.mock("@/services/api/modules/notificationsApi", () => ({
  ...jest.requireActual("@/services/api/modules/notificationsApi"),
  notificationsApi: {
    getCachedNotifications: jest.fn(() => [
      {
        id: "n-1",
        group: "today",
        type: "messages",
        tone: "blue",
        icon: "MessageSquareMore",
        title: "Message from Riya",
        description: "Updated mockups attached.",
        time: "5 mins ago",
        source: "Messages",
        read: false,
        actions: [],
      },
      {
        id: "n-2",
        group: "yesterday",
        type: "support",
        tone: "green",
        icon: "LifeBuoy",
        title: "Ticket #TG-100 resolved",
        description: "Issue closed.",
        time: "1 day ago",
        source: "Support",
        read: true,
        actions: [],
      },
    ]),
    fetchNotifications: jest.fn(() =>
      Promise.resolve({
        userType: "client",
        source: "api",
        notifications: [
          {
            id: "n-1",
            group: "today",
            type: "messages",
            tone: "blue",
            icon: "MessageSquareMore",
            title: "Message from Riya",
            description: "Updated mockups attached.",
            time: "5 mins ago",
            source: "Messages",
            read: false,
            actions: [],
          },
          {
            id: "n-2",
            group: "yesterday",
            type: "support",
            tone: "green",
            icon: "LifeBuoy",
            title: "Ticket #TG-100 resolved",
            description: "Issue closed.",
            time: "1 day ago",
            source: "Support",
            read: true,
            actions: [],
          },
        ],
      })
    ),
    markNotificationRead: jest.fn(() => Promise.resolve([])),
    markAllNotificationsRead: jest.fn(() => Promise.resolve([])),
    deleteNotification: jest.fn(() => Promise.resolve([])),
  },
}));

function renderFlow(ui, role = "client") {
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

describe("Shared Notifications interactive workflows", () => {
  test("Notifications switches tabs (All -> Unread -> Support) and marks all as read", async () => {
    const user = userEvent.setup();
    renderFlow(<Notifications />, "client");

    expect(await screen.findByText("Message from Riya")).toBeInTheDocument();
    expect(screen.getByText("Ticket #TG-100 resolved")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Unread/i }));
    expect(screen.getByText("Message from Riya")).toBeInTheDocument();
    expect(screen.queryByText("Ticket #TG-100 resolved")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Support/i }));
    expect(screen.getByText("Ticket #TG-100 resolved")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Mark all as read/i }));
    await waitFor(() => {
      expect(notificationsApi.markAllNotificationsRead).toHaveBeenCalled();
    });
  });
});
