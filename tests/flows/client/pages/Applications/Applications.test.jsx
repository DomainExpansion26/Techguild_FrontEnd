import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import Applications from "@/flows/client/pages/Applications/Applications";
import { questsApi } from "@/services/api";

jest.mock("@/Components/Common/DashboardLayout/DashboardLayout", () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="wf-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  ...jest.requireActual("@/services/api"),
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  questsApi: {
    getClientQuests: jest.fn(),
    getQuestApplications: jest.fn(),
    acceptApplication: jest.fn(),
    rejectApplication: jest.fn(),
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

describe("Client Applications interactive workflows", () => {
  test("Applications lists applicants, filters by search, and executes accept confirmation", async () => {
    const user = userEvent.setup();
    questsApi.getClientQuests.mockResolvedValueOnce({
      quests: [{ quest_id: "q-10", title: "Frontend Architecture", category: "Web", status: "open", budget: 50000 }],
    });
    questsApi.getQuestApplications.mockResolvedValueOnce({
      applications: [
        { id: "a-1", freelancer_name: "Ananya Iyer", skills: ["React", "TypeScript"], status: "submitted", proposed_budget_inr: 45000 },
        { id: "a-2", freelancer_name: "Karan Mehta", skills: ["Vue"], status: "submitted", proposed_budget_inr: 40000 },
      ],
    });
    questsApi.acceptApplication.mockResolvedValueOnce({ ok: true });

    renderFlow(<Applications />, "client");

    expect(await screen.findByText("Ananya Iyer")).toBeInTheDocument();
    expect(screen.getByText("Karan Mehta")).toBeInTheDocument();

    // Filter applications by skill/name
    const searchInput = screen.getByPlaceholderText(/Search/i);
    await user.type(searchInput, "Ananya");
    expect(screen.getByText("Ananya Iyer")).toBeInTheDocument();
    expect(screen.queryByText("Karan Mehta")).not.toBeInTheDocument();

    // Trigger Accept confirmation modal & confirm
    const acceptBtn = screen.getByRole("button", { name: /^Accept$/i });
    await user.click(acceptBtn);
    const confirmBtn = await screen.findByRole("button", { name: /Confirm Accept/i });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(questsApi.acceptApplication).toHaveBeenCalledWith("q-10", "a-1");
    });
  });
});
