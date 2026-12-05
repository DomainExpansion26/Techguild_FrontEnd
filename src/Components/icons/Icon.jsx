
// 03-11-2026
// Generic icon renderer that resolves an icon by name from the icon registry.
import * as Icons from "./index";

function Icon({
  name,
  size = 20,
  color,
  stroke,
  strokeWidth = 1.75,
  fill = "none",
  style,
  ...props
}) {
  const SvgIcon = Icons[name];

  if (!SvgIcon) {
    console.warn(`Icon "${name}" not found. Check src/Components/icons/index.js`);
    return null;
  }

  // BUG 08 FIX: Use the provided icon color, otherwise keep the default grey.
  const effectiveColor = color || "#6A717D";
  const effectiveFill = fill || "none";

  return (
    <SvgIcon
      width={size}
      height={size}
      color={effectiveColor}
      stroke={stroke || effectiveColor}
      strokeWidth={strokeWidth}
      fill={effectiveFill}
      style={{
        color: effectiveColor,
        stroke: stroke || effectiveColor,
        strokeWidth: strokeWidth,
        fill: effectiveFill,
        ...style,
      }}
      aria-hidden="true"
      {...props}
    />
  );
}

export default Icon;
