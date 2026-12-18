
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { isKnownRole, normalizeRole } from "@/permissions/roles";
import { authApi } from "@/services/api";

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  TOKEN: "techguild_token",
  REFRESH_TOKEN: "techguild_refresh_token",
  EXPIRES_AT: "techguild_expires_at",
  USER: "techguild_user",
  ROLE: "techguild_role",
};

// Load existing authentication session from localStorage
function loadInitialSession() {
  let user = null;
  let token = null;
  let role = null;

  try {
    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);

    if (savedUser) {
      const parsed = JSON.parse(savedUser);

      // Purge legacy hardcoded demo profile
      if (
        parsed &&
        parsed.name === "Arjun Mehta" &&
        parsed.email === "arjun@example.com"
      ) {
        localStorage.removeItem(STORAGE_KEYS.USER);
      } else if (parsed) {
        user = parsed;
      }
    }
  } catch {
    localStorage.removeItem(STORAGE_KEYS.USER);
  }

  const savedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);

  // Purge legacy mock token
  if (savedToken === "mock-jwt-token") {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  } else if (savedToken) {
    token = savedToken;
  }

  const savedRole = localStorage.getItem(STORAGE_KEYS.ROLE);
  const normalizedSavedRole = normalizeRole(savedRole);
  const normalizedUserRole = normalizeRole(user?.role || user?.account_type);

  if (isKnownRole(normalizedSavedRole)) {
    role = normalizedSavedRole;
  } else if (isKnownRole(normalizedUserRole)) {
    role = normalizedUserRole;
  }

  if (user && role && user.role !== role) {
    user = { ...user, role };
  }

  // No token means no active session
  if (!token) {
    user = null;
    role = null;
  }

  return { user, token, role };
}

export function AuthProvider({ children }) {
  const [initial] = useState(loadInitialSession);

  const [user, setUser] = useState(initial.user);
  const [token, setToken] = useState(initial.token);
  const [role, setRole] = useState(initial.role);
  const [isLoading, setIsLoading] = useState(false);

  const isLoggingOutRef = useRef(false);


  // Sync user information with localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, [user]);

  // Sync role with localStorage
  useEffect(() => {
    if (token && role) {
      localStorage.setItem(STORAGE_KEYS.ROLE, role);
    } else {
      localStorage.removeItem(STORAGE_KEYS.ROLE);
    }
  }, [token, role]);

  // Sync access token with localStorage
  useEffect(() => {
    if (token) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  }, [token]);

  // Clear complete local authentication session
  const clearLocalSession = useCallback(() => {
    setUser(null);
    setToken(null);
    setRole(null);

    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.EXPIRES_AT);
    localStorage.removeItem(STORAGE_KEYS.ROLE);
    localStorage.removeItem("techguild_pending_user");

    try {
      sessionStorage.removeItem("techguild_2fa_challenge");
      sessionStorage.removeItem("techguild_pending_password");
      sessionStorage.removeItem("techguild_post_login_redirect");
    } catch {
      // Ignore storage availability errors
    }
  }, []);

  // Listen for automatic token refresh failures from apiClient
  useEffect(() => {
    const handleAuthExpired = () => {
      clearLocalSession();

      // Avoid automatic redirect while manual logout is running
      if (isLoggingOutRef.current) return;

      const currentPath = window.location.pathname;

      // Do not redirect repeatedly if already on a public authentication page
      const isExempt =
        currentPath.startsWith("/login") ||
        currentPath.startsWith("/signup") ||
        currentPath.startsWith("/forgot-password") ||
        currentPath.startsWith("/reset-password") ||
        currentPath.startsWith("/resetpassword") ||
        currentPath.startsWith("/reset-pass") ||
        currentPath.startsWith("/verify-email") ||
        currentPath.startsWith("/verify") ||
        currentPath.startsWith("/emailverify") ||
        currentPath.startsWith("/email-verify") ||
        currentPath.startsWith("/account-type") ||
        currentPath.startsWith("/verify-2fa") ||
        currentPath.startsWith("/oauth/callback") ||
        currentPath.startsWith("/error-preview") ||
        currentPath.startsWith("/errors");

      if (!isExempt) {
        window.location.replace("/login");
      }
    };

    window.addEventListener("techguild:auth_expired", handleAuthExpired);

    return () => {
      window.removeEventListener(
        "techguild:auth_expired",
        handleAuthExpired
      );
    };
  }, [clearLocalSession]);

  // Login user and save authentication information
  const login = useCallback(
    (userData, userToken, userRole, refreshToken, expiresIn) => {
      const rawRole =
        userRole !== undefined
          ? userRole
          : userData?.role || userData?.account_type || null;
      const activeRole = normalizeRole(rawRole);
      const normalizedUser = userData
        ? { ...userData, role: activeRole || userData.role || null }
        : userData;

      setIsLoading(true);

      try {
        if (userToken) {
          localStorage.setItem(STORAGE_KEYS.TOKEN, userToken);
        }

        if (refreshToken) {
          localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
        }

        if (expiresIn) {
          const expiresAt = Date.now() + expiresIn * 1000;

          localStorage.setItem(
            STORAGE_KEYS.EXPIRES_AT,
            String(expiresAt)
          );
        }

        if (normalizedUser) {
          localStorage.setItem(
            STORAGE_KEYS.USER,
            JSON.stringify(normalizedUser)
          );
        }

        if (activeRole) {
          localStorage.setItem(STORAGE_KEYS.ROLE, activeRole);
        } else {
          localStorage.removeItem(STORAGE_KEYS.ROLE);
        }

        setUser(normalizedUser);
        setToken(userToken || null);
        setRole(activeRole);

        return { success: true };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Update logged-in user information
  const updateUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  // Manual logout
  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(
      STORAGE_KEYS.REFRESH_TOKEN
    );

    isLoggingOutRef.current = true;

    try {
      // Call backend logout endpoint
      await authApi.logout(refreshToken).catch(() => {});
    } finally {
      clearLocalSession();

      // Redirect to login after logout
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }

      isLoggingOutRef.current = false;

      // Redirect to login after logout
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }
  }, [clearLocalSession]);

  // Switch account role
  const switchRole = useCallback((newRole) => {
    const normalized = normalizeRole(newRole);
    if (isKnownRole(normalized)) {
      setRole(normalized);

      setUser((prev) =>
        prev ? { ...prev, role: normalized } : prev
      );
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      role,
      token,
      isLoading,
      isAuthenticated: Boolean(
        token && token !== "mock-jwt-token"
      ),
      login,
      logout,
      updateUser,
      switchRole,
    }),
    [
      user,
      role,
      token,
      isLoading,
      login,
      logout,
      updateUser,
      switchRole,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
