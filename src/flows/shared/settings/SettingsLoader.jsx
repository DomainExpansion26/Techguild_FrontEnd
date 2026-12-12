import React from "react";
import { DashboardLayout } from "@/Components";
import TechGuildLoader from "@/Components/feedback/TechGuildLoader";
import "./settings.css";

/** Wraps shared TechGuildLoader inside the Settings dashboard shell when loading subsections. */
export default function SettingsLoader({
  isLoading = true,
  loading,
  withinLayout = false,
  fullScreen = false,
  containerClass = "",
}) {
  const active = loading !== undefined ? Boolean(loading) : Boolean(isLoading);
  if (!active) return null;

  if (withinLayout) {
    return (
      <DashboardLayout containerClass={`settings-layout-collapsed-nav ${containerClass}`.trim()}>
        <TechGuildLoader isLoading={active} />
      </DashboardLayout>
    );
  }

  return <TechGuildLoader isLoading={active} fullScreen={fullScreen} />;
}
