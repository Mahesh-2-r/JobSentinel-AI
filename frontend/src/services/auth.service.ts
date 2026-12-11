import { ApiRequestError, USE_MOCK } from '@/services/api';
import {
  loginViaApi,
  mapBackendUser,
  registerViaApi,
} from '@/services/platform.service';
import {
  DEMO_ADMIN_CREDENTIALS,
  DEMO_JOB_SEEKER_CREDENTIALS,
  INITIAL_MOCK_USERS,
  type MockAccountRecord,
} from '@/mocks/users.mock';
import type {
  AuthSession,
  LoginCredentials,
  RegisterPayload,
  UserRole,
} from '@/types/auth.types';
import type { UserProfile } from '@/types/user.types';

const ACCOUNTS_KEY = 'jobsentinel_mock_accounts_v1';
const SESSION_KEY = 'jobsentinel_auth_session_v1';
const PRIVATE_CACHE_KEYS = [
  'jobsentinel_saved_ids_v1',
  'jobsentinel_scans_v1',
  'jobsentinel_scam_reports_v1',
];

const SIGNED_OUT_SESSION: AuthSession = {
  isAuthenticated: false,
  role: null,
  userId: null,
  email: null,
  fullName: null,
  avatarUrl: null,
  mode: 'signed-out',
};

function normalizeStoredRole(rawRole: unknown): UserRole | null {
  if (rawRole === 'admin') return 'admin';
  if (rawRole === 'job_seeker' || rawRole === 'student') return 'job_seeker';
  return null;
}

function readAccounts(): MockAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(INITIAL_MOCK_USERS));
      return INITIAL_MOCK_USERS;
    }
    const parsed = JSON.parse(raw) as Array<MockAccountRecord & { profile: { role: unknown } }>;
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_MOCK_USERS;

    let mutated = false;
    const migrated: MockAccountRecord[] = parsed.map((acc) => {
      const normalized = normalizeStoredRole(acc.profile?.role) ?? 'job_seeker';
      if (acc.profile?.role !== normalized) {
        mutated = true;
      }
      return {
        ...acc,
        profile: {
          ...acc.profile,
          role: normalized,
        },
      };
    });

    for (const seed of INITIAL_MOCK_USERS) {
      if (
        !migrated.some(
          (acc) => acc.profile.email.toLowerCase() === seed.profile.email.toLowerCase()
        )
      ) {
        migrated.push(seed);
        mutated = true;
      }
    }

    if (mutated) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(migrated));
    }
    return migrated;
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

export function getDemoJobSeekerCredentials() {
  return DEMO_JOB_SEEKER_CREDENTIALS;
}

export function getDemoAdminCredentials() {
  return DEMO_ADMIN_CREDENTIALS;
}

export function getRegisteredUsersCount(): number {
  return readAccounts().filter((acc) => acc.profile.role === 'job_seeker').length;
}

