import React from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { normalizeRole } from "@/permissions/roles";
import AccessDenied from "@/Components/feedback/AccessDenied";
import LoadingSpinner from "@/Components/feedback/LoadingSpinner";

export default function RoleGuard({ allowedRoles = [], children }) {
  const { role, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Checking access..." />;
  }

  const normalizedRole = normalizeRole(role);
  const normalizedAllowed = allowedRoles
    .map((allowed) => normalizeRole(allowed))
    .filter(Boolean);

  if (
    normalizedAllowed.length > 0 &&
    (!normalizedRole || !normalizedAllowed.includes(normalizedRole))
  ) {
    return <AccessDenied message={`Access restricted. Required role: ${allowedRoles.join(" or ")}`} />;
  }

  return children ? children : <Outlet />;
}
