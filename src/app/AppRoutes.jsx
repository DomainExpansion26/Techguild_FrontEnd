
// 6-11-2026
import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { LoadingSpinner, NotFound } from "@/Components/feedback";
import { useAuth } from "@/context/AuthContext";
import { ROLES } from "@/permissions/roles";
import { STRINGS } from "@/constants";

import { authRoutes } from "@/flows/auth/routes";
import { landingRoutes } from "@/flows/landing/routes";
import { adminRoutes } from "@/flows/admin/routes";
import { agencyRoutes } from "@/flows/agency/routes";
import { clientRoutes } from "@/flows/client/routes";
import { individualRoutes } from "@/flows/individual/routes";
import AuthGuard from "@/permissions/guards/AuthGuard";
import RoleGuard from "@/permissions/guards/RoleGuard";

const LandingQuestBoard = lazy(
  () => import("@/flows/landing/LandingLink/QuestBoard/QuestBoard")
);
const IndividualQuestBoard = lazy(
  () => import("@/flows/individual/pages/QuestBoard/QuestBoard")
);

function QuestBoardEntry() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner fullScreen text={STRINGS.messages.loadingApp} />;
  }

  if (!isAuthenticated) {
    return <LandingQuestBoard />;
  }

  return (
    <RoleGuard allowedRoles={[ROLES.INDIVIDUAL, ROLES.ADMIN]}>
      <IndividualQuestBoard />
    </RoleGuard>
  );
}

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <LoadingSpinner
          fullScreen
          text={STRINGS.messages.loadingApp}
        />
      }
    >
      <Routes>
        {landingRoutes}

        {/* Public preview when logged out; authenticated Individual Quest Board when logged in */}
        <Route path="/quest-board" element={<QuestBoardEntry />} />

        {authRoutes}

        <Route element={<AuthGuard />}>
          <Route element={<RoleGuard allowedRoles={[ROLES.INDIVIDUAL, ROLES.ADMIN]} />}>
            {individualRoutes}
          </Route>
        </Route>

        <Route element={<AuthGuard />}>
          <Route
            element={
              <RoleGuard
                allowedRoles={[
                  ROLES.CLIENT,
                  "client_admin",
                  "client_member",
                  ROLES.ADMIN,
                ]}
              />
            }
          >
            {clientRoutes}
          </Route>
          {agencyRoutes}
          {adminRoutes}
        </Route>

        {/* 404 Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
