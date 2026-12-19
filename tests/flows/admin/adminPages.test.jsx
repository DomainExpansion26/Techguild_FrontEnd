import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import snackbarReducer from "@/store/slices/snackbarSlice";
import { AuthProvider } from "@/context/AuthContext";

import AdminDashboard from "@/flows/admin/pages/Dashboard/Dashboard";
import AdminUsers from "@/flows/admin/pages/Users/User";
import AdminAgencies from "@/flows/admin/pages/Agencies/Agencies";
import AdminClients from "@/flows/admin/pages/Clients/Clients";
import AdminFreelancers from "@/flows/admin/pages/Freelancers/Freelancers";
import AdminProjects from "@/flows/admin/pages/Project/Project";
import AdminReports from "@/flows/admin/pages/Reports/Reports";
import AdminAnalytics from "@/flows/admin/pages/Analytics/Analytics";
import AdminCms from "@/flows/admin/pages/CMS/Cms";
import AdminSettings from "@/flows/admin/pages/Settings/Settings";
import AdminLayout from "@/flows/admin/layout/AdminLayout";
import AdminPayments from "@/flows/admin/pages/Payments/Payment";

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

describe("Admin module pages", () => {
  test("renders AdminLayout and core admin pages without crashing", () => {
    renderApp(
      <AdminLayout>
        <AdminDashboard />
        <AdminUsers />
        <AdminAgencies />
        <AdminClients />
        <AdminFreelancers />
        <AdminProjects />
        <AdminReports />
        <AdminAnalytics />
        <AdminCms />
        <AdminSettings />
      </AdminLayout>
    );
    expect(screen.getAllByRole("heading").length).toBeGreaterThan(0);
  });

  test("renders AdminPayments page cleanly", () => {
    localStorage.setItem("techguild_token", "admin-jwt");
    localStorage.setItem("techguild_role", "admin");
    localStorage.setItem("techguild_user", JSON.stringify({ name: "Admin", role: "admin" }));
    const { container } = renderApp(<AdminPayments />);
    expect(container.firstChild).toBeTruthy();
  });
});
