
// 17-11-2026
// [TechGuild Update: 30-09-2026] Bg uses existing img1.png + prefetch before dashboard navigation (no visual change).
// [TechGuild Update: 10-12-2026] Normalize role after 2FA and route Individual users to dashboard.

import { useCallback, useEffect, useReducer } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BrandLogo, OtpInput, PrimaryButton } from "@/Components";
import { Check } from "@/Components/icons";
import { twoFaApi, profileApi } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useDispatch } from "react-redux";
import { showSnackbar } from "@/store";
import {
  APP_STRINGS,
  APP_CONFIG,
  FORM_ERRORS,
  TOAST_MESSAGES,
} from "@/constants/string";
import { AUTH_ROUTES } from "@/constants/navigation";
import { ROLES, normalizeRole } from "@/permissions/roles";
import {
  resolvePostLoginPath,
  readPendingRedirect,
  clearPendingRedirect,
} from "@/utils/postLoginRoute";
import { prefetchPostLogin } from "@/app/prefetch";
import authBg from "@/assets/img1.jpg";
import "./TwoFactor.css";

const { AUTHENTICATOR, RECOVERY } = APP_CONFIG.AUTH.TWO_FA_CODE_LENGTHS;
const CHALLENGE_KEY = APP_CONFIG.AUTH.STORAGE_KEYS.TWO_FA_CHALLENGE;

const MODES = {
  AUTHENTICATOR: "authenticator",
  RECOVERY: "recovery",
};

const initialState = {
  mode: MODES.AUTHENTICATOR,
  code: Array(AUTHENTICATOR).fill(""),
  error: false,
  errorMessage: "",
  loading: false,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_MODE":
      return {
        ...state,
        mode: action.mode,
        code: Array(
          action.mode === MODES.RECOVERY ? RECOVERY : AUTHENTICATOR
        ).fill(""),
        error: false,
        errorMessage: "",
      };

    case "SET_CODE":
      return {
        ...state,
        code: action.code,
        error: false,
        errorMessage: "",
      };

    case "SUBMIT_START":
      return {
        ...state,
        loading: true,
        error: false,
        errorMessage: "",
      };

    case "SUBMIT_ERROR":
      return {
        ...state,
        loading: false,
        error: true,
        errorMessage: action.message,
        code: Array(state.code.length).fill(""),
      };

    case "SUBMIT_END":
      return {
        ...state,
        loading: false,
      };

    default:
      return state;
  }
}

function readChallenge(locationState) {
  const fromState = locationState?.temporary_token
    ? {
        temporaryToken: locationState.temporary_token,
        email: locationState.email ?? "",
      }
    : null;

  if (fromState) return fromState;

  try {
    const raw = sessionStorage.getItem(CHALLENGE_KEY);

    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (!parsed?.temporaryToken) return null;

    return {
      temporaryToken: parsed.temporaryToken,
      email: parsed.email ?? "",
    };
  } catch {
    return null;
  }
}

