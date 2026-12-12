import { useId } from "react";
import dashboardBg from "@/assets/dashboard.bg.jpg";
import "./TechGuildLoader.css";

function LoaderMark() {
  const gradId = useId();

  return (
    <div className="tg-brand-loader-stage" role="status" aria-label="Loading TechGuild">
      <div className="tg-brand-loader-glow" />
      <svg className="tg-brand-loader-mark" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="14" y1="14" x2="86" y2="86">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="55%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
        </defs>

        {/* Single continuous path: 2 Full Circles (0..67.06) -> TechGuild Logo (67.06..100) */}
        <path
          className="tg-brand-loader-main"
          stroke={`url(#${gradId})`}
          pathLength="100"
          d="M 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 L 22 20 L 78 20 L 78 79 L 62 79 Q 50 79 50 67 L 50 37"
        />

        {/* Crisp t crossbar */}
        <path
          className="tg-brand-loader-crossbar"
          stroke={`url(#${gradId})`}
          pathLength="100"
          d="M 38 49 L 62 49"
        />
      </svg>
    </div>
  );
}

/** Animated TechGuild circular SVG loader shared in Components/feedback. */
export default function TechGuildLoader({
  isLoading = true,
  loading,
  fullScreen = false,
  className = "",
}) {
  const active = loading !== undefined ? Boolean(loading) : Boolean(isLoading);
  if (!active) return null;

  if (fullScreen) {
    return (
      <div
        className={`tg-brand-loader-screen ${className}`.trim()}
        style={{ backgroundImage: `url(${dashboardBg})` }}
      >
        <LoaderMark />
      </div>
    );
  }

  return (
    <div className={`tg-brand-loader-workspace ${className}`.trim()}>
      <LoaderMark />
    </div>
  );
}
