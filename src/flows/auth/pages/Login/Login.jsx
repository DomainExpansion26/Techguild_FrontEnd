
// 17-11-2026
// 6-11-2026
// [TechGuild Update: 30-09-2026] Prefetch post-login chunks + shell bg while user types / on success (no visual change).
// [TechGuild Bug Fix: 12-12-2026] BUG-095 - Correct incorrect password error message.
// [TechGuild Bug Fix: 15-12-2026] Fixed Login component ReferenceError.

import { useCallback, useEffect, useReducer, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Google, GitHub, Mail, Lock, Eye, EyeOff } from "@/Components/icons";
import "./login.css";

import {
  AuthHomeScreen,
  BrandLogo,
  SignupCard,
  SocialButton,
  Divider,
  TextInput,
  PrimaryButton,
  Loader,
} from "@/Components";

import { authApi, oauthApi, profileApi } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useDispatch } from "react-redux";
import { showSnackbar } from "@/store";

import {
  APP_STRINGS,
  APP_CONFIG,
  TOAST_MESSAGES,
  FORM_ERRORS,
} from "@/constants/string";

import { ROLES, normalizeRole } from "@/permissions/roles";

import {
  resolvePostLoginPath,
  savePendingRedirect,
  clearPendingRedirect,
} from "@/utils/postLoginRoute";

import {
  prefetchOnPublicPage,
  prefetchPostLogin,
} from "@/app/prefetch";

const REMEMBERED_EMAIL_KEY = "techguild_remembered_email";
const PENDING_USER_KEY = "techguild_pending_user";

const initialFormState = {
  email: "",
  password: "",
  rememberMe: false,
  showPassword: false,
  loading: false,
  errorMessage: "",
  fieldErrors: {
    email: "",
    password: "",
  },
};