export function loadAuthSession(): AuthSession {
  try {
    const rawLocal = localStorage.getItem(SESSION_KEY);
    const rawSession = sessionStorage.getItem(SESSION_KEY);
    const raw = rawLocal || rawSession;
    if (!raw) return SIGNED_OUT_SESSION;
    const parsed = JSON.parse(raw) as Omit<AuthSession, 'role'> & { role: unknown };
    const normalizedRole = normalizeStoredRole(parsed?.role);
    if (parsed && parsed.isAuthenticated && normalizedRole) {
      const migrated: AuthSession = {
        ...parsed,
        role: normalizedRole,
      };
      if (parsed.role !== normalizedRole) {
        persistAuthSession(migrated, Boolean(rawLocal));
      }
      return migrated;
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

export function updateStoredSessionProfile(profile: UserProfile): AuthSession {
  const current = loadAuthSession();
  const useLocal = Boolean(localStorage.getItem(SESSION_KEY));
  const next: AuthSession = {
    ...current,
    isAuthenticated: true,
    userId: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    role: profile.role,
    avatarUrl: profile.avatarUrl ?? current.avatarUrl ?? null,
  };
  persistAuthSession(next, useLocal || !sessionStorage.getItem(SESSION_KEY));
  return next;
}

export function clearAuthSession(): AuthSession {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    for (const key of PRIVATE_CACHE_KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
  return SIGNED_OUT_SESSION;
}

function buildAuthenticatedSession(
  profile: UserProfile,
  mode: 'fastapi' | 'mock-demo' = 'mock-demo'
): AuthSession {
  return {
    isAuthenticated: true,
    role: profile.role,
    userId: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl ?? null,
    mode,
  };
}

export async function loginAccount(credentials: LoginCredentials): Promise<AuthSession> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  if (!USE_MOCK) {
    try {
      const dto = await loginViaApi({ email, password });
      const profile = mapBackendUser(dto);
      const session = buildAuthenticatedSession(profile, 'fastapi');
      persistAuthSession(session, Boolean(credentials.rememberMe));
      return session;
    } catch (err) {
      if (err instanceof ApiRequestError && !err.isNetworkError) {
        throw new Error(err.message);
      }
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 200));

  const accounts = readAccounts();
  const match = accounts.find((acc) => acc.profile.email.toLowerCase() === email);

  if (!match || match.password !== password) {
    throw new Error('Invalid email or password. Check your credentials or use Demo Access.');
  }

  if (match.profile.status === 'suspended') {
    throw new Error('This demo account is suspended.');
  }

  const session = buildAuthenticatedSession(match.profile, 'mock-demo');
  persistAuthSession(session, Boolean(credentials.rememberMe));
  return session;
}

export async function loginJobSeekerAccount(
  credentials: LoginCredentials
): Promise<AuthSession> {
  const email = credentials.email.trim().toLowerCase();
  const password = credentials.password;

  if (!USE_MOCK) {
    try {
      const dto = await loginViaApi({
        email,
        password,
        expected_role: 'job_seeker',
      });
      const profile = mapBackendUser(dto);
      const session = buildAuthenticatedSession(profile, 'fastapi');
      persistAuthSession(session, Boolean(credentials.rememberMe));
      return session;
    } catch (err) {
      if (err instanceof ApiRequestError && !err.isNetworkError) {
        throw new Error(err.message);
      }
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 200));

  const accounts = readAccounts();
  const match = accounts.find(
    (acc) => acc.profile.email.toLowerCase() === email && acc.profile.role === 'job_seeker'
  );

  if (!match || match.password !== password) {
    throw new Error('Invalid email or password. Try the configured demo credentials.');
  }

  if (match.profile.status === 'suspended') {
    throw new Error('This demo account is suspended.');
  }

  const session = buildAuthenticatedSession(match.profile, 'mock-demo');
  persistAuthSession(session, Boolean(credentials.rememberMe));
  return session;
}

export async function registerJobSeekerAccount(
  payload: RegisterPayload
): Promise<UserProfile> {
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();

  if (!USE_MOCK) {
    try {
      const dto = await registerViaApi({
        full_name: fullName,
        email,
        password: payload.password,
      });
      return mapBackendUser(dto);
    } catch (err) {
      if (err instanceof ApiRequestError && !err.isNetworkError) {
        throw new Error(err.message);
      }
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 200));

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.profile.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const profile: UserProfile = {
    id: `usr-job-seeker-${Date.now().toString(36)}`,
    fullName,
    email,
    role: 'job_seeker',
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

  if (!USE_MOCK) {
    try {
      const dto = await loginViaApi({
        email,
        password,
        expected_role: 'admin',
      });
      const profile = mapBackendUser(dto);
      const session = buildAuthenticatedSession(profile, 'fastapi');
      persistAuthSession(session, Boolean(credentials.rememberMe));
      return session;
    } catch (err) {
      if (err instanceof ApiRequestError && !err.isNetworkError) {
        throw new Error(err.message);
      }
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 200));

  const accounts = readAccounts();
  const match = accounts.find(
    (acc) => acc.profile.email.toLowerCase() === email && acc.profile.role === 'admin'
  );

  if (!match || match.password !== password) {
    throw new Error('Invalid administrator credentials. Use the configured demo admin login.');
  }

  const session = buildAuthenticatedSession(match.profile, 'mock-demo');
  persistAuthSession(session, Boolean(credentials.rememberMe));
  return session;
}
