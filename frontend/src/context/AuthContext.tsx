import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearAuthSession,
  getDemoAdminCredentials,
  getDemoJobSeekerCredentials,
  loadAuthSession,
  loginAccount,
  loginAdminAccount,
  loginJobSeekerAccount,
  registerJobSeekerAccount,
  updateStoredSessionProfile,
} from '@/services/auth.service';
import type {
  AuthSession,
  LoginCredentials,
  RegisterPayload,
} from '@/types/auth.types';
import type { UserProfile } from '@/types/user.types';

interface AuthContextValue {
  session: AuthSession;
  demoCredentials: { email: string; password: string };
  demoAdminCredentials: { email: string; password: string };
  signIn: (credentials: LoginCredentials) => Promise<AuthSession>;
  signInJobSeeker: (credentials: LoginCredentials) => Promise<AuthSession>;
  signInAdmin: (credentials: LoginCredentials) => Promise<AuthSession>;
  registerJobSeeker: (payload: RegisterPayload) => Promise<UserProfile>;
  refreshSessionProfile: (profile: UserProfile) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(() => loadAuthSession());
  const demoCredentials = useMemo(() => getDemoJobSeekerCredentials(), []);
  const demoAdminCredentials = useMemo(() => getDemoAdminCredentials(), []);

  const signIn = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await loginAccount(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const signInJobSeeker = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await loginJobSeekerAccount(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const signInAdmin = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await loginAdminAccount(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const registerJobSeeker = useCallback(async (payload: RegisterPayload) => {
    return registerJobSeekerAccount(payload);
  }, []);

  const refreshSessionProfile = useCallback((profile: UserProfile) => {
    const updated = updateStoredSessionProfile(profile);
    setSession(updated);
  }, []);

  const signOut = useCallback(() => {
    const cleared = clearAuthSession();
    setSession(cleared);
  }, []);

  const value = useMemo(
    () => ({
      session,
      demoCredentials,
      demoAdminCredentials,
      signIn,
      signInJobSeeker,
      signInAdmin,
      registerJobSeeker,
      refreshSessionProfile,
      signOut,
    }),
    [
      session,
      demoCredentials,
      demoAdminCredentials,
      signIn,
      signInJobSeeker,
      signInAdmin,
      registerJobSeeker,
      refreshSessionProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