function formReducer(state, action) {
  switch (action.type) {
    case "CHANGE_FIELD":
      return {
        ...state,
        [action.field]: action.value,
        errorMessage: "",
        fieldErrors: {
          ...state.fieldErrors,
          [action.field]: "",
        },
      };

    case "TOGGLE_SHOW_PASSWORD":
      return {
        ...state,
        showPassword: !state.showPassword,
      };

    case "TOGGLE_REMEMBER":
      return {
        ...state,
        rememberMe: !state.rememberMe,
      };

    case "HYDRATE_REMEMBERED":
      return {
        ...state,
        email: action.email,
        rememberMe: true,
      };

    case "SUBMIT_START":
      return {
        ...state,
        loading: true,
        errorMessage: "",
      };

    case "SUBMIT_ERROR":
      return {
        ...state,
        loading: false,
        errorMessage: action.message,
        fieldErrors: action.fieldErrors ?? state.fieldErrors,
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

function readPendingName(cleanEmail) {
  try {
    const raw = localStorage.getItem(PENDING_USER_KEY);

    if (!raw) return null;

    const pendingUser = JSON.parse(raw);

    if (
      pendingUser?.email?.toLowerCase() === cleanEmail.toLowerCase() &&
      pendingUser?.name
    ) {
      return pendingUser.name;
    }

    return null;
  } catch {
    return null;
  }
}

function deriveDisplayName(cleanEmail) {
  return (
    readPendingName(cleanEmail) ??
    cleanEmail
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

// Decode JWT payload safely so account_type/role claims can be inspected offline.
function decodeJwtPayload(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Normalize account type from backend.
function normalizeAccountType(value) {
  return normalizeRole(value);
}

// Extract role from different possible backend response structures.
function extractRole(response) {
  return normalizeAccountType(
    response?.user?.account_type ||
      response?.user?.role ||
      response?.account_type ||
      response?.role ||
      response?.data?.user?.account_type ||
      response?.data?.user?.role ||
      response?.data?.account_type ||
      response?.data?.role
  );
}

export default function Login() {
  const dispatch = useDispatch();
  const STRINGS = APP_STRINGS.AUTH.LOGIN;

  const [state, formDispatch] = useReducer(
    formReducer,
    initialFormState
  );

  const {
    email,
    password,
    rememberMe,
    showPassword,
    loading,
    errorMessage,
    fieldErrors,
  } = state;

  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const redirectFrom = location.state?.from ?? null;
  const redirectTimer = useRef(null);

  // Restore remembered email and prefetch application resources.
  useEffect(() => {
    prefetchOnPublicPage();

    const remembered = localStorage.getItem(REMEMBERED_EMAIL_KEY);

    if (remembered) {
      formDispatch({
        type: "HYDRATE_REMEMBERED",
        email: remembered,
      });
    }

    return () => {
      if (redirectTimer.current) {
        clearTimeout(redirectTimer.current);
      }
    };
  }, []);

  const setField = useCallback(
    (field) => (e) => {
      formDispatch({
        type: "CHANGE_FIELD",
        field,
        value: e.target.value,
      });
    },
    []
  );

  const fail = useCallback(
    (message, fieldErrors) => {
      formDispatch({
        type: "SUBMIT_ERROR",
        message,
        fieldErrors,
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

  const handleLogin = useCallback(
    async (e) => {
      e?.preventDefault();

      const cleanEmail = email.trim().toLowerCase();

      // 1. Email validation.
      if (
        !cleanEmail ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
      ) {
        fail(FORM_ERRORS.INVALID_EMAIL, {
          email: FORM_ERRORS.INVALID_EMAIL,
          password: "",
        });

        return;
      }

      // 2. Password validation.
      if (!password) {
        fail(FORM_ERRORS.AUTH.EMAIL_PASSWORD_REQUIRED, {
          email: "",
          password: FORM_ERRORS.REQUIRED,
        });

        return;
      }

      formDispatch({
        type: "SUBMIT_START",
      });

      try {
        // 3. Login API request.
        const response = await authApi.login({
          email: cleanEmail,
          password,
        });

        // DEBUG: Inspect backend login response.
        console.log("========== LOGIN DEBUG ==========");
        console.log("LOGIN RESPONSE:", response);
        console.log("LOGIN USER:", response?.user);
        console.log("LOGIN ACCOUNT TYPE:", response?.user?.account_type);
        console.log("LOGIN ROLE:", response?.user?.role);

        // 4. Handle successful 2FA challenge.
        if (
          response?.requires_2fa ||
          response?.temporary_token
        ) {
          sessionStorage.setItem(
            APP_CONFIG.AUTH.STORAGE_KEYS.TWO_FA_CHALLENGE,
            JSON.stringify({
              temporaryToken: response.temporary_token,
              email: cleanEmail,
            })
          );

          navigate("/verify-2fa", {
            state: {
              temporary_token: response.temporary_token,
              email: cleanEmail,
              from: redirectFrom,
            },
          });

          return;
        }

        // 5. Get access token.
        const token = response?.access_token;

        if (!token) {
          throw new Error(
            response?.message ||
              "Login failed: No access token returned."
          );
        }

        const resolvedName = deriveDisplayName(cleanEmail);

        // 6. Detect role from login response or JWT claims.
        let role = extractRole(response);

        if (!role) {
          const jwtPayload = decodeJwtPayload(token);
          role = normalizeAccountType(
            jwtPayload?.account_type ||
              jwtPayload?.role ||
              jwtPayload?.user?.account_type ||
              jwtPayload?.user?.role
          );
        }

        console.log("ROLE FROM LOGIN RESPONSE:", role);

        // 7. If role is missing, check points API.
        if (!role) {
          try {
            const pointsRes = await profileApi.getPoints({
              token,
            });

            console.log("POINTS API RESPONSE:", pointsRes);

            role = normalizeAccountType(
              pointsRes?.account_type ||
                pointsRes?.data?.account_type ||
                pointsRes?.user?.account_type ||
                pointsRes?.data?.user?.account_type ||
                pointsRes?.role ||
                pointsRes?.data?.role
            );

            console.log("ROLE FROM POINTS API:", role);
          } catch (pointsError) {
            console.warn(
              "Could not detect role from points API:",
              pointsError
            );
          }
        }

        // 8. If role is still missing, check profile API.
        if (!role) {
          try {
            const profileRes = await profileApi.getProfile({
              token,
            });

            console.log("PROFILE API RESPONSE:", profileRes);

            const profileData =
              profileRes?.data?.data ||
              profileRes?.data ||
              profileRes;

            role =
              normalizeAccountType(
                profileData?.account_type ||
                  profileData?.role ||
                  profileData?.user?.account_type ||
                  profileData?.user?.role
              ) ||
              (profileData?.client
                ? ROLES.CLIENT
                : null) ||
              (profileData?.agency
                ? ROLES.AGENCY
                : null) ||
              (profileData?.individual
                ? ROLES.INDIVIDUAL
                : null);

            console.log("ROLE FROM PROFILE API:", role);
          } catch (profileError) {
            console.warn(
              "Could not detect role from profile API:",
              profileError
            );
          }
        }

        // 9. Final role check.
        role = normalizeAccountType(role);

        console.log("FINAL DETECTED ROLE:", role);

        // 10. Create authenticated session.
        await login(
          {
            email: cleanEmail,
            name: resolvedName,
            role: role || null,
            avatar: resolvedName.charAt(0).toUpperCase(),
          },
          token,
          role || null,
          response?.refresh_token,
          response?.expires_in
        );

        // 11. Remember email.
        if (rememberMe) {
          localStorage.setItem(
            REMEMBERED_EMAIL_KEY,
            cleanEmail
          );
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }

        // 12. Login success notification.
        dispatch(
          showSnackbar({
            message: TOAST_MESSAGES.AUTH.LOGIN_SUCCESS,
            type: "success",
          })
        );

        // 13. Navigate according to detected role.
        if (!role) {
          console.warn(
            "No account type detected. Redirecting to account type page."
          );

          navigate("/account-type", {
            state: {
              email: cleanEmail,
            },
            replace: true,
          });
        } else {
          const destination = resolvePostLoginPath(
            role,
            redirectFrom
          );

          console.log("FINAL DETECTED ROLE:", role);
          console.log("POST LOGIN DESTINATION:", destination);

          prefetchPostLogin(role);

          navigate(destination, {
            replace: true,
          });

          clearPendingRedirect();
        }

        console.log("========== LOGIN DEBUG END ==========");
      } catch (err) {
        console.error("LOGIN ERROR:", err);

        const errData = err?.data || err?.response?.data;

        // 14. Handle 2FA challenge returned as an error.
        if (
          errData?.requires_2fa ||
          errData?.temporary_token ||
          errData?.temporaryToken
        ) {
          const tempToken =
            errData.temporary_token ||
            errData.temporaryToken;

          sessionStorage.setItem(
            APP_CONFIG.AUTH.STORAGE_KEYS.TWO_FA_CHALLENGE,
            JSON.stringify({
              temporaryToken: tempToken,
              email: cleanEmail,
            })
          );

          navigate("/verify-2fa", {
            state: {
              temporary_token: tempToken,
              email: cleanEmail,
              from: redirectFrom,
            },
          });

          return;
        }

        // 15. Normalize error message and HTTP status.
        const status =
          err?.status || err?.response?.status;

        const errorMessage = String(
          err?.message ||
            errData?.message ||
            errData?.detail ||
            errData?.error ||
            ""
        ).toLowerCase();

        // 16. Identify an unverified email response.
        const isUnverified =
          status === 401 &&
          (
            errorMessage.includes("verify your email") ||
            errorMessage.includes("email not verified") ||
            errorMessage.includes("unverified email") ||
            errorMessage.includes("email verification")
          );

        // 17. Show correct message for incorrect credentials.
        const msg = isUnverified
          ? TOAST_MESSAGES.AUTH.VERIFY_EMAIL_REQUIRED
          : status === 401
            ? FORM_ERRORS.AUTH.INVALID_CREDENTIALS
            : err?.message ||
              FORM_ERRORS.AUTH.INVALID_CREDENTIALS;

        // Show error only once.
        fail(msg);

        // 18. Redirect only when email verification is required.
        if (isUnverified) {
          if (redirectTimer.current) {
            clearTimeout(redirectTimer.current);
          }

          redirectTimer.current = setTimeout(() => {
            navigate("/verify-email", {
              state: {
                email: cleanEmail,
              },
            });
          }, 1800);
        }
      } finally {
        formDispatch({
          type: "SUBMIT_END",
        });
      }
    },
    [
      email,
      password,
      rememberMe,
      login,
      navigate,
      dispatch,
      fail,
      redirectFrom,
    ]
  );

  // Google OAuth login.
  const handleGoogleLogin = useCallback(() => {
    savePendingRedirect(redirectFrom);
    oauthApi.redirectToGoogle();
  }, [redirectFrom]);

  // GitHub OAuth login.
  const handleGithubLogin = useCallback(() => {
    savePendingRedirect(redirectFrom);
    oauthApi.redirectToGithub();
  }, [redirectFrom]);

  // Check whether the login button should be enabled.
  const canSubmit =
    email.trim().length > 0 &&
    password.length > 0 &&
    !loading;

  return (
    <div className="login-page">
      <div className="login-background">
        <AuthHomeScreen />
      </div>

      <div className="auth-card-wrapper">
        <SignupCard>
          <form
            onSubmit={handleLogin}
            className="login-form"
            noValidate
          >
            <BrandLogo />

            <h2 className="login-title">
              {STRINGS.TITLE}
            </h2>

            <p className="login-subtitle">
              {STRINGS.SUBTITLE}
            </p>

            {errorMessage && (
              <div
                className="login-error"
                role="alert"
                aria-live="assertive"
              >
                <div>{errorMessage}</div>

                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "13px",
                    opacity: 0.95,
                  }}
                >
                  Signed up with Google or need to set a password?{" "}

                  <Link
                    to="/forgot-password"
                    state={{ email }}
                    style={{
                      color: "inherit",
                      fontWeight: 600,
                      textDecoration: "underline",
                    }}
                  >
                    Set or reset password
                  </Link>

                  {" · "}

                  <Link
                    to="/verify-email"
                    state={{ email }}
                    style={{
                      color: "inherit",
                      fontWeight: 600,
                      textDecoration: "underline",
                    }}
                  >
                    Resend verification email
                  </Link>
                </div>
              </div>
            )}

            <div className="login-oauth-stack">
              <SocialButton
                text={STRINGS.GOOGLE_BTN}
                icon={<Google width={18} height={18} />}
                onClick={handleGoogleLogin}
                disabled={loading}
              />

              <SocialButton
                text={STRINGS.GITHUB_BTN}
                icon={<GitHub width={18} height={18} />}
                onClick={handleGithubLogin}
                disabled={loading}
              />
            </div>

            <div className="login-divider-wrap">
              <Divider text={STRINGS.DIVIDER_OR} />
            </div>

            <div className="login-fields">
              <label
                className="login-label"
                htmlFor="login-email"
              >
                {STRINGS.EMAIL_LABEL}
              </label>

              <TextInput
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={STRINGS.EMAIL_PLACEHOLDER}
                aria-label={STRINGS.EMAIL_LABEL}
                value={email}
                onChange={setField("email")}
                required
                disabled={loading}
                error={fieldErrors.email}
                aria-invalid={Boolean(fieldErrors.email)}
                leftIcon={
                  <Mail
                    width={16}
                    height={16}
                    color="#6A717D"
                    aria-hidden="true"
                  />
                }
                containerClassName="login-textinput"
              />

              <label
                className="login-label"
                htmlFor="login-password"
              >
                {STRINGS.PASSWORD_LABEL}
              </label>

              <TextInput
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  rememberMe
                    ? "current-password"
                    : "off"
                }
                placeholder={STRINGS.PASSWORD_PLACEHOLDER}
                aria-label={STRINGS.PASSWORD_LABEL}
                value={password}
                onChange={setField("password")}
                required
                disabled={loading}
                error={fieldErrors.password}
                aria-invalid={Boolean(fieldErrors.password)}
                leftIcon={
                  <Lock
                    width={16}
                    height={16}
                    aria-hidden="true"
                  />
                }
                rightIcon={
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() =>
                      formDispatch({
                        type: "TOGGLE_SHOW_PASSWORD",
                      })
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-pressed={showPassword}
                    disabled={loading}
                  >
                    {showPassword ? (
                      <Eye width={16} height={16} />
                    ) : (
                      <EyeOff width={16} height={16} />
                    )}
                  </button>
                }
                containerClassName="login-textinput"
              />

              <div className="login-options">
                <div className="login-remember">
                  <input
                    type="checkbox"
                    id="rememberMe"
                    checked={rememberMe}
                    onChange={() =>
                      formDispatch({
                        type: "TOGGLE_REMEMBER",
                      })
                    }
                    className="cursor-pointer"
                    disabled={loading}
                  />

                  <label
                    htmlFor="rememberMe"
                    className="cursor-pointer"
                  >
                    {STRINGS.REMEMBER_ME}
                  </label>
                </div>

                <Link
                  to="/forgot-password"
                  state={{ email }}
                  className="login-forgot"
                >
                  {STRINGS.FORGOT_PASSWORD_LINK}
                </Link>
              </div>
            </div>

            <PrimaryButton
              type="submit"
              icon={loading ? <Loader size={18} /> : undefined}
              iconPosition="left"
              disabled={!canSubmit}
              className="login-submit"
              text={
                loading
                  ? STRINGS.SUBMIT_BTN_LOADING
                  : STRINGS.SUBMIT_BTN
              }
            />

            <p className="login-footer">
              {STRINGS.FOOTER_PROMPT}{" "}

              <Link to="/signup">
                {STRINGS.FOOTER_LINK}
              </Link>
            </p>
          </form>
        </SignupCard>
      </div>
    </div>
  );
}
