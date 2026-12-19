import { useId, useState } from "react";
import { Eye, EyeOff } from "../icons";
import "./PasswordInput.css";

const PasswordInput = ({
  label,
  placeholder = "Enter your password",
  value,
  onChange,
  icon,
  id,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="password-input-container">
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
        </label>
      )}
      <div className="input-box">
        {icon && <span className="input-icon">{icon}</span>}

        <input
          id={inputId}
          type={showPassword ? "text" : "password"}
          className="password-input"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />

        <button
          type="button"
          className="eye-btn"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <Eye width={18} height={18} /> : <EyeOff width={18} height={18} />}
        </button>
      </div>
    </div>
  );
};

export default PasswordInput;
