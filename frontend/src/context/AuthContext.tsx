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
  getDemoStudentCredentials,
  loadAuthSession,
  loginAdminAccount,
  loginStudentAccount,
  registerStudentAccount,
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
  signInStudent: (credentials: LoginCredentials) => Promise<AuthSession>;
  signInAdmin: (credentials: LoginCredentials) => Promise<AuthSession>;
  registerStudent: (payload: RegisterPayload) => Promise<UserProfile>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(() => loadAuthSession());
  const demoCredentials = useMemo(() => getDemoStudentCredentials(), []);
  const demoAdminCredentials = useMemo(() => getDemoAdminCredentials(), []);

  const signInStudent = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await loginStudentAccount(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const signInAdmin = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await loginAdminAccount(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const registerStudent = useCallback(async (payload: RegisterPayload) => {
    return registerStudentAccount(payload);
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
      signInStudent,
      signInAdmin,
      registerStudent,
      signOut,
    }),
    [
      session,
      demoCredentials,
      demoAdminCredentials,
      signInStudent,
      signInAdmin,
      registerStudent,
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