function deriveDisplayName(cleanEmail) {
  if (!cleanEmail) return "there";

  return cleanEmail
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function decodeJwtPayload(token) {
  try {
    if (!token || typeof token !== "string") return null;

    const parts = token.split(".");

    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");

    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map(
          (c) =>
            "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
        )
        .join("")
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Login-time 2FA challenge.
// Authenticator mode takes a 6-digit TOTP.
// Recovery mode takes the exact 9-character backup code.
// Recovery codes preserve their original case, "_" and "-".
export default function TwoFactor() {
  const dispatch = useDispatch();
  const STRINGS = APP_STRINGS.AUTH.TWO_FACTOR;

  const navigate = useNavigate();
  const location = useLocation();

  const redirectFrom =
    location.state?.from ?? readPendingRedirect();

  const { login } = useAuth();

  const [state, stateDispatch] = useReducer(reducer, initialState);

  const {
    mode,
    code,
    error,
    errorMessage,
    loading,
  } = state;

  const challenge = readChallenge(location.state);

  const isRecovery = mode === MODES.RECOVERY;

  const codeLength = isRecovery ? RECOVERY : AUTHENTICATOR;

  // A challenge token is required to verify the code.
  useEffect(() => {
    if (!challenge) {
      const message = TOAST_MESSAGES.AUTH.TWO_FA_CHALLENGE_MISSING;
      dispatch(
        showSnackbar({
          message,
          type: "error",
        })
      );

      navigate(AUTH_ROUTES.LOGIN, { replace: true });
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fail = useCallback(
    (message) => {
      stateDispatch({
        type: "SUBMIT_ERROR",
        message,
      });

      dispatch(
        showSnackbar({
          message,
          type: "error",
        })
      );
    },
    [dispatch]
  );

  const handleVerify = useCallback(async () => {
    if (!challenge) return;

    const joined = code.join("");

    if (joined.length !== codeLength) {
      fail(FORM_ERRORS.AUTH.TWO_FA_INCOMPLETE);
      return;
    }

    stateDispatch({ type: "SUBMIT_START" });

    try {
      // Verify authenticator or recovery code.
      const response =
        mode === MODES.RECOVERY
          ? await twoFaApi.verifyRecoveryCode({
              temporary_token: challenge.temporaryToken,
              code: joined,
            })
          : await twoFaApi.verifyLogin({
              temporary_token: challenge.temporaryToken,
              code: joined,
            });

      // Extract authentication token.
      const token =
        response?.access_token ??
        response?.token ??
        response?.data?.access_token ??
        response?.data?.token;

      if (!token) {
        throw new Error(
          response?.message ||
            "Verification failed: no session returned."
        );
      }

      // Resolve email.
      const cleanEmail = (
        challenge.email ||
        response?.user?.email ||
        response?.data?.user?.email ||
        response?.email ||
        ""
      )
        .trim()
        .toLowerCase();

      // Resolve display name.
      const resolvedName =
        response?.user?.name ??
        response?.data?.user?.name ??
        deriveDisplayName(cleanEmail);

      // Resolve role from API response.
      let role =
        response?.user?.account_type ||
        response?.account_type ||
        response?.user?.role ||
        response?.role ||
        response?.data?.user?.account_type ||
        response?.data?.user?.role ||
        null;

      // If role is missing, try JWT payload.
      if (!role) {
        const jwtPayload = decodeJwtPayload(token);

        const jwtRole =
          jwtPayload?.account_type ||
          jwtPayload?.role ||
          jwtPayload?.user?.account_type ||
          jwtPayload?.user?.role;

        if (
          jwtRole &&
          typeof jwtRole === "string" &&
          jwtRole.trim()
        ) {
          role = jwtRole.trim().toLowerCase();
        }
      }

      // If role is still missing, try points API.
      if (!role) {
        try {
          const pointsRes = await profileApi.getPoints({ token });

          const resType =
            pointsRes?.account_type ||
            pointsRes?.data?.account_type ||
            pointsRes?.role ||
            pointsRes?.data?.role;

          if (
            resType &&
            typeof resType === "string" &&
            resType.trim()
          ) {
            role = resType.trim().toLowerCase();
          }
        } catch {
          // Proceed to profile probe.
        }
      }

      // If role is still missing, try profile API.
      if (!role) {
        try {
          const profileRes = await profileApi.getProfile({ token });

          const resType =
            profileRes?.account_type ||
            profileRes?.data?.account_type ||
            profileRes?.role ||
            profileRes?.data?.role ||
            profileRes?.user?.account_type ||
            profileRes?.user?.role ||
            profileRes?.data?.user?.account_type ||
            profileRes?.data?.user?.role ||
            (profileRes?.client || profileRes?.data?.client
              ? ROLES.CLIENT
              : null) ||
            (profileRes?.agency || profileRes?.data?.agency
              ? ROLES.AGENCY
              : null) ||
            (profileRes?.individual ||
            profileRes?.data?.individual
              ? ROLES.INDIVIDUAL
              : null);

          if (
            resType &&
            typeof resType === "string" &&
            resType.trim()
          ) {
            role = resType.trim().toLowerCase();
          }
        } catch {
          // Account type may not yet be selected.
        }
      }

      // Normalize role before storing and navigating.
      const normalizedRole = normalizeRole(role);

      // Extract refresh token and expiry.
      const refreshToken =
        response?.refresh_token ||
        response?.data?.refresh_token ||
        null;

      const expiresIn =
        response?.expires_in ||
        response?.data?.expires_in ||
        null;

      // Complete authentication.
      await login(
        {
          email: cleanEmail,
          name: resolvedName,
          role: normalizedRole,
          avatar: resolvedName.charAt(0).toUpperCase(),
          two_factor_enabled: true,
        },
        token,
        normalizedRole,
        refreshToken,
        expiresIn
      );

      // Remove completed 2FA challenge.
      sessionStorage.removeItem(CHALLENGE_KEY);

      dispatch(
        showSnackbar({
          message: TOAST_MESSAGES.AUTH.TWO_FA_SUCCESS,
          type: "success",
        })
      );

      // Navigate after successful authentication.
      if (!normalizedRole) {
        clearPendingRedirect();

        navigate("/account-type", {
          replace: true,
          state: { email: cleanEmail },
        });

        return;
      }

      // Resolve destination using the shared post-login route resolver.
      const destination = resolvePostLoginPath(normalizedRole, redirectFrom);

      prefetchPostLogin(normalizedRole);

      navigate(destination, { replace: true });

      clearPendingRedirect();
    } catch (err) {
      const message = err?.message || FORM_ERRORS.AUTH.TWO_FA_FAILED;
      const lower = String(message).toLowerCase();
      const status = err?.status || err?.response?.status;
      const isChallengeExpired =
        status === 403 ||
        status === 404 ||
        status === 410 ||
        lower.includes("temporary") ||
        lower.includes("challenge") ||
        lower.includes("session expired") ||
        lower.includes("expired token");

      if (isChallengeExpired) {
        sessionStorage.removeItem(CHALLENGE_KEY);
        dispatch(showSnackbar({ message, type: "error" }));
        navigate(
          AUTH_ROUTES.LOGIN,
          redirectFrom ? { replace: true, state: { from: redirectFrom } } : { replace: true }
        );
      } else {
        // Keep the 2FA challenge intact so users can retry after an invalid OTP or recovery code.
        fail(message);
      }
    } finally {
      stateDispatch({ type: "SUBMIT_END" });
    }
  }, [
    challenge,
    code,
    codeLength,
    mode,
    login,
    navigate,
    dispatch,
    fail,
    redirectFrom,
  ]);

  const canSubmit =
    code.join("").length === codeLength && !loading;

  if (!challenge) return null;

  return (
    <div
      className="twofa-page"
      style={{ backgroundImage: `url(${authBg})` }}
    >
      <div className="twofa-brand">
        <BrandLogo />
      </div>

      <main className="twofa-card-wrap">
        <section
          className={`twofa-card${isRecovery ? " twofa-card--wide" : ""}`}
          aria-labelledby="twofa-title"
        >
          <h2 id="twofa-title" className="twofa-title">
            {STRINGS.TITLE}
          </h2>

          <p className="twofa-subtitle">
            {mode === MODES.RECOVERY
              ? STRINGS.SUBTITLE_RECOVERY
              : STRINGS.SUBTITLE_AUTHENTICATOR}
          </p>

          {errorMessage && (
            <div
              className="twofa-error"
              role="alert"
              aria-live="assertive"
            >
              {errorMessage}
            </div>
          )}

          <div className="twofa-code-block">
            <div
              className={`twofa-otp${isRecovery ? " twofa-otp--rec" : ""}`}
            >
              <OtpInput
                values={code}
                onChange={(next) =>
                  stateDispatch({
                    type: "SET_CODE",
                    code: next,
                  })
                }
                length={codeLength}
                separator={!isRecovery}
                inputMode={isRecovery ? "text" : "numeric"}
                acceptPattern={
                  isRecovery ? "[A-Za-z0-9_-]" : "\\d"
                }
                error={error}
                onEnter={handleVerify}
                autoFocus
              />
            </div>

            <div
              className="twofa-options"
              role="radiogroup"
              aria-label="Verification code source"
            >
              {/* Authenticator option */}
              <label className="twofa-option">
                <input
                  type="radio"
                  name="twofa-mode"
                  value={MODES.AUTHENTICATOR}
                  checked={mode === MODES.AUTHENTICATOR}
                  onChange={() =>
                    stateDispatch({
                      type: "SET_MODE",
                      mode: MODES.AUTHENTICATOR,
                    })
                  }
                  disabled={loading}
                  className="twofa-option-input"
                />

                <span
                  className="twofa-checkbox"
                  aria-hidden="true"
                >
                  {mode === MODES.AUTHENTICATOR && (
                    <Check width={14} height={14} />
                  )}
                </span>

                <span className="twofa-option-label">
                  {STRINGS.AUTHENTICATOR_OPTION}
                </span>
              </label>

              {/* Recovery code option */}
              <label className="twofa-option">
                <input
                  type="radio"
                  name="twofa-mode"
                  value={MODES.RECOVERY}
                  checked={mode === MODES.RECOVERY}
                  onChange={() =>
                    stateDispatch({
                      type: "SET_MODE",
                      mode: MODES.RECOVERY,
                    })
                  }
                  disabled={loading}
                  className="twofa-option-input"
                />

                <span
                  className="twofa-checkbox"
                  aria-hidden="true"
                >
                  {mode === MODES.RECOVERY && (
                    <Check width={14} height={14} />
                  )}
                </span>

                <span className="twofa-option-label">
                  {STRINGS.RECOVERY_OPTION}
                </span>
              </label>
            </div>
          </div>

          <PrimaryButton
            type="button"
            className="twofa-submit"
            text={
              loading
                ? STRINGS.SUBMIT_BTN_LOADING
                : STRINGS.SUBMIT_BTN
            }
            onClick={handleVerify}
            disabled={!canSubmit}
          />
        </section>
      </main>
    </div>
  );
}
