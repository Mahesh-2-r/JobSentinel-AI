import {
  DEMO_ADMIN_CREDENTIALS,
  DEMO_STUDENT_CREDENTIALS,
  INITIAL_MOCK_USERS,
  type MockAccountRecord,
} from '@/mocks/users.mock';
import type {
  AuthSession,
  LoginCredentials,
  RegisterPayload,
} from '@/types/auth.types';
import type { UserProfile } from '@/types/user.types';

const ACCOUNTS_KEY = 'jobsentinel_mock_accounts_v1';
const SESSION_KEY = 'jobsentinel_auth_session_v1';

const SIGNED_OUT_SESSION: AuthSession = {
  isAuthenticated: false,
  role: null,
  userId: null,
  email: null,
  fullName: null,
  mode: 'signed-out',
};

function readAccounts(): MockAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(INITIAL_MOCK_USERS));
      return INITIAL_MOCK_USERS;
    }
    const parsed = JSON.parse(raw) as MockAccountRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_MOCK_USERS;
    // Ensure demo admin account is present if storage pre-dated Phase 4
    if (!parsed.some((acc) => acc.profile.role === 'admin')) {
      const adminRec = INITIAL_MOCK_USERS.find((u) => u.profile.role === 'admin');
      if (adminRec) {
        const merged = [...parsed, adminRec];
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(merged));
        return merged;
      }
    }
    return parsed;
  } catch {
    return INITIAL_MOCK_USERS;
  }
}

function writeAccounts(list: MockAccountRecord[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDemoStudentCredentials() {
  return DEMO_STUDENT_CREDENTIALS;
}

export function getDemoAdminCredentials() {
  return DEMO_ADMIN_CREDENTIALS;
}

export function getRegisteredUsersCount(): number {
  return readAccounts().filter((acc) => acc.profile.role === 'student').length;
}

export function loadAuthSession(): AuthSession {
  try {
    const rawLocal = localStorage.getItem(SESSION_KEY);
    const rawSession = sessionStorage.getItem(SESSION_KEY);
    const raw = rawLocal || rawSession;
    if (!raw) return SIGNED_OUT_SESSION;
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed && parsed.isAuthenticated && parsed.role) {
      return parsed;
    }
    return SIGNED_OUT_SESSION;
  } catch {
    return SIGNED_OUT_SESSION;
  }
}

export function persistAuthSession(session: AuthSession, rememberMe = true): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (!session.isAuthenticated) return;
    if (rememberMe) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession(): AuthSession {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  return SIGNED_OUT_SESSION;
}

export async function loginStudentAccount(
  credentials: LoginCredentials
): Promise<AuthSession> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  await new Promise((resolve) => setTimeout(resolve, 220));

  const accounts = readAccounts();
  const match = accounts.find(
    (acc) => acc.profile.email.toLowerCase() === email && acc.profile.role === 'student'
  );

  if (!match || match.password !== password) {
    throw new Error('Invalid email or password. Try the documented demo credentials.');
  }

  if (match.profile.status === 'suspended') {
    throw new Error('This demo account is suspended.');
  }

  const session: AuthSession = {
    isAuthenticated: true,
    role: 'student',
    userId: match.profile.id,
    email: match.profile.email,
    fullName: match.profile.fullName,
    mode: 'mock-demo',
  };
  persistAuthSession(session, Boolean(credentials.rememberMe));
  return session;
}

export async function registerStudentAccount(
  payload: RegisterPayload
): Promise<UserProfile> {
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();

  await new Promise((resolve) => setTimeout(resolve, 220));

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.profile.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const profile: UserProfile = {
    id: `usr-student-${Date.now().toString(36)}`,
    fullName,
    email,
    role: 'student',
    status: 'active',
    joinedAt: new Date().toISOString(),
    scansCount: 0,
  };

  writeAccounts([{ profile, password: payload.password }, ...accounts]);
  return profile;
}

export async function loginAdminAccount(
  credentials: LoginCredentials
): Promise<AuthSession> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  await new Promise((resolve) => setTimeout(resolve, 220));

  const accounts = readAccounts();
  const match = accounts.find(
    (acc) => acc.profile.email.toLowerCase() === email && acc.profile.role === 'admin'
  );

  if (!match || match.password !== password) {
    throw new Error('Invalid administrator credentials. Use the documented demo admin login.');
  }

  const session: AuthSession = {
    isAuthenticated: true,
    role: 'admin',
    userId: match.profile.id,
    email: match.profile.email,
    fullName: match.profile.fullName,
    mode: 'mock-demo',
  };
  persistAuthSession(session, Boolean(credentials.rememberMe));
  return session;
}
