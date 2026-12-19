import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";

import AgencyDashboard from "@/flows/agency/pages/Dashboard/Dashboard";
import AgencyClients from "@/flows/agency/pages/Clients/Clients";
import AgencyProjects from "@/flows/agency/pages/Projects/Project";
import AgencyTeam from "@/flows/agency/pages/Team/Team";
import AgencyPayments from "@/flows/agency/pages/Payments/Payment";
import AgencyReports from "@/flows/agency/pages/Reports/Reports";
import AgencySettings from "@/flows/agency/pages/Settings/Settings";
import AgencyLayout from "@/flows/agency/layout/AgencyLayout";

function renderApp(ui) {
  const store = configureStore({ reducer: { snackbar: snackbarReducer } });
  return render(
    <Provider store={store}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </Provider>
  );
}

describe("Agency module pages", () => {
  test("renders AgencyLayout and all agency pages without crashing", () => {
    renderApp(
      <AgencyLayout>
        <AgencyDashboard />
        <AgencyClients />
        <AgencyProjects />
        <AgencyTeam />
        <AgencyPayments />
        <AgencyReports />
        <AgencySettings />
      </AgencyLayout>
    );
    expect(screen.getAllByRole("heading").length).toBeGreaterThan(0);
  });
});
