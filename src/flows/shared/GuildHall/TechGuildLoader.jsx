import React, { useEffect, useId, useState } from "react";
import "./techguild-loader.css";

/**
 * Animated TechGuild circular-to-logo SVG loader.
 * Waits briefly (default 180ms) before appearing so instant API responses
 * render data immediately without a loader flash.
 */
export default function TechGuildLoader({ size = 120, delayMs = 180, className = "" }) {
  const rawId = useId();
  const gradId = `tgLoaderGrad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) {
      setVisible(true);
      return undefined;
    }
    const timer = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);

  if (!visible) return null;

  return (
    <div className={`tg-loader-wrap${className ? ` ${className}` : ""}`}>
      <div
        className="tg-loader-stage"
        role="status"
        aria-label="Loading TechGuild"
        style={{ width: size, height: size }}
      >
        <div className="tg-loader-glow" />
        <svg className="tg-loader-mark" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="14" y1="14" x2="86" y2="86">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="55%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#BFDBFE" />
            </linearGradient>
          </defs>

          <path
            className="tg-loader-main-line"
            pathLength="100"
            stroke={`url(#${gradId})`}
            d="M 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 L 22 20 L 78 20 L 78 79 L 62 79 Q 50 79 50 67 L 50 37"
          />

          <path
            className="tg-loader-crossbar-line"
            pathLength="100"
            stroke={`url(#${gradId})`}
            d="M 38 49 L 62 49"
          />
        </svg>
      </div>
    </div>
  );
}
