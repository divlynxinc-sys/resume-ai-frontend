import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { authService, profileService } from "@/services";
import type { UserProfile } from "@/services/profile";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, turnstileToken: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  googleLogin: (credential: string, turnstileToken: string) => Promise<{ is_new_user: boolean }>;
  logout: () => Promise<void>;
  logoutEverywhere: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  clearLocalSession: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const localSessionVersion = useRef(0);

  const clearLocalSession = useCallback(() => {
    localSessionVersion.current += 1;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    sessionStorage.removeItem("polar-reconciled");
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const version = localSessionVersion.current;
    try {
      const profile = await profileService.getMe();
      if (version === localSessionVersion.current) setUser(profile);
    } catch {
      if (version === localSessionVersion.current) setUser(null);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setIsLoading(false);
      return;
    }
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const establishSession = async ({ access_token, refresh_token }: { access_token: string; refresh_token: string }) => {
    localStorage.setItem("accessToken", access_token);
    localStorage.setItem("refreshToken", refresh_token);
    try {
      const profile = await profileService.getMe();
      setUser(profile);
    } catch (error) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      setUser(null);
      throw error;
    }
  };

  const login = async (email: string, password: string, turnstileToken: string) => {
    await establishSession(await authService.login(email, password, turnstileToken));
  };

  const signup = async (name: string, email: string, password: string) => {
    await establishSession(await authService.signup(name, email, password));
  };

  const googleLogin = async (credential: string, turnstileToken: string) => {
    const result = await authService.googleAuth(credential, turnstileToken);
    await establishSession(result);
    return { is_new_user: !!result.is_new_user };
  };

  const completeOnboarding = async () => {
    const profile = await profileService.completeOnboarding();
    setUser((current) => current?.id === profile.id ? profile : current);
  };

  const forgetSession = () => {
    clearLocalSession();
    sessionStorage.clear();
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // ignore – still clear local state
    }
    forgetSession();
  };

  // Unlike logout, a failure here must surface: the user relies on other devices being signed out.
  const logoutEverywhere = async () => {
    await authService.logoutAll();
    forgetSession();
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAuthenticated: !!user, login, signup, googleLogin, logout, logoutEverywhere, clearLocalSession, refreshUser, completeOnboarding }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
