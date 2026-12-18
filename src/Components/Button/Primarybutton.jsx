import React from "react";
import Loader from "../Loader/Loader";
import "./Primarybutton.css";

const PrimaryButton = ({
  text,
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
  style = {},
  icon,
  iconPosition = "right",
  loading = false,
  loaderSize = 18,
  ...props
}) => {
  const content = text || children;

  return (
    <button
      className={`primary-btn ${className}`.trim()}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      style={{ position: "relative", ...style }}
      {...props}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "inherit",
          visibility: loading ? "hidden" : "visible",
        }}
      >
        {icon && iconPosition === "left" && <span className="btn-icon left-icon">{icon}</span>}
        {content}
        {icon && iconPosition === "right" && <span className="btn-icon right-icon">{icon}</span>}
      </span>
      {loading && (
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <Loader size={loaderSize} />
        </span>
      )}
    </button>
  );
};

export default PrimaryButton;