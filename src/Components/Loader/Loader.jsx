import { useEffect, useId, useRef, useState } from "react";
import "./Loader.css";

/**
 * Standalone TechGuild animated brand loader.
 * Adapts to explicit `size` / `width` / `height`, or measures its parent container
 * via ResizeObserver:
 * - Inside `<button>`: `1.15em`, `currentColor`, 90% mark, `strokeWidth="9.5"`, no glow.
 * - Compact section (`height < 360px`): clamped 36px–44px.
 * - Full workspace (`height >= 360px`): clamped 64px–76px.
 */
export default function Loader({
  size,
  width,
  height,
  color = "auto",
  variant,
  className = "",
  style = {},
  ariaLabel = "Loading",
}) {
  const gradientId = useId();
  const stageRef = useRef(null);
  const [inButton, setInButton] = useState(variant === "button");
  const [measuredSize, setMeasuredSize] = useState(68);

  useEffect(() => {
    if (variant === "button") {
      setInButton(true);
      return;
    }
    const el = stageRef.current;
    if (el) {
      setInButton(Boolean(el.closest("button")));
    }
  }, [variant]);

  useEffect(() => {
    if (size !== undefined || width !== undefined || height !== undefined) return;
    if (variant === "button") return;
    const el = stageRef.current;
    if (!el || el.closest("button")) return;

    const parent = el.parentElement;
    if (!parent) return;

    const updateSize = () => {
      let rect = parent.getBoundingClientRect();
      if (rect.height <= 0 && parent.parentElement) {
        rect = parent.parentElement.getBoundingClientRect();
      }
      if (rect.height < 360) {
        const compact = Math.round(
          Math.min(Math.max(Math.min(rect.width, rect.height) * 0.16, 36), 44)
        );
        if (compact > 0) setMeasuredSize(compact);
      } else {
        const workspace = Math.round(
          Math.min(Math.max(Math.min(rect.width, rect.height) * 0.14, 68), 76)
        );
        if (workspace > 0) setMeasuredSize(workspace);
      }
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [size, width, height, variant]);

  const toCssSize = (val) => (typeof val === "number" ? `${val}px` : val);

  const hasExplicitWidth = width !== undefined;
  const hasExplicitHeight = height !== undefined;
  const hasExplicitSize = size !== undefined;

  let resolvedWidth;
  let resolvedHeight;

  if (hasExplicitWidth || hasExplicitHeight) {
    resolvedWidth = hasExplicitWidth ? width : size ?? (inButton ? "1.15em" : measuredSize);
    resolvedHeight = hasExplicitHeight ? height : size ?? (inButton ? "1.15em" : measuredSize);
  } else if (hasExplicitSize) {
    resolvedWidth = size;
    resolvedHeight = size;
  } else if (inButton) {
    resolvedWidth = "1.15em";
    resolvedHeight = "1.15em";
  } else {
    resolvedWidth = measuredSize;
    resolvedHeight = measuredSize;
  }

  const numericSize =
    typeof resolvedWidth === "number"
      ? resolvedWidth
      : typeof resolvedHeight === "number"
        ? resolvedHeight
        : null;

  const isCompact = inButton || (numericSize !== null && numericSize <= 24);
  const useCurrentColor = color === "current" || (color === "auto" && inButton);

  const strokeAttr = useCurrentColor ? "currentColor" : `url(#${gradientId})`;
  const strokeWidth = isCompact ? "9.5" : "7.5";

  return (
    <span
      ref={stageRef}
      className={`tg-loader-stage ${isCompact ? "tg-loader-compact" : ""} ${className}`.trim()}
      role="status"
      aria-label={ariaLabel}
      style={{
        width: toCssSize(resolvedWidth),
        height: toCssSize(resolvedHeight),
        ...style,
      }}
    >
      {!useCurrentColor && <span className="tg-ambient-glow" aria-hidden="true" />}
      <svg
        className="tg-mark"
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1="14"
            y1="14"
            x2="86"
            y2="86"
          >
            <stop offset="0%" stopColor="#103CA4" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>

        <path
          className="tg-loader-main-path"
          stroke={strokeAttr}
          strokeWidth={strokeWidth}
          pathLength="100"
          d="M 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 A 38.21 38.21 0 1 1 78 24 A 38.21 38.21 0 1 1 22 76 L 22 20 L 78 20 L 78 79 L 62 79 Q 50 79 50 67 L 50 37"
        />

        <path
          className="tg-loader-crossbar-path"
          stroke={strokeAttr}
          strokeWidth={strokeWidth}
          pathLength="100"
          d="M 38 49 L 62 49"
        />
      </svg>
    </span>
  );
}
