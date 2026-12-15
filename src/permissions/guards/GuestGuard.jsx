import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROLES, normalizeRole } from "@/permissions/roles";

function resolveDashboardPath(role) {
  const normalized = normalizeRole(role);
  if (normalized === ROLES.CLIENT || normalized === "client_admin" || normalized === "client_member") {
    return "/client-dashboard";
  }
  if (normalized === ROLES.AGENCY || normalized === "agency_admin") {
    return "/agency/dashboard";
  }
  if (normalized === ROLES.INDIVIDUAL) {
    return "/dashboard";
  }
  if (normalized === ROLES.ADMIN) {
    return "/admin/dashboard";
  }
  return "/account-type";
}

export default function GuestGuard({ children }) {
  const { isAuthenticated, role, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  // Already authenticated user must NOT be able to view login / signup as if logged out
  if (isAuthenticated) {
    return <Navigate to={resolveDashboardPath(role)} replace />;
  }

  return children ? children : <Outlet />;
}
