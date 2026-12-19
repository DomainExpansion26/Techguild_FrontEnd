import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";
import IndividualActiveQuests from "@/flows/individual/pages/ActiveQuests/ActiveQuests";
import PartyManagement from "@/flows/individual/pages/PartyManagement/PartyManagement";
import PartyFormation from "@/flows/individual/pages/PartyFormation/PartyFormation";
import ReputationRank from "@/flows/individual/pages/ReputationRank/ReputationRank";
import Reviews from "@/flows/individual/pages/Reviews/Reviews";
import * as partyData from "@/flows/individual/pages/JoinParty/partyData";
import * as appliedData from "@/flows/individual/pages/PartyApplied/appliedData";
import * as partyExitData from "@/flows/individual/pages/PartyExit/partyExitData";
import * as partyLeadData from "@/flows/individual/pages/PartyLead/partyLeadData";
import * as memberData from "@/flows/individual/pages/PartyMember/memberData";

jest.mock("@/Components", () => ({
  ...jest.requireActual("@/Components"),
  DashboardLayout: ({ children }) => <div data-testid="ind-layout">{children}</div>,
}));

jest.mock("@/services/api", () => ({
  authApi: { logout: jest.fn(() => Promise.resolve({})) },
  taskManagementApi: {
    getMyWork: jest.fn(() => Promise.resolve({ quests: [] })),
    getQuestMilestones: jest.fn(() => Promise.resolve({ milestones: [] })),
  },
  teamsApi: {
    getMyTeams: jest.fn(() => Promise.resolve({ teams: [] })),
  },
  partyApi: {
    getAvailableParties: jest.fn(() => Promise.resolve({ parties: [] })),
    getActiveQuests: jest.fn(() => Promise.resolve({ quests: [] })),
  },
  profileApi: {
    getPoints: jest.fn(() => Promise.resolve({ points: 100 })),
    getMyProfile: jest.fn(() => Promise.resolve({ account_type: "individual", individual: {} })),
  },
}));

function renderIndividual(ui) {
  localStorage.setItem("techguild_token", "ind-jwt");
  localStorage.setItem("techguild_role", "individual");
  localStorage.setItem("techguild_user", JSON.stringify({ name: "Priya", email: "priya@dev.test", role: "individual" }));
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return render(
    <Provider store={store}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </Provider>
  );
}

describe("Individual module data & pages", () => {
  test("party data modules export valid structures", () => {
    expect(Object.keys(partyData).length).toBeGreaterThan(0);
    expect(Object.keys(appliedData).length).toBeGreaterThan(0);
    expect(Object.keys(partyExitData).length).toBeGreaterThan(0);
    expect(Object.keys(partyLeadData).length).toBeGreaterThan(0);
    expect(Object.keys(memberData).length).toBeGreaterThan(0);
  });

  test("renders Individual ActiveQuests, PartyManagement, PartyFormation, ReputationRank, and Reviews", () => {
    const r1 = renderIndividual(<IndividualActiveQuests />);
    expect(screen.getByTestId("ind-layout")).toBeInTheDocument();
    r1.unmount();

    const r2 = renderIndividual(<PartyManagement />);
    expect(screen.getByTestId("ind-layout")).toBeInTheDocument();
    r2.unmount();

    const r3 = renderIndividual(<PartyFormation />);
    expect(screen.getByTestId("ind-layout")).toBeInTheDocument();
    r3.unmount();

    const r4 = renderIndividual(<ReputationRank />);
    expect(screen.getByTestId("ind-layout")).toBeInTheDocument();
    r4.unmount();

    const r5 = renderIndividual(<Reviews />);
    expect(screen.getByTestId("ind-layout")).toBeInTheDocument();
    r5.unmount();
  });
});
