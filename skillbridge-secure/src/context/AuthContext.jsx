import { createContext, useState, useEffect, useCallback } from "react";
import api, { clearCsrfToken, ensureCsrfToken, setCsrfToken } from "../services/api";
import authService from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isNewUser, setIsNewUser] = useState(
    () => sessionStorage.getItem("sb_is_new_user_session") === "1"
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {}

    setUser((current) => {
      if (current?.id) {
        localStorage.setItem(`sb_returning_user_${current.id}`, "1");
      }
      return null;
    });
    sessionStorage.removeItem("sb_is_new_user_session");
    clearCsrfToken();
    setIsNewUser(false);
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const res = await api.get("/auth/me", { skipAuthRedirect: true });
      if (res.data.success) {
        const fetchedUser = res.data.data;
        setUser(fetchedUser);
        if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
        const sessionFlag = sessionStorage.getItem("sb_is_new_user_session") === "1";
        setIsNewUser(sessionFlag);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ensureCsrfToken().catch(() => {});
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      clearCsrfToken();
      setIsNewUser(false);
    };
    window.addEventListener("sb:auth-expired", handleExpired);
    return () => window.removeEventListener("sb:auth-expired", handleExpired);
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    if (res.data.success) {
      const loggedInUser = res.data.data.user;
      const normalizedEmail = (email || "").trim().toLowerCase();
      const pendingNewEmail = localStorage.getItem("sb_just_registered_email");
      const returningKey = loggedInUser?.id ? `sb_returning_user_${loggedInUser.id}` : null;
      const isRecentlyCreated = loggedInUser?.created_at
        ? Date.now() - new Date(loggedInUser.created_at).getTime() < 5 * 60 * 1000
        : false;
      const firstSession =
        (pendingNewEmail && pendingNewEmail === normalizedEmail) ||
        (isRecentlyCreated && returningKey && !localStorage.getItem(returningKey));

      if (pendingNewEmail === normalizedEmail) {
        localStorage.removeItem("sb_just_registered_email");
      }

      if (firstSession) {
        sessionStorage.setItem("sb_is_new_user_session", "1");
        setIsNewUser(true);
      } else {
        sessionStorage.removeItem("sb_is_new_user_session");
        if (returningKey) localStorage.setItem(returningKey, "1");
        setIsNewUser(false);
      }

      if (res.data.csrfToken) setCsrfToken(res.data.csrfToken);
      setUser(loggedInUser);
      return res.data;
    }
    throw new Error(res.data.error || "Login failed");
  };

  const register = async (userData) => {
    const res = await api.post("/auth/register", userData);
    if (res.data?.success && userData?.email) {
      localStorage.setItem("sb_just_registered_email", userData.email.trim().toLowerCase());
    }
    return res.data;
  };

  const isAdmin = user?.role === "admin";
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        token: null,
        loading,
        isNewUser,
        login,
        register,
        logout,
        isAdmin,
        isAuthenticated,
        setUser,
        fetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;
