import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ActiveQuests from "@/flows/client/pages/ActiveQuests/ActiveQuests";
import { taskManagementApi } from "@/services/api";

jest.mock("@/Components", () => ({
  DashboardLayout: ({ children }) => <div data-testid="layout">{children}</div>,
  Loader: () => <div data-testid="loader">Loading...</div>,
}));

jest.mock("@/services/api", () => ({
  taskManagementApi: {
    getClientActiveQuests: jest.fn(),
    getClientQuestMilestones: jest.fn(),
  },
}));

describe("Client ActiveQuests page", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  test("renders empty state when API returns no active quests", async () => {
    taskManagementApi.getClientActiveQuests.mockResolvedValueOnce({ quests: [] });
    render(
      <MemoryRouter>
        <ActiveQuests />
      </MemoryRouter>
    );

    expect(await screen.findByText("No Active Quests")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Quest Board/i })).toHaveAttribute(
      "href",
      "/client-quest-board"
    );
  });

  test("renders quests and milestones and supports refresh", async () => {
    const user = userEvent.setup();
    taskManagementApi.getClientActiveQuests.mockResolvedValue({
      active_quests: [
        {
          id: "q-1",
          title: "Build Design System",
          freelancer_name: "Ananya Iyer",
          status: "in_progress",
        },
      ],
    });
    taskManagementApi.getClientQuestMilestones.mockResolvedValue({
      milestones: [
        { id: "m-1", title: "Color Tokens", status: "completed", amount: 12000 },
      ],
    });

    render(
      <MemoryRouter>
        <ActiveQuests />
      </MemoryRouter>
    );

    expect(await screen.findByText("Build Design System")).toBeInTheDocument();
    expect(screen.getByText("Ananya Iyer")).toBeInTheDocument();
    expect(screen.getByText("Color Tokens")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Refresh/i }));
    await waitFor(() => {
      expect(taskManagementApi.getClientActiveQuests).toHaveBeenCalledTimes(2);
    });
  });

  test("shows alert when active quests API returns invalid shape or missing ID", async () => {
    taskManagementApi.getClientActiveQuests.mockResolvedValueOnce({ invalid: true });
    const { unmount } = render(
      <MemoryRouter>
        <ActiveQuests />
      </MemoryRouter>
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid response/i);
    unmount();

    taskManagementApi.getClientActiveQuests.mockResolvedValueOnce({
      quests: [{ title: "Nameless ID Quest" }],
    });
    render(
      <MemoryRouter>
        <ActiveQuests />
      </MemoryRouter>
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/missing its ID/i);
  });
});
