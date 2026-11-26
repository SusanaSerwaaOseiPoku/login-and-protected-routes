import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  api,
  clearAuthToken,
  getApiErrorMessage,
  getAuthToken,
  setAuthToken,
} from "../api.js";

export const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()));
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      setAuthLoading(false);
      return undefined;
    }

    let cancelled = false;
    setAuthToken(existingToken);

    async function restoreSession() {
      try {
        const response = await api.get("/auth/me");
        if (!cancelled) {
          setUser(response.data.user);
          setToken(existingToken);
        }
      } catch {
        if (!cancelled) {
          clearAuthToken();
          setToken("");
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setAuthError("");
    try {
      const response = await api.post("/auth/login", { email, password });
      const nextToken = response.data.token;
      const nextUser = response.data.user;
      setAuthToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      return nextUser;
    } catch (error) {
      const message = getApiErrorMessage(error, "Could not sign in.");
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setAuthError("");
    try {
      const response = await api.post("/auth/register", {
        name,
        email,
        password,
      });
      const nextToken = response.data.token;
      const nextUser = response.data.user;
      setAuthToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      return nextUser;
    } catch (error) {
      const message = getApiErrorMessage(error, "Could not create account.");
      setAuthError(message);
      throw new Error(message);
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setToken("");
    setUser(null);
    setAuthError("");
  }, []);

  const clearError = useCallback(() => {
    setAuthError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      authLoading,
      authError,
      login,
      register,
      logout,
      clearError,
    }),
    [
      authError,
      authLoading,
      clearError,
      login,
      logout,
      register,
      token,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
