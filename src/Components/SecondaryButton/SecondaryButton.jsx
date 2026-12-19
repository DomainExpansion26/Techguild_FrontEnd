import React from "react";
import Loader from "../Loader/Loader";
import "./secondary.css";

const SecondaryButton = ({
  text,
  children,
  onClick,
  type = "button",
  disabled = false,
  className = "",
  icon,
  iconPosition = "left",
  loading = false,
  loaderSize = 18,
  ...props
}) => {
  const content = text || children;

  return (
    <button
      className={`secondary-btn ${className}`.trim()}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      {...props}
    >
      <span className={`tg-btn-content ${loading ? "tg-btn-content--hidden" : ""}`.trim()}>
        {icon && iconPosition === "left" && <span className="btn-icon left-icon">{icon}</span>}
        {content}
        {icon && iconPosition === "right" && <span className="btn-icon right-icon">{icon}</span>}
      </span>
      {loading && (
        <span className="tg-btn-loader-overlay">
          <Loader size={loaderSize} />
        </span>
      )}
    </button>
  );
};

export default SecondaryButton;

